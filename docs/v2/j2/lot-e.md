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
