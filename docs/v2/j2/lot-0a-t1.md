# Lot 0a, tâche 1 « Contrats » — rapport

Branche j2-corps, base 60dcf09 (fin du J1). Cahier : jalon 2, § 7.2, tâche 1 ; § 3.2 à § 3.7, § 3.11. Seule la
tâche 1 est faite ; la tâche 0 (dette des quatre essais) vient après la fusion, R9 n'est pas refait (décision 33).

## 0. Relevés d'avant le code (R5, R7, R9, P4)

Pris sur 60dcf09 avant le premier commit de la tâche (lecture du code et `node --input-type=module -e "import(...)"`
pour chaque module de la « Base du J2 »).

- **R5, valeurs du J1 que le J2 lit sans les changer.**
  - Plafond de l'acte I : **15 S** par nutriment de base, porté par `P.plafondActeI` (src/logique/parametres.js,
    défaut 15), et non par les données du lieu. `PLAFONDS` garde 60 S hors lieu.
  - `curiositeDepart` d'Éveil : 1. `retenueLobe` : 1.
  - Seuil d'allocation d'un tic du J1 : 16 384 octets + 100 par événement du corps + 1 024 par événement des structures.
  - J1-13a (docs/v2/j1/controle-final.md) : 2 000 cellules, charge 0, moyenne 1,246 ms, p99 2,204 ms.
  - Le trésor ne paie jamais la croissance au J1 : `depenser` n'a aucun appelant.
- **R7 (refuge du cœur)** : livré par le correcteur du corps du J1. `refugierCoeurs` est dans src/logique/coeur.js,
  appelé par `enterrer`. Ses cas tournent tels quels.
- **R9** : livré. `sceneReference` a l'option `grains` (GRAINS9 par défaut) ; tools/anisotropie.mjs a `--tourner`
  (docs/v2/j1/correction-corps.md). Pas refait.
- **P4, exports absents** :
  - src/logique/bilan.js n'exporte pas `bilanOrganisme`. Il exporte `matiereOrganisme` et `bilanPouls`.
  - src/logique/scenes.js nomme ses scènes `sceneReference`, `sceneAppel`, `sceneBarre`, `sceneDisque` et
    `sceneDisqueNourri`, et non `reference`, `appel`, `barre`, `disque` et `disqueNourri`. Les noms de partie.js
    (`{ scene: 'reference' }`, etc.) restent ceux du cahier.
  - Tous les autres modules de la base sont complets.

## 1. Ce qui est fait

- **Codes et raisons (§ 3.4)**, dans trame-format.js :
  - commandes 8 à 13 : rendre, pousser, mordre, traiter, exprimer, pioche ;
  - raisons 11 à 20 ;
  - cause de perte 4 (objectifManque) ;
  - objectifs 2 à 5.
  - commandes.js reconnaît les commandes neuves. Il les refuse avec leur code quand leur notion est fermée, et
    valide leurs arguments (`cibleSouche`). Il passe ensuite aux exécuteurs, qui sont des souches neutres en attendant
    les lots qui portent les règles.
  - `REGLAGES.garde` vaut [0,45, 0,6, 0,8].
- **Événements 22 à 37 (§ 3.6)** : codes, arguments et noms ; ils passent par le tampon préalloué des événements.
- **Trame du J2** :
  - Champs 20 à 35, pour une trame de 63·N + 13 812 octets (695 220 à Éveil). Les 19 champs du J1 gardent leurs
    décalages.
  - Masque de pénombre : une autre souche n'apparaît que sur les cellules révélées à l'organisme 1.
  - `sansTache` : un gisement à 1 n'a pas de tache floue au champ 8 tant qu'il n'est pas révélé.
  - Les champs 20 à 35 sont écrits depuis l'état déclaré, et valent 0 tant que leur règle manque.
  - docs/v2/trame.md est complété.
- **État déclaré (§ 3.7)** :
  - Champs `j2` du monde : territoire, contactN, cicatrice, entaillee.
  - Champs `j2` des organismes : humeur, livre, pasContactSuite, genome, marques, profil.
  - État simple `monde.etatJ2` : brecheE, brecheC, lieu.breche, sansTache, pioche, annonces, poussées, mercis,
    cicatrices, etc.
  - État simple `org.etatJ2` : souche, epargnee, jetons, telegraphes, feuille, etc.
  - Tout cet état est dans l'instantané, l'état creux (format VERSION 2, la version 1 se lit toujours) et l'empreinte.
  - L'empreinte ne compte la part J2 que quand elle s'écarte de sa valeur de chargement (`monde.neutreJ2`). C'est
    pourquoi l'empreinte du J1 est inchangée : tests/jumelle.test.mjs rejoue j1-01-g1 (partie neuve et état du J1 relu), tic 600 = 1552108506 et
    tic 1200 = 4252065937.
- **Étapes et points d'appel (§ 3.2, § 3.11)** :
  - src/logique/appels.js définit les 12 points d'appel : arbitrageNaissance, bordFige, bornesVeines, demandeContact,
    departOnde, facteurEntretien, fonteRendre, naissancePermise, parametresCellule, pointsPointe, solDe et
    versementPoussee.
  - `monde.appels` est posé une fois par `installerRegles`, avant la chauffe, puis gelé.
  - Un point par cellule n'est appelé que s'il n'est pas neutre (`estNeutre`).
  - `departOnde` passe par pouls.js et `bornesVeines` par veines.js.
  - Les étapes neuves (contacts, territoire, humeur, observateur, expression, etc.) sont dans regles.js, avec leurs
    congruences, et sont neutres.
- **partie.js (§ 3.3)** :
  - Nouvelles fonctions : `creerJumelle`, `copierDans` (sans allocation : copieurs compilés et crochets `apresCopie`),
    `avancerJumelle`, `republierTrame`, `soumettreAutomate`, `choisirCarte` (souche) et `porteePartie`.
  - `creerPartie` accepte `porte` et `reglagesForces`.
  - `etatPartie` rend aussi `pioche`.
  - `restaurerPartie` relit un état de versionEtat 1 : tests/donnees/sauvegarde-j1-eveil.plsm, figé ici.
- **Scènes** :
  - `contact` et `duelMiroir` sont dans scenes.js.
  - `suiteActeII` et les options `cran` et `objectif` de `reference` sont dans partie.js.
  - L'option `souche` de `reference` est dans scenes.js.
- **Souches des fichiers neufs des autres lots (§ 3.11)** : contact, territoire, humeur, poussee, rendre, traiter,
  observateur, apercus, rivales/*, evolution/*, lieux/objectifs, jeu/fantome, jeu/campagne, jeu/automates/*, et
  interface/automates/politique-*. Chacun exporte ses noms, avec un corps neutre.

## 2. Fichiers et API

Commits, du plus ancien au plus récent :

| Commit | Contenu |
|---|---|
| 4b9e502 | Tests d'abord, vus en échec |
| c54ad6c | trame-format.js, docs/v2/trame.md |
| 90238eb | Codes, commandes, état déclaré, souches |
| d568472 | Étapes, points d'appel |
| 49aa512 | Écriture de la trame du J2 |
| b87a720 | Partie, jumelle, scènes, état creux v2 |
| 56d9449 | Corrections après la suite complète (§ 5) |

Fichiers touchés par le lot 0a selon § 7.2 : src/logique/regles.js, commandes.js, contact.js, territoire.js, humeur.js,
poussee.js, rendre.js, traiter.js, coupe.js, corps.js, monde.js, bilan.js, transport.js, croissance.js, tissu.js,
pointes.js, veines.js, pouls.js, sol.js, parametres.js, scenes.js, trame-format.js et trame.js ; src/jeu/partie.js ;
docs/v2/trame.md et docs/v2/modele.md ; tests/donnees/sauvegarde-j1-eveil.plsm.

Fichiers neufs : src/logique/appels.js, ainsi que les souches listées au § 1.

**Fichiers hors de la liste du § 7.2**, touchés et signalés :

- **src/jeu/creux.js** : format d'état VERSION 2, nécessaire pour que l'état du J2 passe par la sauvegarde (§ 3.7).
- **src/logique/structures/installation.js** : crochet `apresCopie`, qui remplace une restauration pour la jumelle.
- **tools/modele.mjs** : il lit l'ordre des étapes avec « (p:φ) ».
- Souches nommées par le § 3.11 et appartenant à d'autres lots : src/logique/observateur.js, apercus.js, rivales/*,
  evolution/*, lieux/objectifs.js ; src/jeu/fantome.js, campagne.js, automates/* ; src/interface/automates/politique-*.

API (signatures exportées ajoutées) :

- partie.js :
  - `creerPartie(source, { graine, journal, bruitLongueur, porte, reglagesForces })`
  - `soumettreAutomate(P, org, commande)` → `{ tic }`
  - `republierTrame(P, { fantome, carte })`
  - `etatPartie(P)` → `{ etat, tic, cause, pic, pioche }`
  - `choisirCarte(P, choix)` → booléen
  - `porteePartie(P)` → l'état porté
  - `creerJumelle(P)` → J
  - `copierDans(J, P, options)`
  - `avancerJumelle(J, nTics)` → l'empreinte
  - `restaurerPartie(source, sauvegarde, { queue })` : lit aussi la versionEtat 1.
- appels.js : `APPELS_NEUTRES`, `estNeutre(monde, nom)`, `installerAppels(monde, remplacements)`.
- corps.js : `etatMondeJ2(monde)`, `etatOrganismeJ2(org)`, `installerEtatJ2(monde)`.
- scenes.js : `sceneContact({ graine, paroi, morsure, veine, miroir, bruitLongueur, regles })`,
  `sceneDuelMiroir({ graine, bruitLongueur, regles, surcharges })`, et l'option `souche` de `sceneReference`.
- trame-format.js : les constantes des champs 20 à 35 (AC_, AF_, AN_, etc.), `ACTES_SORT`, les codes étendus,
  `tailleTrame` = 63·W·H + 13 812.

## 3. Tests

- **npm test** (56d9449, sous nice -n 19) : 730 tests, 726 réussis, 4 en échec, 0 sauté, 0 à faire. Les quatre échecs
  sont les essais de la dette du J1, et eux seuls :
  - « émergence : la coupe d'une vraie boucle est contournée, celle d'un pont ne l'est pas, sur le même instantané
    (5 graines) » ;
  - « émergence : famine, à +180 s, … (graines 1 à 5) » ;
  - « émergence : famine, à +180 s, … (graines 1 à 20) » ;
  - « trésor : à deux nutriments, le cœur prélève chacun pour lui-même ; à 600 s, le trésor atteint au moins la base
    de non-régression prise à 05807ab (graines 1 à 3) ».
  - Base 60dcf09 : 702 tests, 4 échecs (les mêmes).
- **npm run verifier** : « vérification : 143 fichiers, syntaxe correcte ».
- **Tests neufs** : trame-j2 (10), commandes-j2 (5), jumelle (7), ainsi que des ajouts à frontiere (4) et à ordre (2).
- **Vus en échec d'abord.** Sur 4b9e502, la commande
  `nice -n 19 node --test tests/{trame-j2,commandes-j2,jumelle,frontiere,ordre,trame-format,trame,lecteur-trame,commandes,partie}.test.mjs`
  donne 81 tests, 62 réussis, 19 en échec, dont :
  - les fichiers trame-j2, commandes-j2 et jumelle (modules et exports absents) ;
  - les 4 ajouts de frontiere ;
  - les 2 ordres du J2 ;
  - la taille de trame dans trame-format, trame, lecteur-trame (fabrique) et partie ;
  - les codes dans trame-format et commandes ;
  - garde dans commandes.

**Tests du J1 refondus (§ 8, règle retirée).** Chacun a une preuve par mutation, jouée dans une copie jetable de
56d9449 (/tmp/mut, avec sed puis `node --test` sur les fichiers concernés, puis restauration) :

| Test | Ancien (J1) | Nouveau (J2) | Mutation → résultat |
|---|---|---|---|
| trame-format : disposition | 59·N + 9 788, 19 champs, 647 932 à Éveil | 63·N + 13 812, 35 champs (les 19 du J1 gardent leurs décalages, qui finissent à 59·N + 9 788), 695 220 | `tailleTrame` en 62·W·H → 18 échecs (trame-format, trame, partie) ; champ 35 à 11 lignes → 5 échecs (fabrique, lecteur : tampon refusé, disposition, parties, trame.md) |
| trame : taille | 647 932, tampon de 647 931 refusé | 695 220, tampon de 695 219 refusé | même mutation → échec |
| lecteur-trame (fabrique) | `t.byteLength === 59·n + 9788` | 63·n + 13 812 | champ 35 à 11 lignes → échec |
| partie : création | 59·N + 9 788, 647 932 ; `etatPartie` sans pioche | 695 220 ; `etatPartie` avec `pioche: false` (§ 3.3) | `etatPartie` sans pioche → 2 échecs (création, issue) |
| trame-format : codes | COMMANDES 1 à 7, RAISONS 1 à 10, CAUSES 1 à 3, OBJECTIFS { flocons } | + commandes 8 à 13, raisons 11 à 20, cause 4, objectifs 2 à 5, événements 22 à 37 | `pasDePioche` à 21 → échec ; `pioche` à 14 → échec |
| commandes : regler/notions/refus | garde : « notion fermée », `REGLAGES.garde = []` | garde est une notion du J2 ; la valeur 1 est refusée « valeur invalide » (5) ; `REGLAGES.garde = [0,45, 0,6, 0,8]` ; les raisons du J1 (1 à 10) sont vues ici, celles du J2 dans commandes-j2 | `REGLAGES.garde = []` → échec |
| etat : scène de tous les champs | pas d'état du J2 | `etatJ2.` et les champs j2 sont exclus comme notions d'après ; `etatJ2.sansTache` est exigé (poserGisement l'écrit) | sansTache jamais poussé → échec (« ne changent jamais ») ; une règle qui écrit `etatJ2.brecheE` → échec (« exclus changent en place ») |
| ordre : état miroir | tous les champs d'organisme ont la longueur N | un champ du J2 d'une autre longueur (humeur, genome, …) se compare case à case | `genome[0] = org.id` à chaque tic → échec (miroirDeux) |

## 4. Critères et mesures

Toutes les mesures de temps sont **sous charge** : la machine est partagée (4 cœurs) et la charge était de 1,62 au
début de la mesure, plus de 1,5. Elles n'ont pas valeur de verdict.

| Critère | Valeur | Charge | Commande |
|---|---|---|---|
| 63·N + 13 812 octets ; décalages du § 3.5 ; trame.md relu | atteint (tests verts) | — | `node --test tests/trame-j2.test.mjs tests/trame-format.test.mjs` |
| Masque de pénombre : une cellule d'Azur non révélée changée laisse la trame identique, octet pour octet | atteint | — | trame-j2.test.mjs |
| sansTache : pas de tache non révélée, tache une fois révélée ; un gisement à 0 garde la sienne | atteint | — | trame-j2.test.mjs |
| Commandes neuves refusées avec leur code, notion fermée ; raisons 11 à 20 nommées | atteint | — | commandes-j2.test.mjs |
| copierDans sans allocation | 0 octet sur 200 copies (processus à part) | — | jumelle.test.mjs (tests/aides/allocations-jumelle.mjs) |
| avancerJumelle(n) = empreinte de la partie après n tics ; bordFige neutre | atteint | — | jumelle.test.mjs |
| restaurerPartie d'un état de versionEtat 1 | atteint | — | jumelle.test.mjs |
| L'état déclaré neuf compte dans l'empreinte, l'instantané et l'état creux ; il vaut 0 à la création | atteint (chaque champ muté) | — | jumelle.test.mjs |
| Souches : chaque fichier neuf exporte ses noms et rend sa valeur neutre ; points d'appel gelés et neutres | atteint | — | frontiere.test.mjs |
| Empreinte du J1 inchangée | tic 600 = 1552108506, tic 1200 = 4252065937 | — | tests/jumelle.test.mjs (restaurerPartie d’un état de versionEtat 1) |
| Redessin de l'écran (J1-21) | aucun panneau, trames 400 : 49,7 o (seuil 96) ; trames 1 000 : 22,5 ; lecture sur flocon : 107,9 (seuil 256) ; question : 39,7 | — | `node --expose-gc --no-concurrent-recompilation --min-semi-space-size=64 tests/aides/allocations-ecran.mjs 2000 [panneau] --debut 400 --court` |
| Coût par tic avant et après | voir ci-dessous | 1,62 → 1,27 | script entrelacé (ci-dessous) |

**Coût par tic, entrelacé.** La scène disque passe par partie.js (2 000 cellules, K = 1, graine 1, 3 000 tics, nice -n 19).
On fait cinq exécutions de chaque version, en alternance, chacune dans son propre processus : témoin 60dcf09 (worktree
détaché), puis 56d9449.

| Version | Moyenne des moyennes | Moyennes, une par exécution | Médianes | p99 |
|---|---|---|---|---|
| Témoin 60dcf09 | 1,350 ms | 1,280 ; 1,275 ; 1,419 ; 1,353 ; 1,422 | 1,05 à 1,23 | 5,87 à 6,34 |
| J2 tâche 1 | 1,391 ms | 1,334 ; 1,342 ; 1,455 ; 1,378 ; 1,447 | 1,11 à 1,25 | 5,97 à 6,82 |

Le rapport apparié vaut 1,042 ; 1,052 ; 1,025 ; 1,018 ; 1,018, de médiane 1,025 : environ +2,5 % (de +1,8 à
+5,2 %), sous charge. `tools/perf.mjs --j1 --temoin` ne s'applique pas à un témoin du J1 : il importe `sceneDisque`
du tools/perf.mjs du témoin, que 60dcf09 n'exporte plus (« sceneT is not a function »). La mesure a donc été faite par
un script hors dépôt qui fait la même boucle que `executionMesuree` de tools/perf.mjs sur les deux racines.

## 5. Défauts trouvés par la suite complète et corrigés (56d9449)

- **Allocation des redessins de l'écran (J1-21), de 49,7 à 241,7 octets par redessin.**
  - Les vues de trame étaient identiques au témoin, octet pour octet, sur 100 trames. L'excès venait de `scene`, dans
    lentilles.js (profil d'allocation échantillonné).
  - Cause : les objets `{}` que lentilles.js remplit (x, y, r…) partagent leurs formes cachées V8 avec tout objet
    littéral qui commence par les mêmes clés. Les cicatrices de `etatMondeJ2` commençaient par `{ x: -1, y: -1, … }`,
    des entiers, ce qui faisait ranger chaque nombre à virgule de l'écran dans une boîte neuve.
  - Correction : les cicatrices commencent par `fin`. Aucun code de l'interface n'a changé.
- **sansTache décalé d'un rang.** Le drapeau naissait `[0]` alors qu'aucun gisement n'était encore posé, et les
  gisements posés avant `installerEtatJ2` n'en avaient pas. Il naît vide, puis reçoit un 0 par gisement déjà posé.
  poserGisement ajoute les suivants.
- **Tri hors de `trier`** : l'empreinte rangeait les clés du J2 par `.sort()`. Elle passe par `trier` (alea.js).
- **`etatPartie.pioche`** : les tests de partie suivent le contrat du § 3.3 (refondus, voir § 3).

## 6. Choix faits (non tranchés par le cahier)

- **Conteneurs de l'état simple.** L'état simple du J2 est dans `monde.etatJ2` et `org.etatJ2`, à part de `etat`, pour
  que l'empreinte du J1 ne change pas tant que la part J2 est neutre.
- **`sansTache`** : une liste `monde.etatJ2.sansTache[numero]`, et non un champ `gisements[].sansTache`. Les fiches de
  gisement sont des données simples du J1, et la jumelle copie l'état simple du J2 d'un seul tenant. Le chargeur (lot L)
  copiera le champ JSON du gisement dans cette liste.
- **La brèche** est dans `etatJ2.lieu.breche` (`{ x0, y0, x1, y1 }` ou null).
- **`departOnde(monde, org, h, H)`** rend une cellule, par défaut la cellule du cœur.
- **`bordFige`** est null au repos. La région figée est tenue dans `monde.travail.bordFige`.
- **`arbitrageNaissance` neutre** : il rend l'organisme du J1. Le terme o2 de l'arbitrage vaut 0 tant que la règle
  manque.
- **`solDe`** est appelé dans corps.js. **`parametresCellule` n'est pas encore branché** : la disposition des paramètres
  par cellule est celle du lot E.
- **`calculerApercus`** est appelé par organisme, dans un tampon unique de 24 réels.
- **Champs de la trame tant que leur règle manque** :
  - Champ 23 : une souche sans cellule révélée est une ligne VIDE ; la matière vient de `bilan.matiere[0]`, en
    millièmes.
  - Champ 24 : épingles des autres souches dont la cible est révélée.
  - Champ 29 : copie de `travail.apercus`, puis cran, curiosité, `phiCoeur[0]` et la fin du dernier verrou futur.
  - Champs 31, 32, 33 et 34 : 0.
  - Champ 35 : une ligne de jeton absente s'écrit 0, −1, 0.
- **Événements du J2** : ils sont codés pour tous les organismes. Le masque de pénombre, et non le codage, cache ce
  que l'organisme 1 ne voit pas.
- **Objectif `'ouvrage'`** : il est posé (`{ type: 'ouvrage', n: 9 }`) sans sa règle, qui appartient à
  lieux/objectifs.js (lot L).
- **`pioche`** est une commande sans notion : elle est refusée « pas de pioche » (19) hors pioche ouverte.
- **Garde** : sa valeur se règle par la table [0,45, 0,6, 0,8]. Le paramètre lu est `phiCoeur[0]` (φC du sucre,
  § 3.10.13). La règle qui le lit est celle de la tâche du lot qui la porte.

## 7. Replis ouverts

Aucun.

## 8. Noms changés

`cibleValide` (J1) est gardé. Le contrôle des cibles des commandes du J2 s'appelle `cibleSouche`.

Aucun nom exporté du J1 n'est renommé.

## 9. Écarts et Divergences

- **suiteActeII et les options `cran` et `objectif` de `reference`** sont construites dans `construire` de partie.js, et
  non dans scenes.js comme le dit le § 3.1. Raison : elles posent l'acte, l'objectif et le réglage par la partie, après
  la scène. L'option `souche` est bien dans scenes.js.
- **`gisements[].sansTache`** est tenu dans `monde.etatJ2.sansTache[numero]` (voir § 6).
- **creux.js et structures/installation.js** sont touchés alors qu'ils ne sont pas dans la liste du § 7.2 (voir § 2).
- **Contrat de `tools/perf.mjs --temoin`** : il n'accepte pas un témoin du J1. La mesure entrelacée est faite hors de
  l'outil (voir § 4).

## 10. Au directeur

1. **Source unique du plafond de l'acte I (décision 32).** Le plafond vaut 15 S dans `P.plafondActeI`
   (parametres.js), et non dans les données du lieu. Proposition : le porter dans les données communes des lieux
   (§ 4) à la tâche du lot L qui charge les lieux, `P.plafondActeI` gardant 15 par défaut.
2. **P4 : `bilanOrganisme` absent de bilan.js.** Proposition : le cahier lit `matiereOrganisme` (même rôle) ; sinon,
   ajouter un alias `bilanOrganisme` à la tâche 5 du lot 0a (bilan).
3. **P4 : les noms des scènes sont préfixés « scene ».** Proposition : garder les noms du J1 dans scenes.js. Le cahier
   nomme les scènes par leur nom de partie (`{ scene: 'reference' }`), que partie.js accepte.
4. **tools/perf.mjs `--temoin` contre un témoin du J1** : proposition d'ajouter `--temoin-partie`, qui chronomètre la
   scène disque par le partie.js du témoin (la boucle utilisée au § 4), à une tâche d'outillage du lot 0a.
5. **Formes cachées partagées entre la logique et l'écran** (§ 5) : un objet littéral de l'état qui commence par x, y
   entiers peut faire allouer l'écran. Proposition : une ligne dans docs/v2/architecture.md (« un objet de l'état ne
   commence pas par x, y ») et le test d'allocation de l'écran gardé dans npm test, comme aujourd'hui.

## 11. Limites

- Les mesures de temps sont sous charge (1,62 au début, plus de 1,5) et n'ont pas valeur de verdict.
- Le coût de l'écriture de la trame (`tools/perf.mjs --trame`) n'a pas été mesuré à cette tâche.
- Les règles derrière les souches (contacts, territoire, Humeur, Poussée, etc.) sont celles des tâches suivantes. À
  cette tâche, les champs 20 à 35 valent 0, ou ce que le § 6 dit.
