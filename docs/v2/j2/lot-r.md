# Lot R « rivales et Azur » — rapport (jalon 2, cahier § 7.4)

Branche j2-rivales, base 1b9b754. Toutes les durées sont mesurées au conteneur, **sous charge** (machine partagée de
4 cœurs ; parties longues et arène sous `nice -n 19`). Le palier 2 du lot 0a (« v2 : palier 2 du lot 0a ») n'existait pas
sur j2-corps à la fin du lot (tête 7efc9fd, dont le rapport dit les tâches 3 à 10 de 0a non faites) : il n'a pas été
fusionné. Les règles de Morsure, de coupe étrangère, de Poussée, de Rendre et de Traiter sont donc encore les souches
neutres de 0a ; la décision des rivales les appelle par les exécuteurs de commandes.js, et ses essais vérifient la
décision, le télégraphe, la revalidation et les refus, pas l'effet de ces règles.

## 1. Fait

- **Tâche 0 (décision 38), biais de position.** Diagnostic fait ; la cause est dans src/logique (fichier du lot 0a,
  pointes.js) : décrite au § 7 avec sa reproduction et la correction proposée, **non appliquée**. Outil :
  tools/biais-position.mjs.
- **Tâche 1, règle d'Azur** : azur.test.mjs (vu échouer), azur.js par le point d'appel naissancePermise, tools/azur.mjs
  (partie longue de J2-12 a sur la scène).
- **Tâche 2, estimateurs** : estimateurs.test.mjs (un cas fixe par estimateur, vu échouer), estimateurs.js, donnees.js.
- **Tâche 3, décision et télégraphe** : rivale.test.mjs (vu échouer), rivale.js.
- **Tâche 4, sort d'un cœur à merci** : trois états fabriqués (vu échouer), le code dans rivale.js.
- **Tâche 5, coût et chauffe** : essai de la chauffe (vu échouer), chauffe dans rivale.js, `tools/perf.mjs --rivale`.
- **Tâche 6, symétrie** : deux essais à b = 0 (vus échouer), tools/symetrie.mjs pour l'écart des 600 tics à b = 0,15.

Commits (tous « v2 : … ») : 9bb0627 (outil de la tâche 0), 64cc145 / 709b1ae (tâche 1), d6ce68e / 64fa339 (tâche 2),
976cd94 / 3dd21de (tâche 3), 5977cb2 / ce25e0c (tâche 4), 09f2097 / 776bfdb (tâche 5), 79d96e1 / ff985ee (tâche 6),
3a94d05 (correction de la chauffe, voir § 9), puis ce rapport.

## 2. Fichiers et API

Fichiers du lot : src/logique/rivales/azur.js, estimateurs.js, rivale.js, donnees.js ; tests/azur.test.mjs,
estimateurs.test.mjs, rivale.test.mjs ; tools/biais-position.mjs, tools/azur.mjs, tools/symetrie.mjs.
Fichiers d'autres lots touchés (signalés) :
- src/logique/regles.js (0a) : `installerAppels(monde, { naissancePermise: naissanceAzur, ...appels })` ; appel de
  `prechaufferRivales(monde)` quand les structures sont installées (et leur chauffe permise) ; l'étape des rivales part de
  l'organisme 1 (`for (let o = 1; …)`) au lieu de 2, deciderRivale ne jouant que les rivales.
- src/logique/corps.js (0a), état déclaré du J2 : `souche: 1` par défaut pour tout organisme (au lieu de
  `org.joueur ? 1 : 2`) ; nouveaux champs `rivale: false` et `prise: 0` d'etatJ2 ; lignes de télégraphe étendues de
  `x1, y1, acte`.
- tools/perf.mjs : option `--rivale` (et `--decisions`). Le cahier dit l'option posée par 0a ; elle n'existait pas : R l'a
  posée avec la décision qu'elle chronomètre.

API :
- azur.js : `SOUCHE_AZUR = 2` ; `arcsAzur(monde, o, i)` → nombre d'arcs des voisines d'Azur dans l'anneau E, SE, S, SO, O,
  NO, N, NE ; `naissanceAzur(monde, o, i)` → booléen (vrai hors souche 2 ; sinon un seul arc et un seul corps touché).
- donnees.js : `DONNEES_RIVALES` = { azur { souche, poids, periode }, sauvage { … }, seuils { a, b }, estimateurs { v 3,
  qRef 6, e 0,6, largeurFront 3, valeursTache [100, 600, 1200], horizon 10, portee 60, rayonEtendue 6, rayonFlair 30,
  rayonCouloir 3, rayonCoupe 1,5, partPonts [1, 0,92, 0,8], longueurCran [293, 387, 554], prixMorsure 50, prixCoupe 15,
  prixPoussee 5, prixJeton 5, prixHumeur 3, contact { γ 0,25, γM 2, φM 0,3, r0 1, kC 0,1 } }, telegraphe 60 }.
- estimateurs.js : `estimer(monde, o, candidat, sortie: Float64Array(5))` → prix (S ; Infinity hors d'atteinte ; sans
  candidat : sortie à 0 et Infinity), sortie = [g_V, g_E, g_P, g_R, g_F] en S sur 10 pouls ; `preparerEstimateurs(monde,
  o)` (calcule d_r) ; `distanceRivale(monde, i)` → cellules (0 sur une cellule de r, Infinity au-delà de 60) ;
  `nouveauCandidat()` ; `GENRE_CRAN = 9` ; `G_V … G_F`.
- rivale.js : `deciderRivale(monde, o, sortie: Int32Array(8))` → genre (sortie : genre, x, y, cible, tEffet, x1, y1,
  acte) ; `estRivale(monde, o)` ; `poidsRivale(org)` → Float64Array(5) ; `utilite(g, w, prix)` → U ;
  `candidatsRivale(monde, o)` → n, et `listeCandidats(monde)` ; `choisirCandidat(liste, n)` → indice ou −1 ;
  `sortDuCoeur(monde, r, q, sortie: Float64Array(3))` → 'devorer' | 'epargner' (sortie : g_V, g_R, g_P) ;
  `prechaufferRivales(modele)` ; `genresChauffes()`.
- Événements publiés : `telegraphe { org, genre, x, y, cible, tEffet }`, `sortAnnonce { org, acte, cible, tEffet }`,
  `merciLeve { org, coeur, attaquant }` (Épargner d'une rivale), et les `refus` de commandes.js (raisons « cible
  invalide », « aucun jeton », « intention inconnue », « hors territoire », « pas à merci »).

## 3. Essais

- `npm test` (sous `nice -n 19`) : voir le § 8 (nombres et noms exacts des échecs).
- `npm run verifier` : « vérification : 146 fichiers, syntaxe correcte » (sur 3a94d05).
- Vus échouer avant le code (chaque essai committé seul, puis le code) :
  - azur.test.mjs : « does not provide an export named 'arcsAzur' » (64cc145) ; mutation vérifiée (naissanceAzur forcée à
    vrai : « tic 129 : cellule (52, 39) née avec 2 arcs »).
  - estimateurs.test.mjs : « does not provide an export named 'GENRE_CRAN' » (d6ce68e).
  - rivale.test.mjs (tâche 3) : « does not provide an export named 'candidatsRivale' » (976cd94) ; l'essai de mutation des
    cellules cachées (J2-12 e) mord : bloquer d_r par les cellules étrangères cachées le fait échouer.
  - tâche 4 : « does not provide an export named 'sortDuCoeur' » (5977cb2). Pour voir cet essai échouer, le code du sort,
    écrit d'abord avec la tâche 3, en a été retiré par un amendement du commit de la tâche 3 (non poussé) avant l'essai.
  - tâche 5 : « does not provide an export named 'genresChauffes' » (09f2097).
  - tâche 6 : « les deux feuilles sont écrites » (l'organisme 1 ne décidait pas ; 79d96e1).
- Essais corrigés après leur commit d'échec (sans rien affaiblir) : dans l'essai de la Morsure revalidée, la décision du
  tic d'effet peut reposer une seconde Morsure (effet à 124) : l'essai vérifie que celle d'effet à 64 est partie ; dans les
  états fabriqués du sort, les cellules du joueur sont posées en colonnes de 10 pour être toutes révélées à Azur (la
  formule lit les cellules vues) ; l'essai de mutation a reçu un mur caché et trois gisements cachés pour mordre.

## 4. Critères

| Critère | Valeur | Charge | Commande |
|---|---|---|---|
| J2-12 a (scène reference, souche 2, graines 1 à 20, 6 000 tics) | 0 naissance à deux arcs, 0 tic avec une Boucle visible, sur 20 graines (cellules finales de 32 à 372) : **tenu** | sous charge, nice 19 | `nice -n 19 node tools/azur.mjs --graines 1-10` ; `… --graines 11-20` |
| J2-12 a (graine 1, 600 tics, essai) et b, c | essais azur.test.mjs verts : un arc / deux arcs, deux corps refusés, pouls 60 tics, décision au tic ≡ 2o | — | `node --test tests/azur.test.mjs tests/rivale.test.mjs` |
| J2-12 d | U à la main sur trois états dessinés (et un quatrième) ; agit si et seulement si max U > 0 ; départage (U, type, indice) : **tenu** | — | rivale.test.mjs |
| J2-12 e | mutation d'une cellule cachée (mur caché de cellules du joueur, cellule cachée modifiée) : 20 décisions identiques ; la mutation du code qui lit les cellules cachées fait échouer l'essai : **tenu** | — | rivale.test.mjs |
| J2-12 f | Morsure, Poussée, sort : épingle (telegraphe) 60 tics avant l'effet, revalidée, refus publié ; coupe étrangère télégraphiée par le même chemin (chauffe, perf) mais sans essai propre sur un Pont reconnu : **tenu pour Morsure, Poussée, sort ; coupe partielle** | — | rivale.test.mjs |
| J2-11 (restriction) | à H = 0 les 8 cibles les plus proches du cœur ; à H = −5 les 4 plus proches (départage par indice) ; le choix est l'une d'elles : **tenu** | — | rivale.test.mjs |
| J2-10 e | dévore (g = 40, 0, 20), épargne (3, 0, 40), merci levée avant tEffet (refus code 14) ; sortAnnonce et télégraphe de genre 7 à tEffet = tic + 60 : **tenu** | — | rivale.test.mjs |
| J2-12 g / J2-43 c (une décision d'Azur de 5 000 cellules contre un joueur de 1 876 cellules, K = 2, 37 Ponts du joueur dont 20 vus, structures à jour, 37 candidats) | moyenne 1,04 à 1,19 ms, p99 1,19 à 1,85 ms selon la charge (passage sur ff985ee : moyenne 1,0417, médiane 1,006, p99 1,3935, pire 5,42 ms ; dernier passage, sur 3a94d05, `nice -n 19 node tools/perf.mjs --rivale` : moyenne 1,0235, médiane 0,9908, p99 1,5083, pire 9,07 ms ; 750 décisions chacun) : **manqué** (seuil 1 ms) | sous charge : charge 0,29 à 1,15 sur 4 cœurs, trois autres processus node à ~100 % ; fenêtre P12 absente des dates du conteneur | `nice -n 19 node tools/perf.mjs --rivale --decisions 300 --executions 3` |
| Chauffe (tâche 5) | les 7 genres 4, 5, 3, 6, 8, 2, 7 joués ; 93,7 ms une fois par processus ; partie intacte (empreinte égale) : **tenu** | sous charge | rivale.test.mjs ; script de chronométrage au bloc-notes |
| Symétrie à b = 0 (tâche 6) | un tic depuis l'état miroir : écart discret 0, écart flottant ≤ 1e-9 ; décisions de 1 et 2 images l'une de l'autre (taches ôtées) : **tenu** | — | rivale.test.mjs |
| Diagnostic à b = 0,15 (600 tics, sans seuil) | premier écart discret au tic 48, premier écart flottant au tic 1 ; au tic 600 : 144 cellules hors miroir, écart max 0,94, cellules 77 contre 76 | sous charge | `nice -n 19 node tools/symetrie.mjs --b 0.15 --T 600` |

Décomposition du coût de J2-12 g (profil, `node --cpu-prof tools/perf.mjs --rivale`) : d_r (recherche du § 0 depuis les
5 000 cellules sur toute la maille, 60 cellules de portée) ≈ 0,6 ms avant l'optimisation par le bord, candidats ≈ 0,4 ms,
exécution de l'Appel choisi (portée et attrait du J1) ≈ 0,1 à 0,3 ms. L'optimisation retenue (sources = cellules du bord
de la rivale, intérieur bloqué ; blocage par les listes des autres organismes au lieu d'un balayage de la maille) a fait
passer la moyenne de 1,58 à 1,04 ms. Repli proposé au § 9.

## 5. Replis

- Aucun repli du cahier n'a été pris. Le seuil de J2-12 g n'a pas été changé.

## 6. Noms changés ou ajoutés

- Pas de nom du cahier changé. Ajouts : `GENRE_CRAN = 9` (genre de la feuille pour un cran, hors des codes du champ 24),
  champs d'état `rivale`, `prise`, `x1`, `y1`, `acte` (§ 2), événement `merciLeve` publié par une rivale qui épargne.

## 7. Tâche 0 : le biais de position (décision 38)

**Scène.** La scène d'équité du J1 où l'ouest gagnait 0,69 (maille de 121 de large, miroir x = 60) n'est ni dans le dépôt ni
sur le montage : je ne l'ai pas reproduite telle quelle. Le diagnostic est fait sur un clone de duelMiroir (120 × 120, miroir
x ↔ 119 − x) joué par une politique scriptée miroir (tools/biais-position.mjs), 200 parties de 6 000 tics, victoire à la
biomasse.

**Mesures** (pOuest, intervalle de Wilson à 95 %, graines 1 à 100 puis 101 à 200 ; sous charge, nice 19) :

| Variante | 1–100 | 101–200 | 200 parties |
|---|---|---|---|
| b = 0,15, base | 0,48 [0,385 ; 0,577] | 0,61 [0,512 ; 0,700] | 0,545 |
| b = 0,15, rôles échangés (organisme 1 à l'est) | 0,49 (org. 1 : 0,51) | 0,59 (org. 1 : 0,41) | 0,54 ; org. 1 0,46 |
| b = 0,15, Appel au centre de la fiche du bloc central (58, 58) | 0,51 | 0,62 | 0,565 |
| b = 0,15, phases 1 et 11 | 0,49 | 0,56 | 0,525 |
| b = 0, base | 0,53 [0,433 ; 0,625] | 0,61 [0,512 ; 0,700] | 0,57 |
| b = 0, rôles échangés | 0,58 (org. 1 : 0,42) | 0,60 (org. 1 : 0,40) | 0,59 |
| b = 0, pavage des blocs symétrique (copie corrigée, hors dépôt) | 0,50 [0,404 ; 0,596] | 0,52 [0,423 ; 0,615] | 0,51 |
| b = 0,15, pavage symétrique (copie corrigée, hors dépôt) | 0,41 [0,319 ; 0,508] | 0,51 [0,413 ; 0,606] | 0,46 |

Commandes : `nice -n 19 node tools/biais-position.mjs --graines 1-100 [--echange] [--b 0] [--cible-fiche] [--phases 1,11]`
(et `--graines 101-200`) ; les deux dernières lignes sur une copie jetable de src au bloc-notes, pavage corrigé.

L'échange des rôles ne change pas la part de l'ouest (0,545 contre 0,54 ; 0,57 contre 0,59 à b = 0) : le biais n'est pas
l'identité (ni l'ordre des organismes, ni le départage par indice des organismes), il est spatial. Il reste à b = 0 (≈ 0,58) :
ce n'est pas le bruit des longueurs.

**Bissection** (b = 0, bruit des pointes rendu miroir pour l'organisme 2 et solveur à 1e-12, sur la copie jetable) : l'état
reste miroir jusqu'au tic 440 ; le premier écart discret naît à l'étape du transport : l'exploratrice élue (`elu`) en
(29, 65) n'a pas d'image en (90, 65).

**Cause** : `blocDe(monde, i, taille)` (src/logique/pointes.js, lignes 40 à 43) pave l'inhibition latérale par blocs (16
cellules à la curiosité 1, 12 à la curiosité 2) depuis x = 0, y = 0 : `nbx = ceil(L/taille) ; bloc = floor(y/t)·nbx +
floor(x/t)`. transport.js (lignes ≈ 305 à 316) élit une exploratrice par bloc (meilleure note stricte, égalité au premier
de la liste). Avec L = 120 et t = 16, le pavage n'est pas symétrique (bords de blocs en x = 32, 48, 64, 80, 96, 112 ; leurs
images sont 87, 71, 55, 39, 23, 7) : la goutte ouest (x = 28) est à 4 cellules d'un bord de bloc vers le centre, la goutte
est (x = 91) à 11. L'ouest reçoit plus tôt de nouveaux blocs d'exploratrices vers le centre.

**Reproduction** : `node tools/biais-position.mjs --graines 1-100 --b 0` puis `--echange` (part de l'ouest ≈ 0,53–0,58,
indépendante des rôles) ; avec le pavage symétrique ci-dessous, 0,50 et 0,52.

**Correction proposée (non appliquée ; fichier du lot 0a)** : un pavage symétrique dans les deux axes (y aussi, pour la
batterie 2 de J2-03 tournée de 90°) : demi-pavage depuis chaque bord, exact pour L pair ou impair :
`nb = 2·ceil((L >> 1)/t) + 1 ; bx = 2x < L − 1 ? floor(x/t) : 2x > L − 1 ? nb − 1 − floor((L − 1 − x)/t) : nb >> 1 ;
bloc = by·nb + bx` (by de même en y). Mesuré sur la copie : 0,51 à b = 0 (|p − 0,5| = 0,01 ≤ 0,08) et 0,46 à b = 0,15
(|p − 0,5| = 0,04 ≤ 0,08). Conséquence : les parties du J1 changent (empreintes, journal j1-01-g1, critères du J1 à
remesurer) : décision du directeur.

Autres sources d'asymétrie relevées (signalées, non corrigées) : le centre de la fiche du gisement central de duelMiroir
est (58, 58), pas (59,5 ; 59,5) (scenes.js, 0a) : tout automate qui appelle la fiche favorise l'ouest ; l'ordre des sommes
flottantes laisse un écart de 1,5e-14 dès le tic 0 ; la tolérance de 1e-3 du solveur amplifie l'écart.

## 8. npm test

`nice -n 19 npm test` sur 3a94d05 (dernier commit de code) : 763 essais, 759 réussis, 4 échecs, 0 sauté, 0 annulé. Les
4 échecs sont ceux de la dette : « émergence : la coupe d'une vraie boucle est contournée, celle d'un pont ne l'est pas,
sur le même instantané (5 graines) », « émergence : famine, … (graines 1 à 5) », « émergence : famine, … (graines 1 à
20) », « trésor : à deux nutriments, … base de non-régression prise à 05807ab (graines 1 à 3) ». Base 1b9b754 : 730 essais,
726 réussis ; le lot ajoute 33 essais (azur 7, estimateurs 10, rivale 16). Sur ff985ee (avant la correction), l'essai
d'allocation de l'écran échouait en plus (§ 9). `npm run verifier` : « vérification : 146 fichiers, syntaxe correcte ».

## 9. Écarts, Divergences, au directeur

Écarts :
- **J2-12 g manqué** sous charge (moyenne 1,04 ms, p99 1,19 à 1,85 ms ; seuil 1 ms). Proposition : calculer d_r une fois par
  pouls (6 décisions) et, entre deux, ne recalculer que si r a perdu ou gagné plus de 5 % de ses cellules ; ou borner la
  recherche aux cibles (arrêt quand toutes les cibles candidates sont fixées) ; mesure à refaire au banc dans la fenêtre P12.
- Le palier 2 de 0a n'existe pas : les essais de Morsure et de coupe qui demandent le contact et les coupes réelles n'ont
  pas tourné ; la coupe étrangère n'a pas d'essai propre sur un Pont reconnu (J2-12 f partiel).
- La chauffe ne joue que si les structures sont installées (sinon elle forcerait la chauffe des structures, 0,8 s, dans
  chaque processus d'essai sans structures).
- La décision exécute ses commandes par les exécuteurs de commandes.js au tic de décision (étape 13), hors du journal :
  le rejeu les redécide.
- **Allocation de l'écran cassée par la chauffe, puis réparée** (3a94d05). Après 776bfdb, l'essai « écran : un redessin
  alloue au plus 96 octets sans panneau et au plus 256 avec un panneau ouvert… » échouait (10 sous-essais ; sans panneau,
  fenêtre 400 : 243 octets par redessin contre 49,7 à la base 1b9b754 ; `node tools/balayage-allocations.mjs --fenetres
  400-1000 --pas 600`). Les trames de la partie étaient identiques au bit près avec et sans chauffe (empreinte SHA-1 des
  100 trames de 400 à 499) ; la bissection des blocs de la chauffe a désigné le littéral `{ x: 50, y, rayon: 1, quantite:
  300 }` du bloc du flair : un objet bâti x puis y partage sa forme cachée (moteur V8) avec les objets que `scene` de
  lentilles.js remplit de nombres à virgule, et chaque redessin y mettait ensuite x et y en boîte (profil d'allocation :
  197 octets par redessin dans `scene`). Correction : les clés de ce littéral dans un autre ordre (51 octets par redessin
  ensuite, 0 échec sur les 14 mesures). Limite : l'allocation de l'écran dépend de formes cachées partagées avec
  src/logique ; tout objet x puis y créé par la logique avant le premier redessin peut la casser de nouveau.
  Proposition : que les réserves de lentilles.js créent leurs objets avec tous leurs champs à leur première valeur
  (`{ x: 0.5, y: 0.5, r: 0.5, … }`, comme la flèche de `travail`), ce qui fixe leur forme quel que soit l'ordre des modules.
- Une allocation par décision reste : `lireStructures` refait les vues `subarray` des empreintes quand elles bougent ; les
  commandes jouées (objets) sont des événements.

Au directeur (chaque point avec ma proposition) :
1. Biais de position : appliquer le pavage symétrique de blocDe (§ 7) et remesurer les critères du J1 touchés. Proposition :
   l'appliquer au lot 0a avec J2-03.
2. Décision au tic ≡ 2o : l'organisme 1 décide 2 tics avant l'organisme 2 (tic ≡ 2 contre ≡ 4) ; dans duelMiroir à deux
   rivales, l'état n'est plus miroir dès le tic 5 à b = 0 (`node tools/symetrie.mjs --b 0 --sans-bruit --tolerance 1e-12`
   : premier écart discret au tic 5). Proposition : toutes les rivales décident au même tic (≡ 2), chacune sur l'état figé,
   leurs commandes jouées ensuite dans l'ordre des numéros.
3. Taches floues de duelMiroir non symétriques (décalage tiré du numéro du gisement, sol.js) et visées par le flair.
   Proposition : dans duelMiroir, sansTache = 1 pour tous les gisements, ou des décalages miroir.
4. Souche par défaut 1 pour tout organisme (corps.js) : la valeur `org.joueur ? 1 : 2` rendait Azur tout second organisme
   (trois essais du J1 cassaient, et J2-03). Proposition : garder 1, la souche 2 posée par la scène ou le lieu (le chargeur de
   Premier contact, lot L, doit poser souche 2 et rivale).
5. trame.js n'écrit au champ 24 que les épingles d'Appel (org.etat.intentions), pas les télégraphes (etatJ2.telegraphes).
   Proposition : le lot qui tient trame.js y ajoute les télégraphes (genre, x, y, cible, tEffet).
6. Poids de la souche sauvage (rivale sauvage de la tâche 6) : la révision 3 n'en donne pas. Proposition : 1 partout (choisi).
7. `prise` (matière prise par le joueur à la rivale) : déclarée par R, à incrémenter par le contact et les coupes du lot 0a.
8. Le genre de la feuille pour un cran : 9 (GENRE_CRAN), hors du champ 24. Proposition : l'ajouter aux codes de la feuille.
9. Choix de la règle d'Azur : l'anneau plein compte pour un arc ; les voisines comptent quel que soit le pas (diagonale
   fermée par un mur comprise) ; une cellule de corps 0 (avant le premier composerCorps) ne compte pas comme un corps.
10. Choix des estimateurs et de la décision (en tête de estimateurs.js et rivale.js) : disque euclidien pour l'étendue et le
    couloir ; cibles d'étendue sur le bord libre ; coupe à travers la cellule de Pont la plus proche de r ; R_iso des Ponts
    qui isolent ; E_veines = e/10 par cellule. Proposition : les garder jusqu'aux batteries de L.
11. La fenêtre P12 n'a pas de date au conteneur : les mesures de temps sont « sous charge ».
