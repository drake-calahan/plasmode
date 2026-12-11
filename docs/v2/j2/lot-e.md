# Lot E « évolution et première pioche » — rapport

Branche j2-evolution, partie de 1b9b754 (rapport du lot 0a, tâche 1). Cahier du jalon 2, § 7.5. Toutes les valeurs
ci-dessous sortent d'une commande lancée dans le conteneur partagé (4 cœurs), sous `nice -n 19` ; tout temps est
**sous charge** (d'autres travaux tournaient en même temps) et n'a pas valeur de verdict.

## 1. Ce qui est fait

1. **Génome et allèles** (tâche 1) : 8 locus, valeurs de 0 à 3, sauvage par défaut ; le lot des 11 allèles du § 3.10.14
   (Plasticité, Rythme, Largeur, Métabolisme) en jeux de 16 paramètres ; appliquerJeu écrit dans org.P la part que lisent
   les règles du J1 ; le génome porté (porteePartie → creerPartie({ porte })) est exprimé avant le tic 0.
2. **Expression** (tâche 2) : prix 40 S (acte I), 80 S (acte II), 30 M ensuite, payé au premier pouls où le trésor du
   premier cœur atteint le prix, brûlé (ligne Pertes du bilan) ; onde de 4 cellules par pouls depuis la cellule du cœur
   (chanfrein 5-7 à travers le corps) ; deux jeux au plus ; parametresCellule(monde, o, i, sortie) ; exprimer refusé 12
   après lieuGagne, 20 notion fermée, 5 locus ou allèle invalide.
3. **Pioche** (tâche 3) : à lieuGagne d'un lieu à pioche, piocheOuverte et pause (avancerPartie rend 0) ; 4 cartes, 5 si
   perte ≥ 0,4 ; tirage hash32(graine, rang, i) mod n dans le lot, sans allèle porté ni doublon ; pioche { carte } pose
   expressionEnAttente ; refus 19 (pas de pioche) et 5 (passer à la première pioche, carte invalide) ; choisirCarte
   journalisé au tic de la pause et rejoué.
4. **Aperçus et fantôme de carte** (tâche 4) : les aperçus des 4 locus (pioche.apercus, champ 30) et les bits de
   Plasticité de la carte en focus (champ 22, bits 3 à 10, publiés par choisirCarte { focus }) ; le fantôme de carte de
   10 pouls (repli : 5) dans la jumelle, avancé par appels à budget en millisecondes, progression publiée, annulation sans
   trace ; tools/alleles.mjs plasticite (J2-28 f sur la place de référence, calcul de J2-62b).
5. **Marques** (tâche 5) : règles communes, faits 1 à 17 de l'acte I (6 et 9 sans source, voir § 7), formes tenues
   1 800 tics, faits 5 et 17 au tic de l'acte, fait 11 au tic de la victoire ; profil (offertes, obtenues), s_c au
   champ 33.
6. **Chiffres, planches, distinction** (tâche 6) : tools/alleles.mjs (parties, rythme, largeur, assembler, planches),
   scène avancee ; assets/pioche/chiffres.json et les 22 planches ; docs/v2/j2/alleles.md.
7. **Chauffe** (tâche 7) : evolution/chauffe.js, une fois par processus à la première partie.

## 2. Fichiers et API

Fichiers du lot (listés au § 7.5) : src/logique/evolution/{genome,alleles,expression,pioche,apercus-cartes,marques}.js,
tests/{genome,expression,pioche,marques}.test.mjs, tools/alleles.mjs, assets/pioche/ (chiffres.json, 22 planches),
docs/v2/j2/alleles.md, ce rapport.

Fichiers nouveaux hors de la liste : src/logique/evolution/chauffe.js (tâche 7, la liste ne nomme pas de fichier),
tests/apercus-cartes.test.mjs (tâche 4), tests/chauffe-evolution.test.mjs (tâche 7).

Fichiers d'autres lots touchés, au plus juste : src/jeu/partie.js (0a : génome porté exprimé avant le tic 0, pause et
rejeu de la pioche, choisirCarte publie les bits de la carte en focus, chaufferEvolution à creerPartie et
restaurerPartie) ; src/logique/commandes.js (couper compte les coupes de l'évolution dans un lieu à marques) ;
src/logique/corps.js (champ déclaré evolution.evalue) ; src/logique/trame.js (champ 33 : profilFin au lieu de zéros) ;
src/logique/lieux/regle.js (evaluerMarques puis ouvrirPioche au tic de la victoire).

API exportée :
- genome.js : LOCUS (8), NOMS_LOCUS, L_PLASTICITE … L_REPRODUCTION, SAUVAGE (0), ALLELE_MAX (3), hash32(a, b, c),
  estSauvage(genome).
- alleles.js : PC (places du jeu), PC_TAILLE (16), SAUVAGE (jeu sauvage), ALLELES (les 11), allele(locus, a) → entrée
  ou null, dansLot(locus, a), jeuSauvage(sortie), jeuGenome(genome, sortie), periodeArythmie(o, c, rang, graine) → 40 à
  80 tics, appliquerJeu(P, jeu, entretien1, curiosite), exprimerGenome(org).
- expression.js : RAYON_PAR_POULS (4), prixExpression(acte) → { k (nutriment), quantite }, jeuDeCellule(monde, o, i),
  parametresCellule(monde, o, i, sortie), etapeExpression(monde), exprimer(monde, c) (refus publiés en événements).
- pioche.js : SEUIL_PERTE (0,4), biomasse(monde, org), suivrePic(monde), ouvrirPioche(monde), piocher(monde, c).
- apercus-cartes.js : POULS_FANTOME (10), POULS_REPLI (5), apercuCarte(monde, carte, sortie) (bits de Plasticité par
  cellule), calculerApercusCartes(monde) (champ 30), lancerFantomeCarte(jumelle, monde, carte, { pouls }) → poignée ou
  null, avancerFantomeCarte(h, budgetMs, horloge) → { fini, progression } (objet réutilisé), annulerFantomeCarte(h),
  resultatFantomeCarte(h) → { pouls, bits, surplus, cellules, D0, D }.
- marques.js : CATEGORIE_FAIT, TENUE_FORME (1 800), evaluerMarques(monde), profilFin(profil, sortie) → s_c.
- chauffe.js : chaufferEvolution() (une fois par processus), chauffeEvolution() → compte des passages.

## 3. Tests

34 essais nouveaux, chacun écrit et vu en échec avant le code, dans un commit à part :
- tests/genome.test.mjs (7), vu en échec à 89ab690, code à a224323 ;
- tests/expression.test.mjs (5), vu en échec à c7ed139 (reprise d'instantané pendant l'onde : 22c5710), code à fe810c8 ;
- tests/pioche.test.mjs (5), vu en échec à f87d1e9 (biomasse : ffb2e7e), code à 9d2edf7 ;
- tests/apercus-cartes.test.mjs (7), vu en échec à 4632571 ; 03f168a corrige la lecture du test (champs 22 et 30 lus par
  la disposition, le lecteur du J1 ne les lit pas ; progression d'un fantôme fini), avant le code 6586317 ;
- tests/marques.test.mjs (9), vu en échec à 4b5fbbf ; c1ecee4 déplace le flocon du lieu fabriqué à portée de victoire
  (il était hors d'atteinte), avant le code 8a29cc8 ;
- tests/chauffe-evolution.test.mjs (1), vu en échec à 11bf395, code à d9cb359.

Aucun essai existant n'a été retiré, sauté, affaibli ni renommé. Deux régressions vues pendant le lot et corrigées dans
le code (non dans les tests) : suivrePic changeait picBiomasse dans les scènes du J1 (essai « etat », champs exclus qui
changent ; essai de restauration de la jumelle) ; il ne joue plus que dans un lieu à pioche.

`nice -n 19 npm test` (276 s de mur, sous charge) : **764 essais, 760 passent, 4 échouent**, les quatre dettes du J1 :
« émergence : la coupe d'une vraie boucle est contournée, celle d'un pont ne l'est pas, sur le même instantané
(5 graines) » ; « émergence : famine, à +180 s, … (graines 1 à 5) » ; « émergence : famine, … (graines 1 à 20) » ;
« trésor : à deux nutriments, le cœur prélève chacun pour lui-même ; à 600 s, le trésor atteint au moins la base de
non-régression prise à 05807ab (graines 1 à 3) ». Base de départ : 730 essais, 726 passent, les mêmes 4 échecs.

`npm run verifier` : « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; vérification :
145 fichiers, syntaxe correcte ».

## 4. Critères portés

Tous les temps sont pris sous charge (conteneur partagé, 4 cœurs, autres travaux en cours) et n'ont pas valeur de
verdict ; les intervalles sont à 95 %, de la moyenne des écarts appariés (t de Student, n − 1 degrés).

| Critère | Valeur | Intervalle | Charge | Commande | Verdict |
|---|---|---|---|---|---|
| J2-27 (b) signature, scripté | 7 allèles sur 11 ont une composante de jeu ≥ 15 % (Maillée, Fidèle, Nappe : mucus ; Tachycarde, Bradycarde : période ; Tranchante, Arythmie : fronts) ; manquent Filamenteuse, Éclaireuse, Fermentation, Charognard | docs/v2/j2/alleles.md | 32 sorties en 672 s, 3 à la fois, nice 19 | `node tools/alleles.mjs parties …` puis `assembler --dossier d` | provisoire : l'expert (lot L) manque |
| J2-27 (c) chiffres d'arène | 11 allèles × 300/600/900 s, allèle − sauvage, 20 graines | — | idem | idem → assets/pioche/chiffres.json | publiés (scripté, à rejouer par l'expert) |
| J2-27 (d) Rythme | Tachycarde +26,3 % ; Bradycarde −9,3 % ; Arythmie +3,1 % | [26,2 ; 26,3], [−9,3 ; −9,2], [3,0 ; 3,2] | idem | `node tools/alleles.mjs rythme --allele A --graines 1-20` | Tachycarde tient ; Bradycarde et Arythmie manquent |
| J2-27 (d) Largeur | Filamenteuse −5,1 % ; Nappe +90,8 % ; Éclaireuse 0 | [−14,4 ; 4,1], [80,1 ; 101,5], identique | idem | `node tools/alleles.mjs largeur --allele A --graines 1-20` | Nappe tient ; Filamenteuse et Éclaireuse manquent |
| J2-27 (d) Plasticité | Longueur/ACM : Maillée −1,9 %, Fidèle −2,8 %, Tranchante −1,8 % | [−5,7 ; 2,0], [−6,4 ; 0,8], [−4,3 ; 0,7] | idem | lue sur (b) | manquent (provisoire, scripté) |
| J2-27 (d) Métabolisme | chiffres à 900 s : Fermentation +65,3 cellules, +225,3 matière, +817,1 nourriture ; Charognard 0 | — | idem | idem | publié (jugé au J3) |
| J2-28 (a) à (e) | chaque assertion | — | npm test | `npm test` (pioche, expression) | tenus |
| J2-28 (f), place de référence | part des arêtes où l'aperçu prédit le signe de ΔD : Maillée 0,8375 (16 791/20 050), Fidèle 0,7154 (14 344/20 050), Tranchante 0,9215 (18 477/20 050) ; ensemble 0,8248 (49 612/60 150) | — (graines 1 à 20, toutes arêtes) | 39,7 s, nice 19 | `nice -n 19 node tools/alleles.mjs plasticite --graines 1-20` | manque (90 %) pour Maillée et Fidèle ; joueur scripté, pas l'expert ; La lampe : lot L |
| J2-29 | chaque assertion (9 essais) | — | npm test | `npm test` (marques) | tenu (faits 6 et 9 : voir § 7) |
| J2-62b (le calcul) | fantôme de carte de 10 pouls par appels de 8 ms, ≤ 484 cellules : temps max 0,329 / 0,311 / 0,320 s, moyen 0,251 / 0,258 / 0,269 s (Maillée / Fidèle / Tranchante) ; budget moyen employé par appel 6,80 / 7,02 / 6,62 ms | — | sous charge, nice 19 | idem (plasticite) | calcul livré ; le seuil (1 500 cellules à La lampe, substitut et PC) se mesure au lot C2 |

Lecture appariée de J2-28 (f), publiée sans verdict (signe de D*(allèle) − D*(sauvage) contre D au bout du fantôme de
l'allèle moins celui du sauvage) : 0,8376 / 0,8026 / 0,8685.

## 5. Replis

- J2-62b : le repli de 5 pouls (POULS_REPLI) existe et se passe à lancerFantomeCarte ({ pouls }) ; il n'est pas
  déclenché ici (les temps sont loin des 6 s et 15 s, sur des corps 3 fois plus petits que les 1 500 cellules).
- Ligne Allèles du § 2.4 : non jouée (pas de recalibrage) ; les candidats sont listés dans docs/v2/j2/alleles.md, et
  le retrait revient au directeur.

## 6. Noms changés

Aucun nom du cahier n'a été changé. Noms ajoutés : chaufferEvolution/chauffeEvolution, apercuCarte (bits d'une carte),
resultatFantomeCarte, profilFin, CATEGORIE_FAIT, TENUE_FORME, SEUIL_PERTE, POULS_REPLI, RAYON_PAR_POULS ;
alleles.js exporte SAUVAGE (jeu sauvage), homonyme de SAUVAGE de genome.js (allèle 0) : deux modules, deux sens.

## 7. Écarts et Divergences

1. **J2-28 (f) manque** sur la place de référence avec le joueur scripté (0,72 à 0,92 selon l'allèle, 0,82 en tout,
   sous 0,90). L'aperçu prend D*(Q ; μ', Qh') au Q courant ; le fantôme laisse Q se redistribuer sur 10 pouls, ce que
   l'aperçu ne voit pas (surtout pour Fidèle, dont le Qh change le plus). Non corrigé : aucun seuil ni aperçu n'a été
   ajusté à ce résultat.
2. **J2-27 (b), (c), (d) Plasticité joués par le joueur scripté** : l'expert est du lot L. Chiffres provisoires.
3. **Paramètres du jeu hors de org.P inertes** : appliquerJeu n'écrit que ce que lisent les règles du J1 ; les rayons et
   le coût d'exploration (Éclaireuse), la période tirée par battement d'Arythmie (seule la période de base est lue par le
   battement) et le paramètre de Charognard ne sont lus par aucune règle. D'où Charognard identique au sauvage partout,
   Éclaireuse identique dans avancee. Ces règles ne sont pas dans les fichiers du lot E.
4. **parametresCellule n'est pas branché** aux lieux d'appel des règles (veines, transport, battement) : le jeu de la
   cellule existe (onde, deux jeux) mais les règles lisent org.P, mis à jour à la fin de l'onde (tâche 1 de 0a).
5. **Marques** : fait 6 (Morsure) sans source dans contact.js (evolution.morsure n'est alimenté par personne ; la règle
   est écrite et testée sur un état fabriqué) ; fait 9 sans source (aucune cellule n'est marquée « née d'exploratrice ») ;
   faits 13 et 15 sous une lecture simplifiée (13 : chemin rouvert dans les 200 tics avec une Empreinte d'au moins
   8 cellules ; 15 : artère de tronc d'au moins 40 % touchant un contact) ; pôles reliés lus comme gisementsRelies ;
   faits 5 et 17 testés sur des événements fabriqués (traiter est neutre dans la base).
6. **Chargeur des lieux** : `pioche`, `marquesOffertes`, `longueurCible10` ne sont pas copiés par le chargeur dans
   monde.etatJ2.lieu ; les tests les posent à la main.
7. **Scène avancee** : le gisement de (52, 20) n'est pas révélé au tic 0 ; l'Appel de gisement est refusé « invalide » ;
   l'arène pose l'Appel sans type au tic suivant (**Choix**). Rayon de la boîte : 66 (la plus grande permise, BOITE_MAX).
   Rythme : disqueNourri n'a jamais de Pont visible à 150 s : la veine de plus grand Q est coupée (repli du cahier).
8. **Prix de l'acte I (40 S)** inaccessible avec le plafond de trésor de 15 S de 0a : l'expression à l'acte I ne se
   paie jamais tant que le plafond reste.
9. **Choix** pris : ordre de tirage hash32 ; réfractaire d'Arythmie 20 tics ; pic de biomasse échantillonné en fin de
   pouls dans les lieux à pioche ; φ du front = E.phiMoy ; valeurs de l'aperçu de Largeur (pointes servies et blocs
   d'exploratrices gagnés/perdus) ; fantôme de 600 tics fixes ; la progression reste à 1 jusqu'au choix suivant ou à
   l'annulation.
10. **Teinte de paroi** (J2-27 b) non calculée par tools/alleles.mjs (hors du verdict).
11. **npm test** dure 276 s sous charge, au-delà des 3 minutes de la consigne : il est lancé tel quel sous nice.

## 8. Au directeur

1. J2-28 (f) manque (0,82). Proposition : garder l'aperçu tel quel jusqu'au rejeu par l'expert (lot L) ; s'il manque
   encore, juger le signe sur la lecture appariée ou par allèle, ou ajouter à l'aperçu une passe de redistribution de Q
   (un solveur sur D*), à décider avant La lampe.
2. Le « critère des 900 s » de Métabolisme n'est pas défini. Proposition : gain de cellules ou de matière ≥ 15 % à 900 s,
   allèle contre sauvage, 20 graines appariées, sur (c).
3. Charognard et Éclaireuse sont inertes faute de règles qui lisent leurs paramètres. Proposition : confier au lot qui
   tient croissance.js et transport.js la lecture des rayons et du coût d'exploration, et une source de détritus de proie
   pour Charognard ; sinon les retirer du lot de la première pioche (ligne Allèles).
4. Arythmie : la période par battement n'est pas lue par le battement. Proposition : brancher periodeArythmie dans le
   battement par cœur de 0a (src/logique/coeur.js, pouls.js).
5. parametresCellule à brancher aux règles (veines, transport, battement). Proposition : tâche du lot 0a ou d'une
   reprise de E, avec J2-28 (c) en garde.
6. Fait 6 : contact.js doit alimenter org.etatJ2.evolution.morsure ; fait 9 : la croissance doit marquer les cellules nées
   d'exploratrice. Proposition : le lot des rivales (contact.js) et celui de la croissance, chacun une ligne.
7. Chargeur : copier `pioche`, `marquesOffertes`, `longueurCible10` dans monde.etatJ2.lieu. Proposition : lot A.
8. Prix de 40 S à l'acte I contre plafond de 15 S. Proposition : payer en Σ des nutriments du corps ou relever le plafond
   pendant l'attente d'expression.
9. Distinction manquée (avec l'état actuel du code) : Bradycarde, Arythmie (Rythme), Filamenteuse, Éclaireuse
   (Largeur). Proposition : ligne Allèles (recalibrage) après les points 3 et 4, puis remesure.

## 9. Limites

- L'expert n'existe pas : J2-27 (b), (c), la Plasticité de (d) et J2-28 (f) sont joués par le joueur scripté.
- La lampe n'est pas sur la branche : J2-28 (f) sur La lampe et J2-62b au seuil (1 500 cellules, substitut, PC) restent
  au lot L et au lot C2.
- Tous les temps sont sous charge.
- La largeur des fronts ne porte que sur 0 à 12 graines (Avancées visibles à 300 s), aux intervalles larges.

## 10. Corrections après contre-épreuve

Contre-épreuve : docs/v2/j2/contre-e.md (ce19552, verdict « renvoyé »). Branche j2-evolution, à partir de ce19552. Chaque
défaut est rejoué d'abord ; un défaut réel du lot E reçoit son test (vu en échec sur une assertion, commis seul), puis le
code ; un défaut dont la cause est hors du lot E va au directeur avec une proposition, le cahier cité. Les scripts de la
contre-épreuve (onde.mjs, fantome-trace.mjs, budget.mjs) sont rejoués tels quels sur cette copie. Tout temps est **sous
charge** (charge de 1 à 4, autres travaux en cours) et n'a pas valeur de verdict.

### 10.1 Corrigés

| Défaut | Rejeu | Test (vu en échec) | Correction | Vérification |
|---|---|---|---|---|
| 5 (majeur) : mutation M3b survivante, aucun essai d'instantané pendant un suivi de marque | M3b (début de la Fourche dans monde.travail.mqFourche, initialisé à −1) : les 9 essais de marques passent | 0307c04 : « l'instantané pris pendant les suivis (Fourche, Filet, ronde, chemin rouvert) reprend au bit près » ; échoue sur ses assertions sous quatre mutations qui tiennent un suivi hors de l'état déclaré : début de la Fourche, ronde (Calme, revenu, Pertes), perte du chemin rouvert, formes | aucune dans le code : les quatre suivis sont déjà dans org.etatJ2 (evolution.fourche, ronde, perte, perdus, relies ; formes) | l'essai passe sur le code ; sous chaque mutation, il est le seul à échouer (marques, chauffe-evolution, determinisme, etat, jumelle, sauvegarde rejoués sous M3b : 1 échec, le sien) |
| 4 (majeur), partie du lot E : aucune scène pour les faits 6, 13, 15, 16 ; faits 5 et 17 non suivis jusqu'à la trame ; Épargner refusé non essayé | `grep -n "^test(" tests/marques.test.mjs` : 9 essais, aucun pour 6, 9, 13, 15, 16 | a97134b : 6 essais (fait 6 à 100 S et non à 99,9 ; fait 13 rouvert à 180 tics, pas à 240, pas avec une Empreinte de 7 cellules ; fait 15 tenu 30 fins de pouls, rompu à la 30e, sans contact ; fait 16 tenu, rompu, et sur un corps en ligne cœur au milieu ou au bout ; faits 17 et 5 hors d'une fin de pouls jusqu'à la trame : événement 26 (catégorie, fait, organisme) et champ 33, lieu et campagne ; Épargner et Dévorer refusés, raison 1 par la vraie commande, 14 et 15 fabriqués). Chacun échoue sur une assertion sous une mutation de sa règle (seuil de Morsure `> 100`, fenêtre du chemin rouvert 300 tics, part du Harpon 0,3, part du Bulbe 0,5, marque de campagne non comptée, refus compté comme Épargner) | aucune dans le code (les règles écrites tiennent ces scènes) | 16 essais de marques passent |
| 9 (mineur) : allocations dans le tic | lecture : `prixExpression` rendait `{ ...PRIX[acte] }` à chaque fin de pouls où une expression attend ; `enListe`, `[ancien, neuf]`, `[neuf]` | 1d81253 : « ni prix copié ni liste neuve dans le tic » ; échoue sur « acte 1 : le même objet » | d8c05a2 : prix gelés rendus sans copie ; la liste des jeux est gardée (l'onde finie ôte l'ancien jeu par `shift`) ; l'ancien jeu d'une expression est le jeu en place ; le jeu neuf reprend le tableau libéré par l'onde précédente (réserve de travail monde.travail.evoLibres, remplie en entier, sans effet sur l'état) ; au plus deux tableaux neufs par monde, à la première expression | expression (6), genome, pioche, apercus-cartes, chauffe-evolution, marques, determinisme, etat, jumelle, sauvegarde, frontiere : tous passent |

### 10.2 Rejoués, et au directeur (cause hors du lot E, ou décision demandée)

1. **parametresCellule sans site d'appel (défaut 1, majeur).** Rejoué : `node <scratchpad>/contre-e/onde.mjs` écrit à
   chaque pouls « cellules au jeu neuf 12/234 … 130/278, org.P.periodePouls 60 » ; `grep -rn parametresCellule src/` ne
   trouve aucun appelant hors d'appels.js et d'evolution/. Réel. Non corrigé par E : le § 3.11 pose les sites d'appel à la
   tâche 1 du lot 0a (« chaque fichier du J1 que touchent plusieurs règles reçoit un point d'appel nommé, avec sa valeur
   neutre ») dans veines.js, pouls.js, pointes.js et tissu.js, et la décision 26 (h) du § 0.7 fixe la règle pour un point
   de ce tableau : le lot qui l'installe ne modifie pas ces fichiers ; l'installation passe par installerRegles
   (regles.js), que E ne modifie pas (§ 7.5, tâche 5 ; § 0.7, décision 28 e). La règle des allèles qui n'ont pas de
   paramètre au J1 (rayons de la Filamenteuse, coût d'exploration de l'Éclaireuse, période par battement de l'Arythmie,
   détritus et flocons du Charognard) est dans les fichiers de ces règles. **Proposition** : une tâche de 0a, avec
   J2-28 (c) en garde : (a) dans regles.js, `appels: { parametresCellule }` (expression.js) par défaut ; (b) aux quatre
   sites, la lecture du jeu de la cellule là où la règle du J1 lit org.P, derrière `estNeutre` et seulement quand
   l'organisme a deux jeux (org.etatJ2.parametresExprimes.length === 2 : hors d'une onde, org.P fait foi et le tic reste
   celui du J1 au bit près) ; (c) le battement lit la période à la cellule du cœur, et `periodeArythmie(o, c, rang,
   graine)` (alleles.js) quand la place `arythmie` vaut 1 ; (d) pointes.js lit `rayons`, `bloc`, `coutExploration` ;
   solDe (sol.js) lit `richesseDetritus` et `floconsFrais`. E fournit ensuite l'essai qui change onde.mjs en assertion
   (pendant l'onde, la période lue au cœur est celle du jeu neuf) et remesure J2-27.
2. **J2-28 (f) manqué sur la place de référence (défaut 2, majeur).** Rejoué : `nice -n 19 node tools/alleles.mjs
   plasticite --graines 1-20` (40 s, sous charge) : Maillée 16 791/20 050 (0,8375), Fidèle 14 344/20 050 (0,7154),
   Tranchante 18 477/20 050 (0,9215), 49 612/60 150 = 0,8248 en tout, comptes identiques à la contre-épreuve. Réel. Non
   corrigé : l'aperçu est celui que le § 3.10.14 définit (D*(Q ; μ', Qh') au flux courant Q, la loi de veines.js),
   et la mesure du cahier est jouée par l'expert (lot L), absent ; aucun seuil ni aperçu n'est recalé. **Proposition**
   inchangée (§ 8, point 1) : rejouer avec l'expert ; s'il manque encore, au directeur de choisir entre la lecture
   appariée (publiée : 0,8376 / 0,8026 / 0,8685) et une passe de redistribution de Q dans l'aperçu.
3. **J2-27 (b) et (d) manqués (défaut 3, majeur).** Rejoué : `node tools/alleles.mjs rythme --allele 2 --graines 1-20`
   donne une sortie identique octet pour octet à celle de la contre-épreuve (`cmp`), Bradycarde −9,3 %. Ligne Allèles du
   § 2.4 (« recalibré dans ses paramètres, puis remesuré ») essayée sur Bradycarde, le seul allèle manqué de (d) que la
   règle du J1 exprime en entier (période et pompe dans org.P), sans rien commettre : période 150, 180 et 240 tics (diastole
   de moitié) donnent −6,6 %, −5,1 % et −0,7 % du revenu de 150 à 300 s (sauvage 329,6) ; 120 tics reste le plus écarté.
   Le recalibrage de la période ne tient pas le seuil. Arythmie, Filamenteuse et Éclaireuse attendent le point 1 (leurs
   paramètres propres ne sont lus par rien) ; Plasticité, Fermentation et Charognard en (b) sont joués par le joueur
   scripté (provisoire). **Proposition** : remesurer (b) et (d) après le point 1 et avec l'expert ; pour Bradycarde, au
   directeur d'arrêter le retrait du lot de la première pioche (ligne Allèles), ou une autre mesure de Rythme.
4. **J2-29 : ce qui reste hors du lot E (défaut 4).** (a) Fait 9 : aucune cellule n'est marquée « née d'exploratrice »
   (croissance.js, 0a) ; la règle n'a pas de source, pas de scène possible. (b) Fait 6 : le compte
   org.etatJ2.evolution.morsure n'est tenu par aucune règle (contact.js, 0a) ; la règle de marques.js est essayée sur le
   compte fabriqué. (c) Faits 13 et 15 et pôles du fait 2 : lectures de marques.js, écrites dans son en-tête (13 : le
   nombre de gisements reliés retrouvé en moins de 200 tics avec une Empreinte visible d'au moins 8 cellules ; 15 : un
   Tronc visible de classe artère, part du flux ≥ 0,4, qui touche une rivale ; 2 : pôles reliés = gisements reliés).
   **Proposition** : les adopter comme Choix de lecture, ou écrire la lecture du cahier (13 : cellules nées depuis la
   perte sur des arêtes d'empreinte ≥ 0,5 ; 15 : arête de D ≥ 900 et Σ|Qm|) avec l'aide des structures (0b). (d) La marque
   d'un Dévorer ou d'un Épargner hors d'une fin de pouls dépend de l'appel d'evaluerMarques que 0a pose à sa tâche 7
   (§ 7.5, tâche 5 : « par l'appel que 0a pose à sa tâche 7 ; E ne modifie ni regles.js ni traiter.js ») ; l'essai neuf de
   la trame fait cet appel à la main et vérifie la suite (événement 26, champ 33).
5. **Fantôme fini et empreinte (défaut 7, mineur).** Rejoué : fantome-trace.mjs écrit « empreinte inchangée après un
   fantôme fini : false », et aussi « en cours : … empreinte inchangée : false ». Réel : pioche.progression est dans l'état
   déclaré, et un rejeu du journal (qui ne joue pas de fantôme) n'a pas la même empreinte pendant la pause. **Proposition** :
   sortir la progression de l'état déclaré (la garder dans la poignée et dans un tampon de travail que trame.js lit pour le
   champ 30). Au directeur, comme la contre-épreuve le demande.
6. **Budget par appel (défaut 8, mineur).** Rejoué : `nice -n 19 node <scratchpad>/contre-e/budget.mjs` (charge 2,9) :
   1 appel sur environ 350 au-delà de 8 ms (9,02 ms, Tachycarde, graine 2). Le premier appel joue un tic dont le coût
   n'est pas encore connu. Sous charge, sans valeur de verdict : à rejouer dans la fenêtre P12 ; la règle « au moins un
   tic par appel » reste (sinon le fantôme n'avance pas).
7. **Teinte de paroi (défaut 10, mineur).** La fonction que le cahier nomme (« celle que src/peau/ tire de l'octet
   d'allèles visibles du champ 23 ») n'est pas sur cette branche (src/peau/ n'a qu'adaptateur.js) : la teinte n'est pas
   calculable par E sans l'inventer. **Proposition** : tools/alleles.mjs l'appelle quand le lot P la livre.
8. **Tests vus en échec au chargement (défaut 6, mineur).** L'historique ne se réécrit pas (f87d1e9 garde corps.js). Les
   tests neufs de cette correction sont vus en échec sur une assertion : 1d81253 sur « acte 1 : le même objet » ; ceux des
   marques sous mutation de chaque règle (tableau du § 10.1), le code étant déjà là.
9. **Fichiers d'autres lots, scène avancee, prix de l'acte I (défauts 11, 12 et 14).** Inchangés, au directeur (§ 8,
   points 7 et 8 ; § 7, points 7 et 8). Cette correction ne touche aucun fichier d'un autre lot : `git diff --stat ce19552`
   ne nomme que expression.js, tests/expression.test.mjs et tests/marques.test.mjs.

### 10.3 Suites

Après les corrections (d8c05a2) : `nice -n 19 npm test` (4 min 40 s de mur, sous charge, au-delà des 3 minutes par
commande : lancé à part, en tâche de fond) : **772 essais, 768 passent, 4 échouent**, 0 sauté, 0 à faire. Les 4 échecs
sont les dettes du J1 (§ 0.8, décision 31) : n° 144 « émergence : la coupe d'une vraie boucle … (5 graines) », n° 203 et
204 « émergence : famine … (graines 1 à 5) » et « (graines 1 à 20) », n° 741 « trésor : à deux nutriments … base
05807ab (graines 1 à 3) ». Avant : 764 essais, 760 passent ; 8 essais neufs (marques 7, expression 1), aucun retiré,
sauté, affaibli ni renommé.

`npm run verifier` : « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; vérification :
145 fichiers, syntaxe correcte ».

## 11. Second passage du J2 (08/12)

Commits : 57b319e (essais, avant le code), 868b687 (correction d'un essai neuf, ci-dessous), 8ea22e7 (code), acc711b
(critère des 900 s). Fichiers : src/logique/evolution/apercus-cartes.js, pioche.js, marques.js, expression.js ;
tools/alleles.mjs ; tests/apercus-cartes.test.mjs, marques.test.mjs, expression.test.mjs, alleles-metabolisme.test.mjs
(neuf) ; docs/v2/j2/alleles.md, assets/pioche/chiffres.json.

### 11.1 Fait

- **Décision 47, progression.** La progression du fantôme de carte quitte `etatJ2.pioche.progression` : elle est tenue
  dans `monde.travail.progressionCarte` et lue par `progressionCarte(monde)` (apercus-cartes.js). Elle n'entre plus dans
  l'empreinte (essai : empreinte inchangée pendant le calcul et après un fantôme fini). Le champ de corps.js reste déclaré
  et vaut 0 ; pioche.js ne l'écrit plus.
- **Décision 47, Métabolisme.** `critereMetabolisme(sauvage, allele)` et `GAIN_METABOLISME = 0.15` (tools/alleles.mjs,
  exportés ; le mode ligne de commande ne tourne plus à l'import) : gain = moyenne des différences appariées / moyenne du
  sauvage apparié, min et max des écarts relatifs par graine, verdict sur 20 graines appariées. Résultat sur 8ea22e7
  (20 graines, 9 000 tics, joueur scripté) : **Fermentation tenu par la matière, +19,67 % [+4,58 % ; +39,20 %]** (cellules
  +7,97 % [−11,99 % ; +24,44 %]) ; **Charognard manque**, identique au sauvage graine à graine. Publié dans alleles.md et
  chiffres.json (clé critere900).
- **Fait 9** : `if (E.exploratrice >= 1) V[9] = 1` (marques.js). La source (compte déclaré
  `etatJ2.evolution.exploratrice`, incrémenté à la naissance d'une cellule d'exploratrice élue sur un gisement non vide)
  est au lot 0a.
- **Comptage des faits offerts (B3bis)** : essai neuf (quatre faits offerts, dix fins de pouls, un Épargner) qui lit le
  profil (offertes une seule fois, obtenues) et le champ 33. Sous la mutation B3bis (`E.offertes === 0` → `>= 0`),
  il échoue (vu : 14 passent, 4 échouent dans marques.test.mjs, dont lui).
- **Mineur 8** : `installerEvolution(monde)` (expression.js, idempotente) alloue les tableaux de travail de l'onde et
  des marques (`installerMarques`, marques.js) et une réserve de 2 × ORGANISMES_MAX jeux ; la première expression y prend
  ses deux jeux. Mutation (jeuListe crée toujours un tableau neuf) : l'essai neuf et l'essai « ni prix copié ni liste
  neuve » échouent.
- **Suivi de la Fourche** : déjà déclaré (`evolution.fourche`, corps.js) ; l'essai de 0307c04 (instantané pendant les
  suivis) passe toujours. Faits 6, 13, 15, 16 : les scènes du premier passage restent ; la source du fait 6
  (`evolution.morsure`, règle du contact) est au lot 0a.

### 11.2 Essais vus en échec avant le code

Sur 57b319e (essais seuls) : apercus-cartes.test.mjs et expression.test.mjs ne chargent pas (progressionCarte et
installerEvolution absents), alleles-metabolisme.test.mjs non plus (critereMetabolisme absent) ; dans marques.test.mjs,
l'essai du fait 9 échoue. L'essai du comptage passait déjà (le code est juste) et n'échoue que sous B3bis (ci-dessus).

### 11.3 Essais refondus (règle retirée par la décision 47)

- « fantôme de carte : 10 pouls dans la jumelle, … ; progression publiée » devient « … ; progression publiée hors de la
  partie (décision 47) » : l'ancienne assertion `m.etatJ2.pioche.progression === r.progression` devient
  `progressionCarte(m) === r.progression` et `pioche.progression === 0`, empreinte inchangée.
- « fantôme de carte : un toucher pendant le calcul l'annule sans trace ; … » (titre inchangé) : les lectures de
  `pioche.progression` deviennent `progressionCarte(m)` ; l'empreinte est désormais inchangée aussi pendant le calcul.
- Preuve : sur le code d'avant, le fichier ne charge pas ; avec la progression réécrite dans pioche.progression,
  l'assertion `pioche.progression === 0` échoue.

### 11.4 Écarts

1. 868b687 corrige un essai neuf de 57b319e : le lieu « non offert » de l'essai du fait 9 offrait le fait 8, qui vaut
   dans le lieu fabriqué (gisements tous révélés) ; il offre le fait 2. De même l'essai du comptage offre le fait 9
   au lieu du 8. Aucun seuil ni règle changé.
2. Un essai reste rouge jusqu'au lot 0a : « fantôme de carte : la trame republiée pendant le calcul montre la progression
   au champ 30 (décision 47) » (trame.js lit encore `Pi.progression`).
3. Les clés t300, t600, t900 de chiffres.json restent celles du premier passage ; seul critere900 est neuf (8ea22e7).

### 11.5 Branchements dus au lot 0a (fichiers non touchés)

- trame.js : `ac[AC_PROGRESSION] = progressionCarte(monde)` (import depuis evolution/apercus-cartes.js) ; corps.js peut
  alors retirer `pioche.progression` de l'état déclaré.
- corps.js : `exploratrice: 0` dans `etatJ2.evolution` ; croissance.js : `+1` à la naissance d'une cellule dont la mère
  est l'exploratrice élue de son bloc, sur une cellule d'un gisement non vide (fait 9).
- regles.js : `installerEvolution(monde)` dans installerRegles (mineur 8).
- contact.js : `E.morsure` (S pris par Morsure) pour le fait 6.

### 11.6 Mesures et suites

- Parties de Métabolisme : six tranches de 10 graines lancées ensemble sous `nice -n 19`, environ 2 min de mur, sous
  charge.
- `nice -n 19 npm test` sur acc711b : 1 005 essais, 984 passent, 21 échouent (le détail est au § 11.6 de lot-r.md : 3
  essais en attente de 0a, 18 échecs déjà là au départ, hors des fichiers de R et de E). `npm run verifier` : « 159
  fichiers, syntaxe correcte ».

### 11.7 Au directeur

1. Charognard manque le critère des 900 s (gain nul, identique au sauvage) : proposition, vérifier que la place de
   référence produit des détritus avant tout recalage, puis la ligne Allèles du § 2.4.
2. Lecture du gain apparié (moyenne des différences / moyenne du sauvage, et non moyenne des gains relatifs) : à
   confirmer ; les deux lectures donnent ici le même verdict pour Fermentation (min +4,6 % ; la matière gagne sur
   chaque graine).

## 12. Stabilisation du J2 (08/12, nuit) : décision 62 et échecs restants des lots E et R

Travail à la suite sur j2, depuis 212da88 (§ 0.10 du cahier, décisions 52 à 62). Commits : 346bfac, 93fbd5d, 0ea5be7,
5967717 (échecs de R et E, voir aussi lot-r.md § 12), d30b250, d545060, b3f437f, 39c66ba (décision 62). Tout temps est
pris **sous charge** (conteneur à 4 cœurs partagé, `nice -n 19`).

### 12.1 Champ 30 (décision 47)

trame.js écrit `ac[AC_PROGRESSION] = progressionCarte(monde)` (import depuis evolution/apercus-cartes.js) au lieu de
`pioche.progression`, qui reste déclaré et vaut 0 (5967717). L'essai « fantôme de carte : la trame republiée pendant le
calcul montre la progression au champ 30 (décision 47) », commis par E au second passage et rouge au départ de ce travail,
passe ; apercus-cartes.test et frontiere.test : 22 sur 22.

### 12.2 Décision 62

1. **L'expression en attente part au pouls qui suit la fin de l'onde.** Le code de 0a le tient déjà (garde `finie`
   d'etapeExpression). Essai neuf, commis seul avant les documents (d30b250) : « expression (suiteActeII) : l'expression en
   attente part à la fin de pouls qui suit la fin de l'onde, pas à la même (décision 62) » ; le prix est posé au trésor à
   chaque fin de pouls, si bien que seul l'ordre des pouls retient l'expression ; il vérifie l'absence d'expression à la
   fin de pouls où l'onde finit (un seul jeu, génome inchangé), puis l'expression 60 tics plus tard. Vu en échec sous la
   mutation « finie retiré de la garde » (expression.test : 2 échecs, lui et l'essai « puis un seul »), vert sur le code.
   Écrit dans l'en-tête d'expression.js et au modele.md § 3.15 (d545060). Le cahier lui-même est hors de ce dossier.
2. **Lecture du gain de Métabolisme** : moyenne des différences appariées sur la moyenne du sauvage. C'est la lecture de
   `critereMetabolisme` (tools/alleles.mjs) depuis 8ea22e7 ; l'essai « appariement par graine » la distingue de la moyenne
   des gains relatifs (gains 1 et 0 sur des sauvages 100 et 300 : 0,25, et non 0,5). Rien à changer.
3. **Détritus de proie de la place de référence, avant tout recalage du Charognard.** Relevé neuf `releveDetritus(monde,
   o)` et mode `detritus` de tools/alleles.mjs (essais d'abord, b3f437f, vus en échec : export absent ; code 39c66ba ;
   sous la mutation « les détritus de o comptés comme proie », le premier essai échoue). Mesure : `nice -n 19 node
   tools/alleles.mjs detritus --graines 1-10|11-20 --tics 9000 --allele 0|2` (place de référence, objectif ouvrage, joueur
   scripté), à 900 s, sommes sur les graines 1 à 20 :

   | Génome | Organismes (max) | Détritus de proie (S) | Détritus propres (S) | Repris hors gisement (S) | Extrait (S) |
   |---|---|---|---|---|---|
   | sauvage | 1 | 0 | 712,89 | 9,32 | 197 313,3 |
   | Charognard | 1 | 0 | 379,00 | 13,16 | 168 027,3 |

   **La place de référence ne produit aucun détritus de proie** : elle n'a qu'un organisme sur chaque graine (essai « la
   place de référence n'a qu'un organisme »). Les seuls détritus sont ceux du corps lui-même (cellules seules mortes au sol),
   et ce qui en est repris pèse 0,66 S par graine pour le Charognard, moins de 0,01 % de son extraction. La part
   `richesseDetritus` (1,5) du Charognard n'a donc rien à lire sur cette place : un recalage de cette part n'y serait pas
   mesurable. Aucun recalage n'est fait (au directeur, § 12.4).
   Remesure du critère des 900 s sur j2 à 39c66ba (`node tools/alleles.mjs parties --locus -1|4 --allele 0|1|2 --graines
   1-10|11-20 --tics 9000`, puis `critereMetabolisme`), joueur scripté, sans verdict de l'expert :
   - Fermentation : cellules +8,76 % [−2,01 % ; +25,88 %], matière **+20,49 %** [+5,83 % ; +43,95 %] : atteint ;
   - Charognard : cellules +3,03 % [−11,19 % ; +31,04 %], matière **+14,75 %** [−0,77 % ; +37,68 %] : manqué de peu.
   Le Charognard n'est plus identique au sauvage (§ 11.1, mesure faite avant les branchements de la décision 45) : depuis
   que transport.js lit le jeu, ses flocons frais (× 0,7) font baisser l'extraction de 14,8 % ; le gain de matière vient
   donc des flocons, non des détritus. alleles.md et chiffres.json (clé critere900) gardent le chiffre de 8ea22e7 : ils
   ne sont pas réécrits ici (le mode `assembler` réécrit toutes les clés).

### 12.3 npm test avant et après (nice -n 19, en 5 tranches de fichiers, chacune sous 3 minutes, sous charge)

- Avant (212da88) : 1 133 essais, 1 116 réussis, **17 échecs**.
- Après (39c66ba) : 1 136 essais (3 neufs : expression décision 62, deux de alleles-detritus), 1 122 réussis,
  **14 échecs**. `diff` des deux listes : seuls disparaissent « fantôme de carte … champ 30 (décision 47) », « rivale : …
  ≡ 2 (mod 10) (décision 44) » et « rivales : duelMiroir pose sansTache = 1 … (décision 44) » ; aucun échec ajouté.
- Les 14 restants, chacun avec sa cause : les 4 de la dette du J1 (décision 31 : coupe d'une vraie boucle ; famine
  graines 1 à 5 ; famine graines 1 à 20 ; trésor à deux nutriments) ; 7 essais à graine fixe du lot 0a que le pavage
  centré fait tomber (décision 53 : J1-04a, cœur repu, délié, tresor-croissance, restaurerPartie versionEtat 1, exploration
  sans cible, coupe de tronc contournée s'il existe une boucle ; lot-0b.md § 14.3) ; J2-01 c (contact, décision 55, 0a) ;
  décision 45, ligne Éclaireuse (0a, lot-0a.md, au directeur 1) ; marques fait 9 (nom du compte, ci-dessous).
- `npm run verifier` : « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; vérification : 165
  fichiers, syntaxe correcte ».

### 12.4 Au directeur

1. **Charognard** : la place de référence n'a pas de proie, donc pas de détritus de proie (§ 12.2, 3). Proposition :
   ne pas recaler `richesseDetritus` sur elle ; mesurer le Charognard là où une proie laisse des détritus (Premier
   contact : Dévorer, coupes et Morsure d'Azur, ou la scène duelMiroir), ou reporter son critère des 900 s au J3 avec les
   rivales qui reviennent ; sinon, ligne Allèles du § 2.4 (le gain de matière actuel, +14,75 %, vient des flocons).
2. **Fait 9** (inchangé depuis lot-0b.md § 14.4, 1) : l'essai de marques.test pose `evolution.exploratrice`, le compte
   déclaré et écrit par 0a s'appelle `evolution.exploration` (branchements.test l'exige sous ce nom). Proposition reprise :
   garder `exploration` et refonder le montage de l'essai sur ce nom, aucun seuil changé.
3. **chiffres.json et alleles.md** : republier critere900 (et t300 à t900) après les branchements de la décision 45, avec
   l'expert du lot L ; les chiffres de 8ea22e7 ne décrivent plus le jeu.
