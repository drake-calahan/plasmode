# Table de parade du raid de Carmin (J3-34 (b), lot R9)

Calculée par `tools/parade-raid.mjs` sur `sceneRaid` (src/logique/scenes.js), graines 1 à 10, sous `REGLAGE_CONTACT`,
à la tête `2d2d641` de `j3`. Elle remplace la table de la conception (l. 704 à 711), calculée avec l'ancien contact
(cahier du J3, partie 2 § 2.9). Chaque partie est jouée jusqu'au tic qui suit `raidFini` (1 800 tics au plus).

Lecture d'une case : `+Δ` est le tic de perte de la première cellule de front, compté depuis t_A (l'annonce) ; `S` le pont
sauvé, `T` le pont tombé (la règle « Pont sauvé » du § 2.8, publiée par `raidFini`) ; entre parenthèses, `pertes` (cellules
du joueur à ≤ 3 de l'épingle du raid perdues de t_A + 240 à t_A + 360).

**Choix du lot R9** (au directeur, lot-r9.md § 4) :

- cellule de front : une cellule du joueur, au tic t_A, dans la fenêtre 7 × 7 centrée sur l'épingle du raid ;
- les parts « avant » des parades sont posées par la scène : `cuirasseMorsure` pose le tissu Cuirasse (type 2) sur le
  couloir à ≤ 2 de la passe ; `secondChemin` pose un second couloir de cellules du joueur au nord (y de 3 à 5) ;
- contre-Morsure : au tic t_A + 240, une Morsure du joueur sur la cellule de Carmin révélée au joueur la plus proche de
  l'épingle du raid ;
- contre-Poussée, deux lectures (`tests/aides/raid.mjs`, `jouerParadeRaid`) : **front** (défaut) : au tic t_A + 180, un
  Appel du joueur sur la cellule libre (ni mur ni au joueur) la plus proche de l'épingle du raid, puis la Poussée vers
  elle au même tic ; **littérale** (`--litterale`, la lettre de la décision 14) : un Appel de gisement sur le centre de la
  colonie servie (le gisement de P de la salle est) à t_A + 1, puis la Poussée à t_A + 180.

## Lecture « front »

Commande : `nice -n 19 node tools/parade-raid.mjs --table` (bilans : `--json`), 36 s murales, sous charge.

| Parade | g1 | g2 | g3 | g4 | g5 | g6 | g7 | g8 | g9 | g10 | Sauvé |
|---|---|---|---|---|---|---|---|---|---|---|---|
| aucune | +240 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +240 T (7) | +240 T (7) | 0 / 10 |
| contrePoussee | +300 T (11) | +240 T (11) | +300 T (11) | +240 T (10) | +300 T (10) | +300 T (10) | +300 T (10) | +300 T (10) | +240 T (10) | +300 T (10) | 0 / 10 |
| contreMorsure | +240 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +240 T (7) | +240 T (7) | 0 / 10 |
| deux | +300 T (11) | +240 T (11) | +300 T (11) | +240 T (10) | +300 T (10) | +300 T (10) | +300 T (10) | +300 T (10) | +240 T (10) | +300 T (10) | 0 / 10 |
| cuirasseMorsure | +240 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +240 T (7) | +240 T (7) | 0 / 10 |
| secondChemin | +240 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +240 T (7) | +240 T (7) | +240 T (7) | +240 T (7) | 0 / 10 |

## Lecture littérale de la décision 14

Commande : `nice -n 19 node tools/parade-raid.mjs --litterale --table`, 36 s murales, sous charge.

| Parade | g1 | g2 | g3 | g4 | g5 | g6 | g7 | g8 | g9 | g10 | Sauvé |
|---|---|---|---|---|---|---|---|---|---|---|---|
| aucune | +240 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +240 T (7) | +240 T (7) | 0 / 10 |
| contrePoussee | +240 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +240 T (7) | +240 T (7) | 0 / 10 |
| contreMorsure | +240 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +240 T (7) | +240 T (7) | 0 / 10 |
| deux | +240 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +240 T (7) | +240 T (7) | 0 / 10 |
| cuirasseMorsure | +240 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +240 T (7) | +240 T (7) | 0 / 10 |
| secondChemin | +240 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +300 T (7) | +240 T (7) | +240 T (7) | +240 T (7) | +240 T (7) | +240 T (7) | 0 / 10 |

À la lettre, la contre-Poussée n'a pas lieu : le joueur couvre déjà la colonie servie, l'épingle d'Appel est atteinte
aussitôt (intention.js, `poserEpingle`) et la Poussée de t_A + 180 est refusée (refus 7, « intention inconnue » ; relevé
à la graine 1, tic 782). Les lignes `contrePoussee` et `deux` y valent donc `aucune` et `contreMorsure`.

## Ce que la table dit

- **La parade écrite sans soin (`deux` : contre-Poussée et contre-Morsure) sauve le pont sur 0 des graines 1 à 10**, dans
  les deux lectures. Le seuil de J3-34 (b) (au moins 8 sur 10) n'est pas tenu : le raid ne passe pas aux batteries, et
  la question va au directeur avec cette table (cahier, J3-34 Seuil (b) ; leçon a).
- **Décision 14** : la parade sans soin sauve le pont dans moins de 8 graines sur 10 ; par la lettre de la décision,
  `soin` s'ouvre à Carmin comme aide. Le lieu Carmin n'est pas au dépôt (ses données sont celles de L3) : rien n'est
  changé aux données d'un lieu dans ce lot ; au directeur.
- **Aucune parade ne sauve le pont**. La cause, relevée à la graine 1 sur les événements : la coupe étrangère de
  t_A + 240 (quand Carmin tient le territoire du segment) ou celle de t_A + 300 coupe le couloir (événements `coupe`,
  puis `delie` de 59 cellules) ; le côté est n'est plus relié à un cœur à t_A + 420. La contre-Poussée « front » porte
  la première perte à t_A + 300 sur 7 graines sur 10, contre 3 sans parade (à la graine 1, la coupe 1 est refusée « hors
  territoire »), mais la coupe 2 passe, et les pertes montent (10 à 11 contre 7). La contre-Morsure et la Cuirasse au front ne changent rien
  à la table.
- **Le second chemin ne tient pas jusqu'au raid** dans cette scène : le joueur s'y affame (504 cellules au tic 0, 241 au
  tic 600 ; le couloir nord passe de 105 cellules au tic 200 à 36 au tic 600, graine 1, sonde du scratchpad) ; le raid
  vise le couloir sud, redevenu pont, au tic 602 à 662.
