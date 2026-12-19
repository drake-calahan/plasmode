# Lot L11 du J4, tâche 1a : règles du corps du Noir, première moitié

Cahier du J4 : § 3.8.1 (M sur le réseau D ≥ 100, calcite), § 3.8.2 (natures des gisements, plafonds, chargeur),
§ 3.3 (champ 60), décision ouverte 2 adoptée au § 0.5 (siteMur en base 16) ; critères J4-01 (a) à (e) et J4-11 pour
ce qui touche M. Hors de cette tâche (partie B et étape 2) : vue à 6 cellules, odeurs, Œil, `noir.json`, arène J4-01 (f).

Commits sur `j4` : essai c757ab7 (vu échouer, commis seul), essai corrigé avant le code 791f26e (tests seuls), code
106b902. Toute durée citée ici est **« sous charge »** (conteneur de 4 cœurs partagé avec la file de `j3`), sous
`nice -n 19`.

## 1. Ce qui est fait

- **M sur D ≥ 100** (`src/logique/mineraux.js`, neuf) : `masquerM`, appelé dans `transporterOrganisme` au début de
  chaque nutriment, met à 0, pour k = 2, la conductance de chaque arête de D < 100 (`SEUIL_D_M`), refait la somme des
  conductances de chaque cellule, recompose les corps du tic sur E_M (les arêtes de D ≥ 100) et pose `facteurM` (1 dans
  V_M, 0 hors) ; à k = 3, le système de S et de P est rendu. L'absorption de M est multipliée par `facteurM` (une ligne
  dans transport.js) ; les veines ne comptent aucun flux de M sur une arête de D < 100 (une ligne dans veines.js).
- **Calcite** : nature 1 d'un gisement (`NATURES` : ordinaire, calcite, carcasse, glucose ; seules les deux premières
  admises) ; `plafonnerCalcite` borne ce que l'organisme en tire à 2/60 M par tic et par gisement (`PLAFOND_CALCITE`),
  par le facteur de gisement de la Retenue (`T.facteurRetenue`). `poserGisement` prend `nature` et refuse une calcite
  qui n'est pas de M ou qui a une odeur ; l'état porte `etatJ2.natures`.
- **Plafonds** (`coeur.js`) : `PLAFONDS[4] = [200, 80, 45]` ; le plafond du lieu est lu à tout acte ≥ 2 (avant : à
  l'acte II seulement) ; provisoire [40, 20, 15] inchangé.
- **Chargeur à K = 3** (`src/logique/lieux/charger-actes34.js`, neuf, appelé par `charger.js`) : `nutriments: 3` admis dès
  l'acte III, refusé avant ; la calcite exige 3 nutriments, k = 2, aucune odeur, aucune colonie ; `plafond` à 2 entiers à
  l'acte II, 3 dès l'acte III, refusé avant l'acte II. Le chargeur pose la nature et copie le plafond.
- **siteMur en base 16** (décision 2) : `coderCartesSiteMur(c1, c2, c3) = c1 + 16·c2 + 256·c3` et
  `decoderCartesSiteMur` dans `trame-format.js` ; `sites-organe.js` publie par le codeur, `carnet.js` lit par le décodeur
  (forme d'avant : base 8, `c1 + 8·c2 + 64·c3`, citée dans trame-format.js, modele.md, trame.md).
- **Champ 60 `cellulesM`** (§ 3.3) : Float32 × N × 3 (mt[M], satisfaction en M, stock de M) à B4 = 78·N + 17 432 ;
  écrit par `src/logique/trame-j4.js` (neuf ; une ligne d'appel dans trame.js), 0 à K < 3 et hors des cellules du joueur ;
  lu par `lecteur-trame.js`. La trame mesure désormais 90·N + 17 432 octets (1 187 072 à 114 × 114, 990 872 à Éveil).
- **Scènes** (`src/logique/scenes-j4.js`, neuf) : `sceneLigneM` (ligne de 24 cellules, une arête « capillaire » tenue à
  D = 50, une calcite en aval ; coût de la pompe mis à 0 dans la scène, voir § 5) et `sceneDisqueM` (disque de 120
  cellules, calcite sous le corps, réseau libre ou tenu).
- **Essais** : `tests/j4-mineraux.test.mjs` (10 essais, J4-01 a à e), `tests/j4-matiere.test.mjs` (J4-11 pour M, graines
  1 à 10), `tests/j4-site-mur.test.mjs` (3 essais), le champ 60 dans `tests/j4-trame.test.mjs`, la fumée de la sonde dans
  `tests/outils-diagnostic.test.mjs`. À c757ab7, sur les fichiers touchés : 109 essais, 93 passent, 16 échouent.
- **Refontes citées** (chacune garde sa forme d'avant en commentaire) : taille de la trame et décalages (trame,
  trame-j2, trame-acte2-i2, lecteur-trame, lecteur-trame-acte2, autodigestion-acte2, partie, perf-j2, ui-u1), cartes du
  carnet (carnet-acte2), `recalculer` de tests/lignes.test.mjs (corps de M sur E_M et absorption dans V_M), `etatJ2.natures`
  exigé (etat), table fabriquée de j4-plages sans les champs du J4 déjà posés.
- **Sonde** `tools/sondes/mutations-l11-1a.mjs` (M1 à M13, juge commun) ; N3 de `mutations-l25.mjs` suit le décodeur
  (motif d'avant cité).
- Registre : ligne L11-1a dans `docs/v2/j4/taches.md`.

## 2. Ce qui n'est pas fait

- Partie B de l'étape 1 (vue à 6 cellules, odeurs, Œil) ; étape 2 (`noir.json`, arène J4-01 f) : hors de la tâche.
- Levier (1) du lot O4 (résoudre M sur V_M seul) : non fait ; le système de M garde ses n inconnues (les cellules hors
  de V_M y sont isolées, conductance nulle).
- Aucun essai ne tue M1 ni M10 (§ 4) : proposé au directeur (§ 6).

## 3. Mesures

| Quoi | Valeur | Commande |
|---|---|---|
| J4-01 (a) : flux de M de l'arête D = 50, au pire sur 600 tics | 0 | `nice -n 19 node --test tests/j4-mineraux.test.mjs` |
| J4-01 (a) : M de l'amont (cellules et trésor), écart relatif au pire | 4.11e-15 | idem |
| J4-01 (b) : prélèvement de la calcite, au pire par tic | 0.03333333333338828 (2/60 = 0.0333…) | idem |
| J4-01 (b) : au pire par pouls ; épuisement | 2.000000000000057 M ; vide après 78 pouls | idem |
| J4-11 (M) : matière, écart relatif au pire par tic (graines 1 à 10, 600 tics chacune) | 1.10e-14 | `nice -n 19 node --test tests/j4-matiere.test.mjs` |
| J4-11 (M) : bilan de l'organisme au pire (100 pouls) | 6.90e-15 | idem |
| Essais J4 de la tâche (mineraux, matiere, site-mur, trame) | 17, 17 passent ; 18,3 s sous charge | `nice -n 19 node --test tests/j4-mineraux.test.mjs tests/j4-matiere.test.mjs tests/j4-site-mur.test.mjs tests/j4-trame.test.mjs` |
| Sonde des mutations (copie jetable de 791f26e plus le code) | 11 prises sur 13 ; M1 et M10 survivent ; code 1 | `nice -n 19 node tools/sondes/mutations-l11-1a.mjs <copie> --json` |
| M1 seule : M de l'amont, écart relatif au pire (essai a) | 2.06e-15 | essai (a) dans la copie mutée |
| M10 seule : M de l'amont, écart relatif au pire (essai a) | 3.50e-15 | essai (a) dans la copie mutée |
| Registre | ok, L11-1a en attente de sa contre-épreuve | `node tools/verif-j4.mjs --taches` |

## 4. Mutations

Prises : M2 (masque des veines), M3 (seuil strict), M4 (plafond de la calcite), M5 (absorption hors de V_M), M6
(PLAFONDS[4]), M7 (plafond du lieu à l'acte II seulement), M8 (nutriments 3 avant l'acte III), M9 (calcite à 2
nutriments), M11 et M12 (base 8), M13 (stock du champ 60 sans la réserve).

Survivent :

- **M1** (conductance de M gardée sur les arêtes de D < 100) : la correction par corps, recomposée sur E_M, rend à chaque
  composante de M son total attendu ; ce que la résolution fait passer par l'arête est repris par la correction. Le total
  de l'amont reste exact (2.06e-15) ; seule la répartition de M au sein de la composante change.
- **M10** (corps de M pris sur le graphe entier) : les conductances étant nulles, les deux composantes sont découplées dans
  le système ; la correction commune ne déplace que le résidu du solveur, invisible sur la ligne (3.50e-15).

Chacun des deux mécanismes cache l'autre. Un essai qui les distingue doit voir la répartition de M dans une composante
ou le résidu par composante ; une première sonde (comparer l'amont de deux parties qui ne diffèrent que par la richesse
de la calcite) n'est pas valable : les deux parties diffèrent hors de M dès le tic 5 (φ du nutriment 0 et volumes de
l'amont). Je n'ai pas écrit d'essai de plus après le code.

## 5. Écarts

1. **Fichiers chauds touchés au-delà d'une ligne d'appel** (règle 8) : transport.js (import, appel de `masquerM`, `|`
   de `plafonnerCalcite` sur la ligne du plafond, une ligne `facteurM` après celle de la Bouche gardée telle quelle pour le
   motif M19 de mutations-e4), veines.js (la ligne du flux), charger.js (bloc C2 remplacé par l'appel à
   `verifierLieuActes34`, nature et plafond), coeur.js (PLAFONDS[4] et lecture du plafond du lieu), sol.js (`nature`),
   corps.js (`natures` dans l'état), sites-organe.js et carnet.js (codeur et décodeur), lecteur-trame.js (une vue).
2. **L'appel de `masquerM` est après les deux premières lignes de la boucle des nutriments**, non en tête : la sonde du lot
   C0 (`tools/cout-c0.mjs`) ancre ces deux lignes ensemble ; en tête, son essai échouait (vu dans `npm test`).
3. **Le masque de M vaut pour tout monde à K ≥ 3** (`mondeTrois` de tests/lignes.test.mjs, `sceneGrandCorps` à K = 3 du lot
   C0) : d'où la refonte de `recalculer` dans tests/lignes.test.mjs, faite avant le code.
4. **`coutPompe: 0` dans `sceneLigneM`** : la pompe brûle 0,03 de ce qu'elle pompe, M compris ; sans cela le M de l'amont
   baisse de lui-même et l'essai (a) ne mesure plus le masque. C'est un choix de scène, non une règle.
5. **Le plafond de la calcite est partagé par tic entre organismes** (un même prélevé `pris` par gisement et par tic).
6. **Le cœur n'est pas tenu hors de V_M** : son prélèvement de M suit la règle commune.

## 6. Au directeur

- M1 et M10 survivent (§ 4) : proposer un essai qui lit la répartition de M dans une composante de E_M, ou le résidu de
  la correction par composante, avant que la contre-épreuve juge la tâche.
- Les fichiers chauds touchés au-delà d'une ligne d'appel (§ 5, point 1) : à accepter ou à refaire.
- Conflits possibles à la fusion de `j3` : carnet.js, mutations-l25.mjs, tailles de la trame dans les essais.
- Le champ 64 exige les champs 61 à 63 avant lui : proposer des zéros réservés (précédent : décision 89 b du J3).
- Le partage par tic du plafond de la calcite entre organismes et le cœur hors de V_M (§ 5, points 5 et 6) : à trancher.
- J4-01 (f) attend l'étape 2.

## 7. Vérifications

- `nice -n 19 npm test` à 106b902 (plus ce registre) : 2572 essais, 2566 passent, 6 échouent, les six de la dette nommée
  (coupe de tronc contournée et vraie boucle, tests/coupe.test.mjs ; exploration clairsemée et les deux famines du tiers
  lointain, tests/emergence.test.mjs ; « trésor : à deux nutriments … base de non-régression prise à 05807ab »,
  tests/tresor.test.mjs) ; aucun essai R2 ; chacun relancé seul (`--test-name-pattern`), chacun échoue de nouveau seul.
  2 394 s sous charge.
- Avant le déplacement de l'appel de `masquerM` (§ 5, point 2), la même suite donnait en plus l'essai de la sonde du lot
  C0 (tests/c0-cout.test.mjs) et J4-72 (a) (registre sans la ligne L11-1a) : les deux passent à présent.
- `npm run verifier` : « vérification : 237 fichiers, syntaxe correcte ».
- `node tools/verif-j4.mjs --taches` : ok, une attente (la contre-épreuve de L11-1a).
