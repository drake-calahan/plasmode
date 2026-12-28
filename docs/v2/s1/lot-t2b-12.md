# Lot T2b-12 : les attentes du Détour, la feuille qui cachait, le panneau qui se contredisait

Décisions 226 et 228 (e), § 0.108 et § 0.110 du cahier. Cinq points. Une seule règle change, la fin du Détour (§ 1) ; tout le reste est à l'écran.

**Verdict.**
- **Le Détour finit soixante-neuf secondes plus tôt**, et aucune issue ne change : 1 000 parties jugées une seule fois, cinq joueurs, graines 3001 à 3200 (§ 1).
- **Le carnet et la carte de fin** ne disent plus « resté relié » d'un flocon riche qui s'est détaché (§ 2).
- **La feuille ne cache plus le trait qu'elle annonce** : 0 % en médiane, 3 % au plus au 95e centile, pour chaque sorte d'ordre, chaque taille, à × 1 et à × 2 (§ 3).
- **Le panneau ne se contredit plus** : « Trésor plein », « Cœur repu » et les causes se lisent à la même trame que la ligne du Trésor (§ 4).
- **« Trésor 12 / 15 S : le gain va au corps »** remplace « rien n'y arrive » : 2 106 lignes jugées contre le monde, 2 106 vraies (§ 5).

## 1. Les attentes du Détour (226 a)

Après la dernière coupe, la partie se gagne dès que le flocon riche a tenu vingt secondes de suite. Sinon, la règle d'avant, à la fin du lieu. C'est une donnée du lieu : `"suite": 200` dans `detour.json`.

**Jugé une fois, graines 3001 à 3200**, la même partie sous les deux règles :

| 200 parties chacun | gagnées | fin | dernière attente (médiane, 95e centile) | secondes sans rien à faire |
|---|---|---|---|---|
| l'automate | 191, puis 191 | 629 s, puis 560 | **98 et 141 s, puis 29 et 72** | 222 s, puis 164 |
| il relie ses bras | 195, puis 195 | 629 s, puis 560 | 98 et 141 s, puis 29 et 72 | 229 s, puis 170 |
| il recoud | 198, puis 198 | 629 s, puis 560 | 94 et 136 s, puis 25 et 67 | 235 s, puis 172 |
| deux Routes seulement | 69, puis 69 | 629 s, puis 629 | 0 et 268 s, sans changement | 0 s, sans changement |
| **celui qui attend** (aucun ordre après 3:00) | 18, puis 18 | 629 s, puis 560 | 0 et 447 s, puis 0 et 378 | 0 s, sans changement |

- Aucune issue, aucune cause, aucun ordre ne change ; aucune fin n'est plus tardive : 1 000 sur 1 000.
- Le huitième joueur neuf : fin à 9:20, plus à 10:29. Son attente d'un seul tenant : 297 s, plus 366. Le reste vient d'avant la première coupe, et ce lot n'y touche pas.
- J2-38 : 10 sur 10, au tic 5 600 (huit fois), 5 670 et 5 760. Relivré dans `livraisons-acte1.json`.
- Le jugement s'est fait avant la fusion de la sortie 23. Quarante de ces parties rejouées après elle : quatre ont d'autres ordres, parce que l'écran que lit l'automate a changé. Aucune issue ne change.

À l'écran : « Reste relié : 0:20 », puis le compte descend, et la barre se remplit avec lui. Le flocon perdu, « Relie-le : 1:12 ». Au téléphone, la même ligne ; avant, elle disait « 0:11 » tout seul, sans dire jusqu'à quoi.

**Ce que cela coûte** : finir plus tôt peut ôter une marque au profil, celle qui se gagnait dans ces soixante-neuf secondes. C'est 17 parties gagnées sur 671, et celle du joueur neuf (une marque de Réseau). À savoir, je n'y ai pas touché.

## 2. Le carnet (226 c)

« Le flocon derrière la pierre est resté relié. » était faux dans 17 parties sur 20 de l'automate. Trois phrases maintenant, la même lecture pour le carnet et la carte de fin :

| ce qui s'est passé | au carnet |
|---|---|
| jamais délié depuis la première coupe | Le flocon derrière la pierre est resté relié. |
| délié, puis relié | Le flocon derrière la pierre a été relié à temps. |
| plus relié à la fin | Le flocon derrière la pierre a tenu après la dernière coupe, puis s'est détaché. |

La troisième est rare : 2 parties gagnées sur 54, dont une chez celui qui attend. La victoire y est acquise (décision 87 b), mais le panneau dit encore « Relie-le ». Il demande plus que la règle ; ce n'est pas neuf, et ce lot n'y touche pas.

**T2b-4 est prévenu ici** : `carnet.js`, `textes/acte1.js` et `textes/fins.js` ont changé sur ces lignes.

## 3. La feuille et son trait (226 b)

**La mesure d'avant a changé la borne.** Celle de l'ordre, 0 % en médiane et 10 % au plus au 95e centile, était déjà tenue avant ce lot, la feuille seule, à × 1, toutes sortes d'ordres confondues : 0 et 0 aux trois tailles. Elle laissait passer la plainte. La borne adoptée juge **chaque sorte d'ordre à part, à chaque taille, à × 1 et à × 2, panneaux compris** ; un trait plus grand que la place libre se compte à part.

Quarante graines. La part couverte du trait annoncé, la pire des huit sortes d'ordres au 95e centile :

| | avant, la feuille seule | avant, avec les panneaux | après, avec les panneaux |
|---|---|---|---|
| 1400 × 966, à × 1 | 61 % (la Lame) | 61 % (la Lame) | **0 %** |
| 823 × 707, à × 1 | 47 % (la Lame) | 100 % (Appel, Poussée) | **0 %** |
| 390 × 844, à × 1 | 0 % | 0 % | **0 %** |
| 1400 × 966, à × 2 | 48 % | 48 % | **0 %** |
| 823 × 707, à × 2 | 52 % | 66 % | **2 %** |
| 390 × 844, à × 2 | 14 % | 59 % | **3 %** |

- Médiane après : 0 % partout. Le pire trait : 11 %. Aucune épingle couverte.
- Trop grands pour la place libre, à part : 28 traits sur 2 562, tous à × 2, presque tous au téléphone ; couverts à 19 % en médiane au téléphone, 49 % au pire (avant : 57 et 70).
- Le vide en bas : jusqu'à 175 px avant (129 pour la Poussée), 0 après.
- La vue revient toujours où elle était.

**Comment.** La feuille prend la hauteur de ses lignes ; son bas ne bouge pas, ses boutons non plus. La carte glisse au plus court. Un trait qui ne tient pas montre d'abord sa pointe et son épingle.

**Les garde-fous.**
- L'aller et le retour durent 0,18 s chacun, 0,24 s au plus ; sur la vraie page, 0,19 à 0,23 s.
- Un doigt posé arrête la carte, et vise ce que le joueur voyait en le posant (essai à l'appui).
- Sous « moins de mouvement », la carte se place d'un coup.
- Le joueur a bougé la carte : elle ne revient pas.

**Trouvé en chemin, corrigé.**
- Un double clic sur [Poussée] : la feuille raccourcit sous le doigt, et le second clic tombait sur la carte. Sa place garde les touchers une demi-seconde.
- Une bulle se posait sur le trait annoncé. Elle l'évite ; faute de place, elle attend que la feuille se ferme, et son temps l'attend aussi.

**Vu, pas corrigé** (dans les fichiers de T2b-4) : au téléphone, la ligne du carnet peut s'écrire par-dessus le trait annoncé ; l'étiquette « 15 cellules, 11 S » couvre un bout de son propre trait.

## 4. Le panneau qui se contredit

Avant, sur quarante parties : « Trésor plein : dépense-le » à côté d'un Trésor qui n'est pas plein, 2 475 dixièmes de seconde dans 23 parties, dont 524 sans aucune Poussée. L'alerte lisait le compte du dernier pouls, la ligne lisait la trame.

| | avant | après |
|---|---|---|
| « Trésor plein », Trésor pas plein | 23 parties sur 40 | **0** |
| « Cœur repu », Trésor sous neuf dixièmes | 47 fois un dixième de seconde | **0** |
| un flocon dit « coupé de toi », « perdu » ou « vide » quand il ne l'est plus | 8 parties, jusqu'à 11,8 s | **0** |
| « corps délié » quand aucun ne l'est | 0 | **0** |

L'alerte lit maintenant la jauge de la ligne du Trésor. Une cause qui n'est plus vraie s'en va à la trame même. Ceux qui obéissent à l'alerte poussent 210 fois, plus 213.

## 5. « Trésor 12 / 15 S : rien n'y arrive » (228 e)

Avant, sur 2 512 pouls de 36 parties : écrite 534 fois. Et « reste à » s'écrivait 414 fois à côté d'un gain, sans dire où il va.

| le Trésor ne bouge pas, le gain est positif, et… | la ligne |
|---|---|
| le corps grandit ou épaissit | Trésor 12 / 15 S : le gain va au corps |
| le corps garde le sucre | Trésor 12 / 15 S : le corps garde le sucre |
| un second cœur prend le gain, ou le scalpel vient de frapper | Trésor reste à 12 / 15 S |

**Une seule lecture** (`lireTresor`) sert la ligne, sa jauge, « Trésor plein » et la cause.

**Vraies au livre du monde**, sur la réunion avec la sortie 23 :

| | parties | lignes du Trésor vraies | va au corps | garde le sucre | reste |
|---|---|---|---|---|---|
| ceux qui agissent | 42 | 1 963 sur 1 963 | 945 | 66 | 10 |
| ceux qui attendent | 10 | 143 sur 143 | 106 | 1 | 0 |

**Une faute d'unité, trouvée par ce juge.** L'écran comparait des cellules à des S sans convertir : une unité de corps vaut 1,5 S. Il disait « Ton corps garde du sucre » quand le livre comptait 6,4 S de corps et 2,5 S de sucre. La faute était là avant ce lot, dans la rangée du gain. Corrigée. Mon premier compte, « 36 % des pouls gardent le sucre », en venait : il est faux. En vrai, c'est 6 %.

**À 390 de large**, la phrase entière ne tient pas à côté des trois pastilles. Le bandeau écrit « reste à 12 / 15 S », et dessous, sur sa propre ligne, « le gain va au corps » : une ligne, 125 px sur 206. À 823 et à 1400, une seule ligne, 232 et 315 px. Elle s'efface quand un Appel y compte son temps.

## 6. Vu sur la vraie page

Trois tailles, plus 823 × 411. Aucune erreur à la console. Images dans le dossier du projet, `travail/t2b12/`.
- **Premier contact, graine 15** : la feuille d'une épingle, sa Poussée, avant et après, à × 1 et de plus près. La feuille passe de 270 à 205 px, l'aperçu de la Poussée prend 141 px.
- **Le détour, graine 1** : le compte de vingt secondes, puis la carte de fin à 9:36. « Détaché par le scalpel, le flocon riche a été relié de nouveau à temps. »
- **Le Trésor** : la phrase sur une ligne, aux trois tailles. Et une Poussée donnée à 15 sur 15 : à la trame qui suit, « Trésor baisse à 14 / 15 S », l'alerte partie.

**Le tic du début.** Une partie commence par un tic de 90 à 110 ms, une fois, sous la carte de titre. Mesuré à la sortie 22, le même avant et après. Accepté ; il est au registre.

## 7. Les essais, les mutations et les lignes touchées

- Quatre fichiers neufs, vus échouer avant leur code : `attente-detour-t2b12` (8 essais), `carnet-detour-t2b12` (3), `feuille-t2b12` (25), `panneau-t2b12` (10). `sondes-t2b12` relit les sondes et les relevés.
- Les journaux gelés du jalon 2 se rejouent sans la fin des vingt secondes (`tools/moteurs/lieux-s1.js`), comme sans les autres données de S1.
- **Essais changés, forme d'avant citée** : `fin-detour-155`, `arene-j2`, `verif-j3`, `donnees-lieux`, `offres-155`, `propositions-s2c3`, `odeur-s2c3` (la fin du Détour ; la même partie, une autre empreinte) ; `gain-194` (les mots du Trésor, l'unité, un cœur repu à 14 sur 15 et plus à 7) ; `second-coeur-157` (de même, à 12) ; `barre-s2c1` (la bulle attend aussi une feuille) ; `textes-j2` (deux lignes de plus au carnet).
- `tools/sondes/mutations-t2b12.mjs` : **106 sur 106 prises**. Vingt-cinq ont d'abord survécu ; des essais neufs les prennent. Une portait un nom que son texte ne tenait pas (W5) : refaite, et l'ancienne gardée sous W13.
- Mutations d'avant refaites, prises : T2b-3a C3, C6, C7, H4, I1, P12, P13 ; T2b-11 D18, D19 ; T2b-4 P5.
- Les 588 mutations d'avant dont un essai ou un fichier a changé, rejouées : 585 prises. Deux de T2b-3a (B2, C3) avaient d'abord survécu : l'unité corrigée avait affaibli leur essai, je l'ai resserré. **Les trois autres survivaient déjà sur la sortie 22**, sans ce lot : 162 E13 et E14, 159 B10, la phrase de la carte de fin sur les flocons d'Azur. À reprendre par un autre lot.
- Relevés : [attentes](releves/t2b12-attentes.jsonl), [trait](releves/t2b12-trait.jsonl), [panneau](releves/t2b12-panneau.jsonl), [Trésor](releves/t2b12-tresor.jsonl), [J2-38](releves/t2b12-j2-38.jsonl), [mutations](releves/t2b12-mutations.jsonl).

Lignes touchées dans les fichiers où travaille T2b-4 :

| fichier | endroit | quoi |
|---|---|---|
| hud.js | deux imports ; `repu` ; `lu` et ses trois usages ; `b.ouVa` | une lecture du Trésor (§§ 4 et 5) |
| hud.js | la condition de « Trésor plein » | § 4 |
| hud.js | `tresor-gain` : son élément, sa ligne à l'image ; `senSansJauge`, deux fois | § 5 |
| hud.js | `dernier` dans l'objectif abrégé ; la barre du Détour, `SUITE_DETOUR` | § 1 |
| hud.js | une ligne de style, `section.decision` | § 3 |
| ecran-j2.js | la ligne qui mesure les panneaux : aussi quand une feuille est ouverte | § 3 |
| trace-ordres.js | `rang`, la ligne de l'épingle d'un chemin | § 3 |
| textes/gain.js | `SENS_TRESOR`, `ouVaLeGain`, `senSansJauge`, `ligneTresor` | § 5 |
| textes/acte1.js | `SUITE_DETOUR` ; deux lignes du carnet | §§ 1 et 2 |
| textes/fins.js | `DETOUR_RELIE`, `DETOUR_PERDU`, `victoireDetour` | § 2 |

`lentilles.js`, `ressenti.js` et `controle.js` ne sont pas touchés. La feuille et le glissement sont dans un fichier neuf, `vue-feuille.js` ; `principal.js` l'appelle.

## 8. Sur la réunion de la sortie 23

Rejoué au banc sur la réunion avec T2b-4 et T2b-9 (6e5d8ee2), ceux qui agissent et celui qui attend à part.

| relu dans le monde | ceux qui agissent | celui qui attend |
|---|---|---|
| une coupe annoncée et sa fin (215) | 40 parties, 674 relectures, 0 fausse | 10 parties, 69, 0 |
| « Bras coupé » | 30 parties, dit 15 600 fois sur 15 603 | 10 parties, 138 sur 138 |
| la fin du Détour (211) | 60 parties, 85 coupes, 0 fausse | 40 parties, 42 coupes, 0 |
| le panneau d'une trame à l'autre | 32 parties, 52 028 états, 0 contradiction | 8 parties, 19 744, 0 |
| causes, états et lignes du Trésor | 48 parties, 971, 2 809 et 2 223 ; places, 2 174 | 10 parties, 131, 844 et 143 ; places, 91 |

- **Deux petits écarts, chez ceux qui agissent** : un perdant presque à égalité avec un autre est dit le premier (1,529 S contre 1,541, La lampe, graine 4, tic 4 559) ; la place d'une usure, dite en bas à droite quand le haut à droite avait pris 2,26 S contre 1,7 (Premier contact, graine 5, tic 3 119). Rien n'y est touché.
- Le mot d'un combat se trompe de côté dans 5,5 % des cas à l'assaut, 4,7 à trancher, 3,8 à vivres, 0,5 chez celui qui attend (10 parties chacun).
- J2-38 : 10 sur 10.
- 688 mutations rejouées (T2b-4, 423 ; T2b-9, 101 ; T2b-11, 58 ; T2b-12, 106) : 688 prises.
