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
- ~~Aucun essai ne tue M1 ni M10 (§ 4) : proposé au directeur (§ 6).~~ Faux, corrigé après contre-épreuve (§ 8, D1) :
  l'essai « J1-04a : 600 s, 3 organismes, K = 3 » de tests/lignes.test.mjs, refondu par cette tâche avant le code
  (791f26e), les prend toutes les deux ; la sonde ne le lançait pas.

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
| Sonde des mutations (copie jetable de 791f26e plus le code) | 11 prises sur 13 ; M1 et M10 survivent ; code 1 (faux : la sonde ne lançait pas l'essai qui les prend ; après correction, 17 prises sur 17, code 0, § 8) | `nice -n 19 node tools/sondes/mutations-l11-1a.mjs <copie> --json` |
| M1 seule : M de l'amont, écart relatif au pire (essai a) | 2.06e-15 | essai (a) dans la copie mutée |
| M10 seule : M de l'amont, écart relatif au pire (essai a) | 3.50e-15 | essai (a) dans la copie mutée |
| Registre | ok, L11-1a en attente de sa contre-épreuve | `node tools/verif-j4.mjs --taches` |

## 4. Mutations

Prises : M2 (masque des veines), M3 (seuil strict), M4 (plafond de la calcite), M5 (absorption hors de V_M), M6
(PLAFONDS[4]), M7 (plafond du lieu à l'acte II seulement), M8 (nutriments 3 avant l'acte III), M9 (calcite à 2
nutriments), M11 et M12 (base 8), M13 (stock du champ 60 sans la réserve).

Survivent **selon la sonde d'alors** (constat faux, corrigé après contre-épreuve, § 8, D1 : la sonde ne lançait que J4-01 (a)
pour M1 et J4-11 pour M10 ; « J1-04a : 600 s, 3 organismes, K = 3 » de tests/lignes.test.mjs les prend toutes les deux,
« org 2 : sorties réduites (0.7099866070680582) » pour M1, « tic 872, org 2, k 2, cellule 1210 : phi 0.6868742899295518,
recalculé 0.6868747922633431 » pour M10 ; ce qui suit vaut pour la ligne de J4-01 (a) et la scène de J4-11 seulement) :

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
   `verifierLieuActes34`, nature et plafond ; **repris après contre-épreuve**, § 8, D2 : le bloc C2 est rendu tel quel), coeur.js (PLAFONDS[4] et lecture du plafond du lieu), sol.js (`nature`),
   corps.js (`natures` dans l'état), sites-organe.js et carnet.js (codeur et décodeur), lecteur-trame.js (une vue).
2. **L'appel de `masquerM` est après les deux premières lignes de la boucle des nutriments**, non en tête : la sonde du lot
   C0 (`tools/cout-c0.mjs`) ancre ces deux lignes ensemble ; en tête, son essai échouait (vu dans `npm test`).
3. **Le masque de M vaut pour tout monde à K ≥ 3** (`mondeTrois` de tests/lignes.test.mjs, `sceneGrandCorps` à K = 3 du lot
   C0) : d'où la refonte de `recalculer` dans tests/lignes.test.mjs, faite avant le code.
4. **`coutPompe: 0` dans `sceneLigneM`** : la pompe brûle 0,03 de ce qu'elle pompe, M compris ; sans cela le M de l'amont
   baisse de lui-même et l'essai (a) ne mesure plus le masque. C'est un choix de scène, non une règle.
5. **Le plafond de la calcite est partagé par tic entre organismes** (un même prélevé `pris` par gisement et par tic).
6. **Le cœur n'est pas tenu hors de V_M** : son prélèvement de M suit la règle commune.
7. **Une colonie admise à trois nutriments** (ajouté après contre-épreuve, m6) : charger-actes34.js admet une colonie dès
   que `nutriments >= 2` (forme d'avant, bloc du lot C2 du J3 : `nutriments: 2` exactement). Le noir.json du § 4.9.1 en
   porte une (gisement 4, cahier l. 2704, à `"nutriments": 3`, l. 2692). Depuis la correction de D2 (§ 8), cette règle ne
   vaut qu'aux actes III et IV ; le bloc du lot C2, rendu tel quel, garde `nutriments: 2` aux actes I et II.
8. **`etatJ2.natures` dans l'état déclaré** (ajouté après contre-épreuve, m4) : la nature de chaque gisement est un
   tableau de monde.etatJ2 (comme sansTache et colonieK) ; le § 3.6.1 finit par « Rien d'autre ». Au directeur (§ 8).

## 6. Au directeur

- ~~M1 et M10 survivent (§ 4) : proposer un essai qui lit la répartition de M dans une composante de E_M, ou le résidu de
  la correction par composante, avant que la contre-épreuve juge la tâche.~~ Retiré après contre-épreuve (§ 8, D1) : la
  suite les prenait déjà ; aucun essai de plus n'est demandé.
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

## 8. Corrections après contre-épreuve

Contre-épreuve : docs/v2/j4/contre-l11-1a.md (commit 6bb7bda), **non tenu** (majeurs D1 et D2, mineurs m1 à m6). Commits
de la correction sur `j4` : essai 2d8f0a6 (vu en échec, commis seul), code 551f46c, essai 430c157 (vu en échec sous M8,
commis seul), code 39884ac, puis ce rapport et la ligne du registre. Chaque reproduction est rejouée dans une copie jetable
(`git worktree add --detach`, retirée à la fin). Toute durée est **sous charge** (4 cœurs partagés avec la file de `j3`),
sous `nice -n 19`.

### 8.1 Défaut par défaut

| Défaut | Reproduction rejouée | Suite |
|---|---|---|
| **D1** (majeur) : la sonde, le rapport et le registre disent M1 et M10 survivantes | Copie à 6bb7bda : `node tools/sondes/mutations-l11-1a.mjs <copie> --json --seules=M1,M10` rend M1 et M10 non prises (1 essai, 0 échec chacune). Témoin non muté : « J1-04a : 600 s, 3 organismes, K = 3 » de tests/lignes.test.mjs passe (20,8 s). M1 (`gM = g;`) : not ok, « org 2 : sorties réduites (0.7099866070680582) » puis quatre fois « (1) ». M10 (`rac[a] = a;` ôté) : not ok, « tic 872, org 2, k 2, cellule 1210 : phi 0.6868742899295518, recalculé 0.6868747922633431 » et quatre autres cellules. **Réel** | Essai d'abord (2d8f0a6) : la fumée de la sonde (tests/outils-diagnostic.test.mjs) est refondue, forme d'avant citée (c757ab7, l. 2015 et 2018), et un essai neuf exige J1-04a à K = 3 parmi les essais de M1 et de M10 ; vu en échec. Code (551f46c) : M1 et M10 jugées aussi sur `--test-name-pattern="J1-04a : 600 s, 3 organismes, K = 3" tests/lignes.test.mjs`. Sonde sur une copie à 39884ac : **17 prises sur 17, code 0**, 27 s ; M1 et M10 : 2 essais, 1 échec chacune (J1-04a). § 2, § 3, § 4 et § 6 corrigés ci-dessus ; ligne du registre corrigée. La demande d'un essai de plus au directeur est retirée |
| **D2** (majeur) : règle 8 du § 8 et liste fermée du § 3.5.1 non tenues | `git show 106b902 -- src/logique/transport.js src/logique/veines.js src/logique/coeur.js src/logique/lieux/charger.js src/logique/corps.js`, lu contre le § 3.5.1 et le § 4.2 (« verifierLieu (charger.js) ne reçoit qu'un appel d'une ligne quand `acte ≥ 3` »). **Réel** | **charger.js repris** (§ 4.2 est littéral) : le bloc du lot C2 du J3 est rendu tel quel (texte de 106b902^, l. 172 à 187, identique à 61ab479) ; `verifierLieu` n'appelle `verifierLieuActes34` que si `relevesActes34(d)` (acte ≥ 3, ou une clé de gisement du J4, `nature` ou `k`, pour qu'elle soit refusée avant l'acte III) : `if (relevesActes34(d)) verifierLieuActes34(d); else {` … `}`. Essai d'abord (2d8f0a6) : « J4-01 (e), acte II » exige les messages du bloc C2 mot pour mot (« lieu : nutriments 3 (1 ou 2) », « … (à l'acte II seulement) », « (nutriments: 2 attendu) », « ([s, p], deux entiers positifs ou nuls) ») ; vu en échec (« nutriments 3 à l'acte II »). Mutation M17 (l'appel rendu sans condition) prise. Effet de bord vu par la sonde : M8 (nutriments 3 admis avant l'acte III) survivait, le bloc C2 refusant seul nutriments 3 sans clé du J4 ; essai 430c157 (nutriments 3 et une calcite aux actes I et II), vu en échec sous M8, et M8 jugée aussi sur lui (39884ac). **Au directeur** (§ 8.2, point 1) : transport.js, veines.js, coeur.js, corps.js |
| **m1** : le plafond de la calcite « tous organismes ensemble » sans scène à deux organismes | Mutation X3 (`S.ticPris = monde.tic` ôté) : les 73 essais à trois nutriments passaient (constat de la contre-épreuve). **Réel** | La règle est écrite : J4-01 (b) borne « le prélevé par tic et par gisement » et le § 3.8.1 dit « plafond de 2/60 M par tic et par gisement » ; deux organismes sur une calcite relèvent donc de J4-01 (b). Essai (2d8f0a6) : « J4-01 (b), deux organismes » (une bande coupée par une colonne de murs, une calcite de rayon 2 à cheval, quatre cellules de chaque côté) ; témoin : chaque organisme, seul, prend 2/60 M à chaque tic. À deux : au pire **0.03333333333335986** M par tic, **2.0000000000000284** M par pouls ; extrait **9.999999999999975** M par organisme en 600 tics. Sous X3 (M14) : « tic 1 : 0.06666666666666288 M prélevés » ; prise. Le **partage** entre organismes (le premier servi dans l'ordre du tic) n'est pas tranché : l'essai ne le juge pas (§ 8.2, point 2) |
| **m2** : la remise du prélevé après une restauration sans essai | Mutation X4 (la ligne `apresRestauration` de travailM ôtée) : 73 sur 73 passaient. **Réel** | Essai (2d8f0a6) : « J4-01, état : un instantané pris un tic avant, pendant l'extraction d'une calcite, repris dans le même monde, rejoue le même tic » (même prélevé, même empreinte). Passe sur le code ; sous X4 (M15) : not ok ; prise |
| **m3** : branche morte dans `masquerM` (arête « de b vers a ») | transport.js, étape 1 : `e = 4 * i + k`, `eb[nE] = pos[i + voisin[2k]]` ; chaque arête va de a vers une voisine est, sud, sud-est ou sud-ouest. **Réel** | Essai (2d8f0a6) : l'assemblage ne range que des arêtes vers l'avant, et `masquerM` refuse une arête retournée ; vu en échec (« Missing expected exception »). Code (551f46c) : la branche est ôtée, remplacée par une assertion (`if (d === 4) throw new Error('masquerM : arête …')`), forme d'avant citée en commentaire. M16 (l'assertion ôtée) prise |
| **m4** : `etatJ2.natures` dans l'état déclaré, contre « Rien d'autre » du § 3.6.1 | `git show 106b902 -- src/logique/corps.js`. **Réel** | Nommé parmi les écarts (§ 5, point 8). Non changé : **au directeur** (§ 8.2, point 3) |
| **m5** : un cœur hors de V_M met du M au trésor | Script de la contre-épreuve (sceneDisqueM, graine 1, calcite absente, acte 3, φ_M et réserve de M à 0,8, 600 tics) : D = 50 partout, trésor de M **0 → 0.030099009900990126** ; D = 200, **0 → 0.15002373940632785**. **Réel** | Non changé : le prélèvement du cœur est dans transport.js (`up`, puis `upH` et `crediterTresor`, l. 760), un fichier chaud ; la correction ajoute une ligne à ce fichier et une règle. **Au directeur** (§ 8.2, point 4) |
| **m6** : refonte de `recalculer` citée en prose ; colonie à trois nutriments hors des écarts | `git show 791f26e -- tests/lignes.test.mjs` ; `git show 106b902 -- src/logique/lieux/charger-actes34.js`. **Réel** | Commentaire « refondu » complété (2d8f0a6) : commit 791f26e, forme d'avant à 67f6812 (inchangée jusqu'à c757ab7), l. 55, 205, 230, 233, 240, 249 et 256, citées mot pour mot. Colonie à trois nutriments nommée (§ 5, point 7 ; noir.json du § 4.9.1, gisement 4, cahier l. 2704) |

### 8.2 Au directeur

1. **Règle 8, fichiers chauds restants** (D2) : je propose d'accepter, par une décision au cahier, les retouches de
   transport.js (import ; appel de `masquerM` ; `| plafonnerCalcite(…)` sur la ligne de la Retenue ; ligne `facteurM`),
   veines.js (import ; la ligne du flux de M), coeur.js (`PLAFONDS[4]` et deux lignes de `plafondCoeur`), corps.js
   (`natures`) et les deux lignes de `chargerLieu` (k et nature passés à `poserGisement`, plafond à trois valeurs copié :
   le contenu « natures de gisement » du § 3.5.1). Une forme stricte « un appel » demanderait de passer par un tableau de
   travail partagé (le facteur de la Bouche, `T.organes.absorption`) ou par retenue.js, un autre fichier chaud ; je ne
   l'ai pas faite. Mesure : fusion d'essai de `j3` (729885b) dans une copie jetable à 39884ac, puis `git merge --abort` :
   deux conflits, src/logique/organes/sites-organe.js (la ligne d'import ; décision 2) et tests/outils-diagnostic.test.mjs
   (deux ajouts voisins) ; aucun dans transport.js, veines.js, coeur.js, corps.js, charger.js, sol.js ni mineraux.js, où
   les changements de `j3` entrent seuls (`git diff --cached --stat` pendant la fusion : transport.js +5 −5, coeur.js +1 −1,
   corps.js +11 −5).
2. **Partage du plafond de la calcite entre organismes** (m1) : le total est tenu (J4-01 b). Je propose d'adopter
   l'ordre des organismes du tic (le premier servi prend d'abord) ; mesure : dans la scène symétrique de l'essai, 10 M
   chacun en 600 tics.
3. **`etatJ2.natures`** (m4) : je propose de l'accepter et d'ajouter les natures des gisements au § 3.6.1. L'autre voie
   (un champ `nature` dans la fiche du gisement, `monde.etat.gisements[n]`) change la forme de chaque fiche de tous les
   lieux, que le copieur compilé de l'instantané lit par forme (monde.js, `compilerCopieur`), alors que `etatJ2.natures`
   suit sansTache et colonieK (des 0, valeur neutre que l'empreinte ne voit pas).
4. **Cœur hors de V_M** (m5) : je propose qu'un cœur ne prenne de M que si sa cellule est dans V_M. Le § 3.8.1 le dit
   déjà (« Une cellule hors de V_M ne reçoit ni ne donne de M ; son stock de M ne change que par la consommation et la
   croissance »), et J4-01 (f) (« aucun M n'entre au trésor avant qu'un chemin de D ≥ 100 relie … ») peut en dépendre au
   Noir ; mais la correction touche transport.js (point 1). Avec la décision : un essai d'abord (disque à D = 50, trésor
   de M à 0 sur 600 tics ; aujourd'hui 0.0301), puis le facteur `facteurM` sur le prélèvement du cœur pour k = 2, et
   l'en-tête de mineraux.js (« échanges locaux (entretien, réserve, chantier, cœur) ») remis à la lettre du § 3.8.1.

### 8.3 Vérifications

- Sonde : `nice -n 19 node tools/sondes/mutations-l11-1a.mjs <copie à 39884ac> --json` : 17 prises sur 17, code 0, 27 s
  sous charge ; `--verifier` sur le dépôt : 17 motifs trouvés une fois chacun.
- `nice -n 19 npm run verifier` : « 6 actes, un épilogue, 23 lieux » ; « 1 lieu livré, 0 clé changée » ; « vérification :
  237 fichiers, syntaxe correcte ».
- `node tools/verif-j4.mjs --taches` (ligne L11-1a corrigée) : ok, aucune violation ; une attente, la contre-épreuve de
  L11-1a (« non tenu »), que la prochaine contre-épreuve lèvera.
- Essais touchés (j4-mineraux, outils-diagnostic, lignes, j4-matiere, lieux-acte2) après le code : 126 sur 126.
- Suite complète à a7c4bb6 (`nice -n 19 node --test --test-concurrency=2 --test-reporter=tap "tests/**/*.test.mjs"`, la
  commande de `npm test` à deux fichiers à la fois) : `# tests 2577`, `# pass 2571`, `# fail 6`, 0 annulé, sauté ou todo ;
  2 319 s sous charge. Les six échecs sont la dette nommée : 526 et 527 (coupe de tronc contournée, vraie boucle,
  tests/coupe.test.mjs), 646 (exploration clairsemée), 648 et 649 (les deux famines du tiers lointain,
  tests/emergence.test.mjs), 2382 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »,
  tests/tresor.test.mjs) ; aucun intermittent R2. Chacun rejoué seul (`--test-name-pattern`) : chacun échoue de nouveau.
  2 577 = 2 572 de la tâche + 5 essais de cette correction (quatre dans j4-mineraux, un dans outils-diagnostic).
