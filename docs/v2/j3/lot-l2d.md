# Lot L2D du J3 : la refonte du Dédale (décisions 112 et 113 du § 0.21, rang 15 bis)

Refonte du Dédale avant la tâche 3 de L2 (cahier du J3, § 0.21, décision 112) : mesurer d'abord dans une copie jetable,
puis adopter au dépôt la variante la plus proche de la conception qui tient le seuil 112 (e). Base : `j3` = 0731880
(contre-épreuve de L2R). **Une variante tient le seuil 112 (e) et est adoptée** : la géométrie, les règles du lieu (prix
du pas 2 S, plafond 120 S, fin 7 200) et L0 (151 pas) ne changent pas ; b1 et b2 sont replacés au bord du chemin, G3
entre dans le disque au pas 128, et trois relais de 598 S sont posés aux pas 41, 76 et 109 (levier 5). Le Scripté par
défaut de l'outil joue `garde` (L2R) et `dehors` (neuve, Choix au directeur). Sur les graines 1 à 10, le Scripté complet
gagne 10 fois sur 10, avec une sortie médiane au tic 6 190, soit 0,86 de la fin. r moyen vaut 0,679 S/s. Il n'y a aucune
sortie sans `deplacerCoeur`, et b2 est tenu dans 8 parties sur 10. `--verdict` : J3-68 tient (code 0). Les mineurs m1 à
m3 de contre-l2r (113) sont faits. Les tâches 3 et 4 de L2 ne sont pas faites (consigne).

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 0731880)

| Commit | Rôle | Contenu |
|---|---|---|
| 5b6e6d2 | essais seuls, vus en échec | `tests/lieux-acte2.test.mjs` : J3-60 (5) et (6) refondus (formes d'avant citées) ; `tests/politique-dedale.test.mjs` : (14) dehors ; `tests/verif-dedale.test.mjs` : (1), (1) borne, (1) bis, (3), (5) refondus (formes d'avant citées), (4) ter (seuilL2d), (6) (`--longueurs` et `seuil112`), (8) (culs-de-sac, `brut`) ; `tests/outils-diagnostic.test.mjs` : fumée L2R de la sonde refondue pour m3, mutations-l2r (m1, `rendus`), fumée L2D de la sonde, fumée de mutations-l2d |
| fbc0d2d | code et données | `src/logique/lieux/dedale.json` (b1, b2, G3, relais 7 à 9), `src/interface/automates/politique-dedale.js` (option `dehors`), `tools/verif-dedale.mjs` (variantes, bornes, relais au lieu, culs-de-sac, `seuilL2d`, `brut`), `tools/sondes/dedale-l2.mjs` (lieu d'avant, variantes écrites, morceau dehors, m3), `tools/sondes/mutations-l2r.mjs` (m1), `tools/sondes/mutations-l2d.mjs` (14 mutations), `docs/v2/j3/recalages.md` (Leviers 1 et 5) |
| e080deb | essai seul, vu en échec | fumée L2D de la sonde : les pas du cœur de départ par cause (`sauts`) ; TypeError (`sauts` absent) |
| 0dd4144 | code | `tools/sondes/dedale-l2.mjs` : `sauts {commande, faim, morceau, refuge}` (événements `coeurDeplace` de l'organisme 1, cœur 0) |
| (ce commit) | relevés, rapport, registres | `docs/v2/j3/verif-dedale-l2d.jsonl`, `docs/v2/j3/arene-dedale-73c-l2d.jsonl`, `docs/v2/j3/sonde-dedale-l2d.jsonl`, ce rapport, `recalages.md` (9 lignes « Recalages »), `criteres.json` et `criteres.md` (J3-68), `taches.md` (ligne L2D), `batteries/budget.md` |

### 1.2 Les données adoptées (112 a et b ; `dedale.json`)

Même géométrie (anneaux, brèches, blocs), même départ, mêmes règles ; L0 = 151, sortie en (103, 72). Longueurs mesurées
par la sonde (BFS du jeu, `varianteL2d`), écart au plus court chemin entre parenthèses :

| Repère | Avant | Après | Pas depuis le départ | Écart au chemin | Quantité |
|---|---|---|---|---|---|
| b1 (gisement 1) | (70, 44), 30 pas | (84, 58) | 22 | 14 | 299 S (inchangée) |
| b2 (gisement 2) | (40, 84), 81 pas | (31, 66) | 64 | 9 | 299 S (inchangée) |
| G3 (gisement 3) | (110, 72), 158 pas, hors du disque | (90, 49), dans le disque | 128 | 0 | 1 404 S, richesse 2 (inchangée) |
| relais 7 | absent | (54, 77) | 41 | 0 | 598 S (parCellule 46) |
| relais 8 | absent | (36, 45) | 76 | 2 | 598 S |
| relais 9 | absent | (71, 32) | 109 | 0 | 598 S |

G4, G5 et G6 sont inchangés (221, 202, 263 pas). Les relais ont rayon 2, richesse10 15 et odorat 6, comme b1. Le JSON
est identique à la variante écrite de la sonde `base:r40-75-110@598:g3@130:b1@84,58:b2@31,66` (fumée L2D de la sonde,
`assert.deepEqual`). Clés changées (registre « Recalages », 9 lignes) : `gisements[1].x/y`, `gisements[2].x/y`,
`gisements[3].x/y`, `gisements[7]`, `gisements[8]`, `gisements[9]`.

### 1.3 L'option `dehors` du Scripté (Choix ; `politique-dedale.js`)

Fausse par défaut dans la politique. Au tic 0, si elle est vraie, `pointDehors` cherche un point au-delà de la sortie du
chemin : sur la droite qui part du centre de la zone et passe par la dernière cellule du chemin, de k = `DELA_SORTIE` (8)
à 1 cellule au-delà, la première cellule libre de longueur de sortie 0, donc la plus loin (`memoire.pointDehors`). À l'étape 2, ce point
reçoit un Appel d'étendue quand un jeton est libre (`voulus.length < APPELS_CHEMIN`), tant que le corps en est à
`DISTANCE_MIN_APPEL` cellules ou plus et à moins de `PORTEE_APPEL`. Raison : la cellule la plus avancée du chemin est la
dernière cellule dans le disque, et le cœur qui la suit peut s'y arrêter. Mesure (sonde, données adoptées, `garde`) :
sans `dehors`, 6 victoires sur 10 ; dans les 4 parties perdues (graines 3, 5, 7, 8), le corps est à la sortie (avance
151), mais le cœur reste à 39,8 à 40 cellules du centre au plus (`rayonCoeurMax`, sous 42). Avec `dehors`, 10 sur 10
(§ 3). Essai : politique-dedale (14), un couloir fabriqué, chemin fini en (37, 13), point dehors (45, 13).

### 1.4 L'outil (`tools/verif-dedale.mjs`)

- `VARIANTES` : `complet` = `{ garde: true, dehors: true }` ; `sansDeplacer` et `autoCoupe` ajoutent les mêmes deux
  options (112 d : le plus simple qui tient, pris par défaut ; forme d'avant citée au code : `{}`,
  `{ sansDeplacer: true }`, `{ autoCoupe: true }`).
- Borne de J3-60 (5) rouverte (112 a, « L0 adopté, ± 3 ») : `L0_MIN`, `L0_MAX` = 148, 154 ; levier 1 à y 68 puis 66
  (`BRECHES_LEVIER_1`, 150 et 148 pas, `--longueurs`).
- Relais au lieu : `DONNEES_BASE.relais` = 598 ; `donneesEssai` règle le `parCellule` d'un relais présent (ou l'ajoute) ;
  le levier 5 propose 897 ; 0 est refusé.
- Lignes : `culsDeSac {b1, b2, b1Fin, b2Fin}` (premier tic où le gisement est tenu, lu tous les 60 tics par
  `gisementTenu(monde, org, numero + 1)`, et tenu au dernier tic) et `fin`.
- `seuilL2d(lignes)` (112 e), publié par `--verdict` sous `seuil112` : victoires, fenêtre (0,75 à 0,96 de la fin),
  r moyen ≥ 0,4, 0 sortie sous `sansDeplacer`, `autoCoupe` et le novice privé (lignes de l'arène 73c), culs-de-sac ≥ 5 ;
  `tient` vaut null tant qu'une condition manque de lignes (`absents`).
- Option `brut` de `jouerDedale` : le lieu passé est joué tel quel, sans `donneesEssai` (RangeError sans lieu).

### 1.5 La sonde (`tools/sondes/dedale-l2.mjs`)

- `lieuAvant()` : `dedale.json` avec b1, b2 et G3 à leurs places d'avant et sans les gisements de numéro > 6 ; les noms
  de L2R (`relais`, `g3DedansRelais`, `relaisDoublesG3`…) rejouent ainsi les parties de L2R. Contrôle :
  `relaisDoublesG3`, `sansGrandir,traine,garde`, graine 2 donne la même partie que sonde-dedale-l2r.jsonl (perdue,
  avance 150, 109 pas, r 0,3868, tic 7 199).
- `varianteL2d(spec)` : `GEOM` (`base`, `ne`, `nne`, `est`) puis des morceaux `r<pas>-<pas>…@<S>` (relais posés au pas
  donné, disque de rayon 3 libre le plus proche du chemin, `placeAuPas`), `g3@<pas>`, `b1@x,y`, `b2@x,y`, `odorat<n>`,
  `fin<n>`, `plafond<n>`. `--donnees` prend une liste séparée par « ; » quand une variante écrite y est.
- `MORCEAUX_L2D` = les morceaux de L2R et `dehors` ; parties jouées `brut`.
- Lignes : `tenusFin`, `empreinte`, `prixJeu` (le `PRIX_PAS_COEUR` importé), `fin`, `sauts` ; résumé : `culsDeSac`,
  `fracMediane`.

### 1.6 Les mineurs de contre-l2r (113 : m1 à m3)

- **m1** : `mutations-l2r.mjs` rend `src/logique/coeur.js` (`GARDES`) après chaque mutation, et chaque ligne porte
  `rendus`. Rejoué sur une copie : F7, F8, D5, V1, V2, V3, 6 sur 6 prises, copie propre après (`git status`).
- **m2** (essai de valeur pour b1 et b2 tenus, mutation B1c) : verif-dedale (8) place b2 en (62, 67), à 5 cellules
  du départ, et joue le lieu `brut` (variante inerte, 130 tics). b2 est tenu au tic 60, b1 jamais (`{b1: null, b2: 60}`). La fumée L2D de la
  sonde fait la même vérification sur `adopte;base:r40-75-110@598:g3@130:b1@84,58:b2@31,66;base:b2@62,67` (errata du lot
  L2, tâche 4, décision 115 g ; m-c de contre-l2d.md ; forme d'avant : « sur `adopte;D1;base:b2@62,67` »). Mutations Y2
  (verif, g au lieu de g + 1) et Z1 (sonde, idem) : prises.
- **m3** : la sonde rend à la copie le prix qu'elle avait (`finally`, `prixAvant`). Fumée : au prix 1,5, `prixJeu`
  vaut 1,5, la copie revient à 2, et une copie réutilisée donne `prixAvant` 2. Mutation Z2 : prise.
- V2 de mutations-l2r suit les relais neufs : motif `Object.freeze([9, 71, 32])` → `[9, 71, 34]` (forme d'avant citée).

### 1.7 Essais vus en échec

- À 5b6e6d2 (code de 0731880) : lieux-acte2 2 échecs (J3-60 (5) et (6)) ; politique-dedale (14) ; verif-dedale 8
  ((1), (1) borne, (1) bis, (3), (4) ter, (5), (6), (8)) ; outils-diagnostic 4 (fumée L2R refondue, mutations-l2r,
  fumée L2D, fumée mutations-l2d).
- À e080deb : fumée L2D, TypeError (`sauts` absent).
- À fbc0d2d puis 0dd4144 : politique-dedale 19 sur 19 ; verif-dedale et lieux-acte2 29 sur 29 ; fumées de la sonde (L2,
  L2R, L2D) et des mutations passent.

## 2. Le seuil 112 (e) est tenu

`node tools/verif-dedale.mjs --verdict docs/v2/j3/verif-dedale-l2d.jsonl docs/v2/j3/arene-dedale-73c-l2d.jsonl`
(code 0) :

| Condition (112 e) | Mesure | Tient |
|---|---|---|
| Scripté complet : 10 victoires sur 10 | 10 (tics 5 770, 6 130, 6 150, 5 760, 6 440, 6 230, 6 240, 5 900, 7 100, 6 230) | oui |
| tic de sortie médian entre 0,75 et 0,96 de la fin | 6 190 / 7 200 = 0,860 | oui |
| r moyen ≥ 0,4 S/s | 0,679 (0,674 sur les 7 parties exactes) | oui |
| 0 sortie sous `sansDeplacer` | 0 sur 10 (toutes `finDatee`, corps à 151 pas) | oui |
| 0 sortie sous `autoCoupe` | 0 sur 10 (toutes `plusDeCoeur`, tics 4 125 à 5 548) | oui |
| 0 sortie du novice privé de `deplacerCoeur` | 0 sur 10 (privé) ; le bras muni : 0 sur 10 | oui |
| un cul-de-sac atteint, puis rendu ou tenu, dans ≥ 5 parties | 8 (b2 dans 8 parties, tenu au tic 4 680 à 6 180 ; tenu à la fin dans 4) ; b1 jamais | oui |

J3-68 : `tient.j368` = true. Victoires 10, tic médian 6 190, tic le plus tard 7 100, une sortie après 11:00 (graine 9).
r moyen 0,679, G3 tenu dans 10 parties (tics 3 850 à 4 470), `tic100` médian 3 165, premier `deplacerCoeur` au tic 1 800.
Le cœur fait 145 à 149 pas.

## 3. Les variantes mesurées et la préférence (112 d)

Sonde, graines 1 à 10 sauf mention, Scripté complet, prix 2, plafond 120, fin 7 200. « f » : tic de sortie médian / fin.
Les sauts sont des sommes sur les 10 parties : `commande`, `faim`, `morceau`, `refuge`.

| Données | Scripté | Victoires | Médiane (f) | r moyen | Culs-de-sac | Pas (méd.) | Trésor max | Sauts c/f/m/r | Seuil |
|---|---|---|---|---|---|---|---|---|---|
| adoptée | aucun | 8 | 5 475 (0,760) | 0,229 | 8 | 31,5 | 28,4 | 445/92/10/7 | non (victoires, r) |
| adoptée | garde | 6 | 6 005 (0,834) | 0,740 | 8 | 149,5 | 120 | 1542/117/2/6 | non (victoires) |
| adoptée | dehors | 10 | 5 785 (0,804) | 0,210 | 8 | 30 | 8,5 | 431/80/10/7 | non (r) |
| **adoptée** | **garde, dehors** | **10** | **6 190 (0,860)** | **0,680** | **8** | **148** | **8,3** | **1476/84/0/6** | **oui** |
| adoptée, graines 11 à 20 | garde, dehors | 10 | 6 015 (0,835) | 0,688 | 7 | 148 | 10,7 | 1446/81/1/1 | (hors 112 e) |
| relais 299 S | garde, dehors | 10 | 5 250 (0,729) | 0,286 | 0 | 44 | 8,2 | 496/82/10/7 | non (fenêtre, r, culs-de-sac) |
| relais aux pas 40 et 75 (598 S) | garde, dehors | 1 | 6 980 (0,969) | 0,501 | 3 | 102,5 | 9,4 | 1020/154/3/6 | non |
| relais aux pas 75 et 110 | garde, dehors | 0 | — | 0,045 | 0 | 6,5 | 2,2 | 68/80/7/35 | non (avance 63) |
| relais aux pas 40 et 110 | garde, dehors | 0 | — | 0,190 | 0 | 41,5 | 8,2 | 429/270/12/9 | non |
| G3 dehors (110, 72), b1 (82, 57), b2 (27, 68), odorat 10 | garde | 9 | 6 560 (0,911) | 0,605 | 1 | 148 | 19,1 | 1371/94/2/7 | non |
| idem | garde, sansDeplacer | 3 sorties | — | 0 | 1 | 0 | 120 | 0/559/10/6 | non (sorties sans `deplacerCoeur`) |
| `est` : anneaux 35, 70, 105 ; G3 au pas 120 ; odorat 10 (L0 142) | garde, dehors | 10 | 5 295 (0,735) | 0,763 | 9 | 139,5 | 31,8 | 1395/89/0/0 | non (fenêtre) |
| sans relais (`base:g3@130`) | aucun | 0 | — | 0,004 | 0 | 0,5 | 2,2 | 5/21/9/55 | non (avance 64,5) |

Lecture (112 d) :
- **Aucune règle de lieu n'est changée** (112 c non ouvert). Le prix, le plafond et la fin restent ceux de la conception.
- **Le moins de sucre** : à 299 S par relais, le cœur gagne encore, mais trop tôt (0,73). r reste à 0,29 et aucun
  cul-de-sac n'est tenu. Deux relais de 598 S sur trois ne suffisent dans aucune des trois paires mesurées. 3 × 598 S est
  le moins de sucre mesuré qui tient.
- **G3 dedans** : G3 laissé hors du disque, le Scripté complet tient presque (9 sur 10). Mais sous `sansDeplacer`, le
  cœur sort 3 fois sur 10 par la faim (559 pas de faim, 10 sauts de morceau) : la notion n'y est plus nécessaire.
- **Le Scripté le plus simple qui tient** est `garde` et `dehors` ensemble. Sans `garde`, le cœur avance surtout par les
  sauts de morceau et de faim, et r est sous 0,4. Sans `dehors`, le cœur reste dans le disque dans 4 parties (§ 1.3).
- La géométrie `est` (L0 142) sort trop tôt (0,735).

## 4. Mutations (copies jetables, une à la fois)

`nice -n 19 node tools/sondes/mutations-l2d.mjs /home/user/l2d-mut1 --json` (copie `git worktree` de 0dd4144 ; l'outil
refuse le dépôt lui-même) : **14 sur 14 prises**.

| Mutation | Ce qu'elle casse | Essai qui échoue |
|---|---|---|
| X1 | dehors : le point le plus proche de la sortie au lieu du plus loin | politique-dedale (14) |
| X2 | dehors : Appelé à moins de 4 cellules du corps | politique-dedale (14) |
| X3 | dehors : un troisième Appel de chemin (sans la borne `APPELS_CHEMIN`) | politique-dedale (14) |
| X4 | dehors : le point posé sans l'option | politique-dedale (14) |
| Y1 | seuil : la fenêtre du tic médian lue de 0,75 à 1 | verif-dedale (4) ter |
| Y2 | culs-de-sac lus sur le gisement g (et non g + 1) | verif-dedale (8) |
| Y3 | `complet` sans `dehors` | verif-dedale (3) |
| Y4 | levier 1 arrêté à y 68 (la borne d'avant) | verif-dedale (1), (5), (6) |
| Y5 | culs-de-sac ≥ 4 | verif-dedale (4) ter |
| Y6 | `brut` sans effet (les données d'essai appliquées) | verif-dedale (8) |
| Z1 | sonde : b1 et b2 lus sur g (B1c de contre-l2r) | fumée L2D de la sonde |
| Z2 | copie non rendue à son prix (m3) | fumée L2R de la sonde |
| Z3 | `lieuAvant` sans G3 remis | fumée L2D de la sonde |
| W1 | G3 déplacé d'une rangée (y 50) dans `dedale.json` | lieux-acte2 J3-60 (5) |

`nice -n 19 node tools/sondes/mutations-l2r.mjs /home/user/l2d-mut2 --json --seules=F7,F8,D5,V1,V2,V3` : 6 sur 6 prises,
`coeur.js` rendu (`rendus`), copie propre après. `--verifier` des deux outils : chaque motif trouvé une fois.

## 5. Écarts

- **E1 — Choix : l'option `dehors`** (§ 1.3). 112 ne la nomme pas ; 112 (d) permet au Scripté de garder ses morceaux de
  L2R, et `dehors` est un morceau neuf. Sans elle, aucune variante mesurée avec `garde` ne fait 10 sur 10.
- **E2 — Choix : le défaut du Scripté est mis dans `VARIANTES` de l'outil**, pas dans les défauts de
  `creerMemoireDedale` (où `garde` et `dehors` restent fausses). Ainsi, les essais de la politique et les noms de L2R
  rejouent le Scripté d'avant. Au directeur si « par défaut » veut dire la politique.
- **E3 — Choix : « cul-de-sac atteint, puis rendu ou tenu »** est lu comme « tenu au moins une fois » (gisement tenu par
  l'organisme, lu tous les 60 tics). Un gisement atteint mais jamais tenu ne compte pas.
- **E4 — Choix : `BRECHES_LEVIER_1` va jusqu'à y 66** (L0 148), pour que la borne rouverte (151 ± 3) garde deux pas au
  levier 1.
- **E5 — r majorant** dans 3 parties sur 10 (graines 2, 5 et 6 : `coeursMax` 2, `exact` faux). Sur les 7 exactes,
  r moyen = 0,674 ; le seuil tient de même.
- **E6 — un moment à trois processus lourds** : une fumée courte (environ 20 s) a tourné pendant les deux processus de
  mutation, au-delà des 2 permis. Aucune mesure de temps citée ne vient de ce moment.
- **E7 — `--prochain` propose encore le levier 1** (« sortie après 11:00 », `TIC_SORTIE_TARDIVE` = 6 600) pour une
  seule sortie au tic 7 100 (graine 9). Or la fenêtre 112 (e) va jusqu'à 0,96 × 7 200 = 6 912 pour la médiane : les deux
  règles ne disent pas la même chose (§ 8).

## 6. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, deux processus au plus sauf E6, sous charge)

| Quoi | Commande | Valeur (sous charge) |
|---|---|---|
| Relevé J3-68 et 112 (e) | `nice -n 19 node tools/verif-dedale.mjs --variante complet,sansDeplacer,autoCoupe --graines 1-10 --essai l2d --sortie docs/v2/j3/verif-dedale-l2d.jsonl` | 30 parties ; somme des `secondes` des lignes 113,6 s ; environ 118 s réelles avec l'arène en parallèle |
| Novice privé (73c) | `nice -n 19 node tools/arene.mjs --lieu dedale --automate novice --fermer deplacerCoeur --critere 73c --graines 1-10 --sortie docs/v2/j3/arene-dedale-73c-l2d.jsonl` | privé 0 sur 10, muni 0 sur 10 |
| Verdict | `node tools/verif-dedale.mjs --verdict docs/v2/j3/verif-dedale-l2d.jsonl docs/v2/j3/arene-dedale-73c-l2d.jsonl` | passe, J3-68 tient, `seuil112.tient` true, code 0 |
| Prochain | `node tools/verif-dedale.mjs --prochain docs/v2/j3/verif-dedale-l2d.jsonl` | levier 1 (y 68), « sortie après 11:00 » |
| Longueurs | `node tools/verif-dedale.mjs --longueurs` | 70 → 151, 68 → 150, 66 → 148 |
| Sonde (a) | `nice -n 19 node tools/sondes/dedale-l2.mjs --donnees adopte --scripte 'aucun;garde;dehors;garde,dehors' --graines 1-10 --sortie …` | § 3, lignes « adoptée » |
| Sonde (b) | `… --donnees "base:r40-75-110@299:g3@130:b1@84,58:b2@31,66;base:r40-75@598:g3@130:b1@84,58:b2@31,66;base:r75-110@598:…;base:r40-110@598:…" --scripte garde,dehors --graines 1-10` | § 3, relais |
| Sonde (c) | `… --donnees 'base:r40-75-110@598:b1@82,57:b2@27,68:odorat10' --scripte garde --variante complet,sansDeplacer --graines 1-10` | § 3, G3 dehors |
| Sonde (d) | `… --donnees 'est:r35-70-105@598:g3@120:b1@84,58:b2@31,66:odorat10' --scripte garde,dehors --graines 1-10` | § 3, `est` |
| Sonde (e) | `… --donnees 'base:g3@130' --scripte aucun --graines 1-10` | § 3, sans relais |
| Sonde (f) | `… --donnees adopte --scripte garde,dehors --graines 11-20` | § 3, graines 11 à 20 |
| Relevé de la sonde | les six commandes, deux à la fois, dans `docs/v2/j3/sonde-dedale-l2d.jsonl` | 130 parties et 13 résumés ; environ 267 s réelles |
| Mutations L2D | `nice -n 19 node tools/sondes/mutations-l2d.mjs /home/user/l2d-mut1 --json` | 14 sur 14 prises |
| Mutations L2R (m1) | `nice -n 19 node tools/sondes/mutations-l2r.mjs /home/user/l2d-mut2 --json --seules=F7,F8,D5,V1,V2,V3` | 6 sur 6 prises |

Les mesures de la sonde ont été faites d'abord dans une copie jetable (`/home/user/l2d-essai`, `git worktree`), puis
rejouées au dépôt après l'adoption. Les chiffres du § 3 sont ceux du relevé commis.

## 7. Errata du § 3.5 (texte proposé, 112 f)

### 7.1 Carte, longueurs, repères, JSON

- Les lignes « départ → b1 (70, 44) : 30 pas » et « départ → b2 (40, 84) : 81 pas » deviennent : « départ → b1 (84, 58) :
  22 pas, cul-de-sac à 14 cellules du chemin ; départ → b2 (31, 66) : 64 pas, cul-de-sac à 9 cellules du chemin ».
- « départ → G3 (110, 72) : 158 pas » devient « départ → G3 (90, 49) : 128 pas, sur le chemin, dans le disque ».
- Ajouter : « relais 7 (54, 77) : 41 pas ; relais 8 (36, 45) : 76 pas ; relais 9 (71, 32) : 109 pas ; 598 S chacun ».
- Borne de J3-60 : « de 150 à 158 pas » devient « L0 adopté (151), ± 3 : 148 à 154 pas » (112 a).
- Tableau des repères : b1 (84, 58), 22 ; b2 (31, 66), 64 ; G3 (90, 49), 128, « caché ; odeur du chemin » ; trois
  lignes de relais, 598 S, cachés. JSON : `gisements[1..3]` aux places neuves, et trois gisements de plus :
  `{ "numero": 7, "x": 54, "y": 77, "rayon": 2, "parCellule": 46, "richesse10": 15, "odorat": 6 }`, et de même 8
  (36, 45) et 9 (71, 32).

### 7.2 Calcul de nécessité (refait sur les chiffres mesurés)

- **Faim** : inchangée, 18 + 151 × 6 = 924 s = 15:24. Mesuré : sous `sansDeplacer`, 0 sortie sur 10, même avec le corps à
  151 pas (relevé l2d).
- **Prix** : 2 S par pas, 302 S pour 151 pas. **« Parti trésor plein » est faux dans le jeu mesuré** : sous le Scripté
  adopté, le trésor aux fins de pouls ne dépasse jamais 8,3 S (sonde, 10 parties). Le cœur paie ses pas à mesure qu'il
  prélève : 148 pas (médiane), soit 296 S, en (6 190 − 1 809) / 10 ≈ 438 s (médiane des traversées 437,5 s), c'est-à-dire
  r ≈ 0,68 S/s. La sortie prend donc ≈ 2 × L0 / r ≈ 444 s. Parti à 3:00, le cœur sort vers 10:24 ; mesuré, médiane
  10:19.
- **Budget** : extrait (médiane) 2 167 S, contre 299 S sans relais (sonde (e)) ; entretien 1 125 S. Le sucre des relais
  et de G3, placés sur le chemin, fait la traversée.
- **Auto-coupe** : 0 sortie sur 10 ; le cœur de départ meurt (`plusDeCoeur`, tics 4 125 à 5 548).
- **Novice privé de `deplacerCoeur`** : 0 sortie sur 10 (graines 1 à 10, J3-73 c reste à jouer sur ses 20 graines). Le
  plus loin : avancement 0,834 (graine 3).
- Les phrases « r = 0,25 : 728 s… », « r = 0,40 : 455 s… » et « La livraison au cœur vaut 1,90 S/s… 1,35… » sont
  remplacées par la mesure ci-dessus.

### 7.3 Chronique (mesurée, médianes du relevé l2d)

| Temps | Ce que tu vois (mesuré) |
|---|---|
| 0:00 | Inchangé |
| 3:00 | Premier `deplacerCoeur` (tic 1 800 dans les 10 parties : le déclencheur est le tic 1 799, le corps n'a pas encore 100 pas) ; `regler { garde }` au cran le plus bas |
| 5:16 | Le corps occupe une cellule à 100 pas (`tic100` médian 3 165) |
| 6:45 | G3 tenu (médiane 4 055 ; 3 850 à 4 470) |
| 8:12 | b2 tenu (médiane 4 920, 8 parties sur 10) ; b1 jamais |
| 10:19 | Le cœur passe la brèche C (médiane 6 190 ; 5 760 à 7 100) |

Les lignes « 0:40 b1 attire tes pointes » et « 1:30 b1 est un cul-de-sac ; tu le rends » ne sont pas vues : b1 n'est
tenu dans aucune partie (§ 8). « 3:00 à 10:35 » devient « 3:00 à 10:19 : le cœur marche au rythme du sucre prélevé,
≈ 0,34 pas par seconde ; le trésor reste presque vide ». Les événements mesurés : `coeurDeplace {cause: commande}` à 3:00
et `lieuGagne` à 10:19.

### 7.4 Scripté

- Étape 2 : ajouter « Option `dehors` : un Appel d'étendue sur un point hors du disque, au-delà de la sortie du chemin
  (§ 1.3 de lot-l2d.md), quand un jeton est libre. »
- Étape 5 (E1 de L2-2, 108 h ; texte de D2 de lot-l2r.md, adopté par 113) : « 5. Chaque fin de pouls où le cœur a atteint
  sa cible et où le corps a avancé au-delà, ou quand la cible n'est plus une cellule du corps, ou quand le cœur, pas encore
  arrivé, n'a pas avancé sur le chemin depuis la décision d'avant (sa longueur de sortie n'a pas baissé) : nouveau
  `deplacerCoeur` vers la cellule la plus avancée ; la commande neuve remplace la cible en cours. »
- Étape 6 (108 a, 113 D3) : « 6. Pas de Poussée pendant la marche. Option `garde` : au déclencheur de l'étape 4,
  `regler { garde: 0,45 }`, le cran au φC le plus bas, celui qui tire le plus de sucre au cœur. » La phrase « la Garde
  Forte retient du S au cœur au lieu de le laisser au trésor » est retirée.
- Options : `parade` (défaut vrai), `sansDeplacer`, `autoCoupe`, et les morceaux de L2R (`remplir`, `sansGrandir`,
  `traine`, `garde`) et de L2D (`dehors`), faux par défaut dans la politique. **Le Scripté de référence des critères
  (variante `complet`) joue `garde` et `dehors`** (112 d).

### 7.5 Leviers

1. La brèche de l'anneau C glisse vers l'est **à y 68 puis 66** (150 et 148 pas, dans la borne 148 à 154), si J3-74 manque
   ou si le Scripté sort après 11:00.
2. G3 en richesse 2,5, si r < 0,4 alors que le corps tient G3 (inchangé).
3. Prix du pas 1,5 (règle : directeur ; inchangé).
4. Inchangé.
5. **Les relais 7, 8 et 9 sont au lieu à 598 S** ; le levier les porte à 897 S (`RELAIS_LEVIER_5`, aux places neuves :
   pas 41, 76 et 109).

## 8. Au directeur

- **D1 — L'option `dehors` (E1)** : un morceau neuf du Scripté, sans lequel la variante adoptée ne fait que 6 sur 10 avec
  `garde`. Proposition : l'adopter comme les morceaux de L2R (113 D5).
- **D2 — Les sauts de morceau et de faim.** Sans `garde`, le cœur de départ gagne 8 fois sur 10 (`aucun`) ou 10 fois sur
  10 (`dehors`) avec ≈ 30 pas commandés : le reste vient de la faim (≈ 8 pas par partie) et d'un saut de morceau
  (`coeurMorceau`, 10 en 10 parties). Avec G3 dehors, `sansDeplacer` sort 3 fois sur 10 de la même façon. Sous le Scripté
  adopté, 0 saut de morceau, et les trois bras sans `deplacerCoeur` ne sortent pas. Mais un joueur qui coupe son corps
  près de la sortie pourrait y faire sauter son cœur. À regarder avec J3-73 (20 graines) et la tâche 3. Aucune règle n'est
  proposée ici.
- **D3 — b1 n'est jamais tenu** (0 sur 130 parties de la sonde, 0 sur 30 de l'outil) ; b2 seul porte la question du
  lieu (8 sur 10). Rapprocher b1 du chemin (22 pas, à 14 cellules) n'a pas été mesuré ; c'est une question ouverte,
  à voir avec la tâche 3.
- **D4 — G3 dans le disque** (112 b permet sa place) : le texte du § 3.5 « odeur de la sortie » ne vaut plus.
- **D5 — `TIC_SORTIE_TARDIVE` (6 600) et la fenêtre 112 (e) (≤ 0,96, soit 6 912)** se contredisent (E7). Proposition :
  `prochainEssai` ne propose plus le levier 1 quand le seuil 112 (e) tient. Rien n'est changé sans décision.
- **D6 — r est un majorant** dans 3 parties (E5).
- **D7 — Le défaut du Scripté est dans l'outil, pas dans la politique** (E2).
- **D8 — `BRECHES_LEVIER_1` jusqu'à 66** (E4).
- **D9 — La tâche 3 de L2 peut partir** (114 : « L2 tâche 3 si L2D a adopté une variante »).

## 9. Non fait

- Tâches 3 et 4 de L2 (consigne) ; J3-70 (graines 11 à 30), J3-73 et J3-74 ne sont pas jugés (`absents` du verdict).
  Les graines 11 à 20 de la sonde (§ 3) ne sont qu'un avant-goût.
- Aucune règle de lieu changée (prix, plafond, fin), aucune règle commune changée.
- Aucune poussée vers `essais/**` ni `batteries/**`, aucun run de CI.

## 10. Suite complète, vérificateur, registres

- `nice -n 19 npm test` (sur 019b3fd, le commit des relevés et des registres ; seul processus lourd ; 880 s réelles, sous
  charge) : 2 109 essais, 2 103 passent, 6 échouent. Ce sont les six de la dette, seuls : 427 et 428 (coupe de tronc
  contournée, vraie boucle), 541 (exploration clairsemée), 543 et 544 (les deux famines du tiers lointain) et 1984
  (« trésor : à deux nutriments, … la base de non-régression prise à 05807ab » ; numéro 1981 à L2R, décalé par les essais
  neufs). Aucun échec intermittent d'allocation R2.
- `nice -n 19 npm run verifier` : code 0 (« recalages : 0 lieu livré, 0 clé changée, toutes inscrites » ;
  « vérification : 222 fichiers, syntaxe correcte »). Le Dédale n'est pas livré, si bien que l'outil ne juge pas encore
  les 9 lignes « Recalages » (`node tools/verifier-recalages.mjs` : même sortie, code 0).
- Registres :
  - `criteres.json` : J3-68 « passe », valeur complétée, commit fbc0d2d, relevés l2d ;
  - `criteres.md` : rendu par `node tools/verif-j3.mjs --criteres-md` ;
  - `taches.md` : ligne L2D (`node tools/verif-j3.mjs --taches` : ok, aucune violation ; attente « aucune
    contre-épreuve inscrite ») ;
  - `batteries/budget.md` : projection écrite avant toute poussée (aucune vers essais/** ni batteries/**), 0 heure-cœur.
- Copies jetables (`git worktree`) `l2d-essai`, `l2d-mut1` et `l2d-mut2` : retirées après usage.
