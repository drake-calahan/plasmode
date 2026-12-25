# Tâche S1-2e du sprint S1 : les causes

Branche `claude/causes`, partie de la barre d'ordres (0686d939, puis abc4ca94, le rapport du cinquième joueur neuf). La tâche écrit la décision 172, point (c), ses six points, puis trois mots de la décision 181, corrigés par 183 (d). Les points (b) et (d) de 172
ne sont pas ici. **Aucune règle du monde ne change.** Toutes les mesures sont prises sous charge (4 cœurs partagés, `nice -n 19`).

**En bref.** Le joueur disait : « toujours des bras qui partent sans contrôle de ma part », « les appels ne marchent plus sans explication ». Le cinquième joueur neuf ne savait la vraie cause que de 12
des 28 coups qu'il a subis.

| Avant | Maintenant |
|---|---|
| L'aperçu d'une coupe comptait tout ce qui meurt dans le pouls, même loin de la lame : 31 cellules « à toi » annoncées, 0 tuée par la coupe | Il ne compte que ce que l'ordre change : 0 annoncée, 0 tuée. « Trancher · effet : Revenu + 3 ». Une dépense se dit en mots : « Entretien : 1 S de moins » |
| La Lame armée ne montrait rien : 19 traits sur 40 refusés « Trop loin » | La zone où elle coupe s'éclaire, écrite par la règle elle-même. Sans Appel libre, le bouton dit « Lame chez toi » |
| « 2 usées, la première dans 1 pouls » | « 2 cellules à toi s'usent contre Azur, la première tombe dans 1 pouls » |
| Le flocon tombe à 0 S, le gain s'effondre, et rien ne relie les deux | « Ton flocon de départ est vide : − 12 S par pouls », à l'Économie et au carnet |
| Des cellules grises usaient ton corps sans un mot | « Reste d'Azur : il use encore ce qui le touche », et un anneau gris montre lequel |
| La flèche du cœur, un trait droit, pointait à droite pendant qu'il reculait à gauche | Elle suit son chemin dans le corps. « Peu de sucre arrive ici : ton cœur part vers ce qui te nourrit » ; Trésor vide : « Ton cœur a faim : il part vers ce qui te nourrit » |

Les trois critères sont tenus (§ 3). La décision 181 a tranché mes huit points : trois sont faits, cinq renvoyés ou clos (§ 9). La décision 183 (d) a corrigé un de ses mots, faux un pouls sur trois.

## 1. Les commits

Chaque point : un commit d'essais vu échouer, puis un commit de code.

| Commits | Contenu |
|---|---|
| 477211e8, 0667bbd5 puis 381d28d7 ; 06916873 puis 551d534f | point 1, la prévision et ses mots |
| 2e6bcffc puis 6c3996ba, e38a091b, ac0ca666, b451e069 | points 2 et 6, la Lame et la flèche : deux champs neufs dans la trame, 52 et 53 |
| 2910e227 puis 846069b2 ; 18f80a86 puis ee3d0e91 | points 3 et 5, à qui est ce qui s'use, les restes gris |
| b4f59c62 puis 18ec406d | point 4, le flocon vide et le gain |
| 791ec59a, 24800a92 | une faute à moi : trois fonctions ralentissaient le jeu après le tic 1 000 (§ 5) |
| c6e8bb88, eff4cb0b puis 75da433c ; 3c07fd8e puis 83baafd9 ; 32e86d69 puis 9880ba48 | ce que les captures ont montré (§ 4) |
| 5d748e56, 04240e6a | essais refondus : les bouts de la flèche au pixel entier ; six essais que seule la CI a montrés |
| 8ebc3cc2, 5ba4e758, 9bc73fc0, 868d3bee, d4f6468b, 1c30d747, 3a11c20c, 51349e4e | les sabotages : dix-huit motifs anciens suivis, les essais des survivants, `mutations-s2e.mjs` |
| 7910d6f7 (vus échouer), 7ebe9643 (refondus) puis a62abaaa ; 47e70747 | décision 181 (a, b, c), et ses dix sabotages |
| 6d777bb9 (vus échouer) puis ef60546c | décision 183 (d) : « Peu de sucre arrive ici » |

## 2. Ce qui est fait, point par point

**1. La prévision.** L'aperçu joue d'abord le pouls sans l'ordre (le témoin), repart de la partie, puis joue l'ordre. Il ne montre que la différence : morts, chutes, Revenu, Entretien, Pertes, Échanges, Humeur.
Un terme qui ne bouge pas ne s'écrit pas. Le revenu, les échanges et le total gardent leur signe ; l'Entretien et les Pertes se disent « 1 S de moins » ou « 1 S de plus » (181 c) ; si rien ne bouge, il dit « ton sucre ne change pas ». Une seconde Morsure ne se compte plus ce que la première prendra.

**2. La Lame.** Le champ 53 de la trame dit, cellule par cellule, où un trait est accepté. C'est le juge de la commande qui l'écrit (`coupe.js`, `caseAcceptee`) ; la copie de la règle que l'écran gardait
(`offre.js`) est retirée. Les cellules d'Azur s'éclairent fort, le sol à portée d'un voile. Le long d'une Morsure posée depuis moins d'un pouls : « Ta Morsure n'a pas encore pris : 5 s ». « ou le long du
bras d'une Morsure » ne se dit que s'il y en a un. Sans Appel libre, la case dit « Lame chez toi » avant qu'on l'arme.

**3. À qui.** Le combat dit combien sont à toi, combien à elle, contre qui, et quand la première tombe. « Mordues » ne se dit plus que du côté que mord la Morsure posée là. L'épingle qui s'use dit laquelle et
pourquoi : « Ton Appel s'use dans 0:10 : il n'avance plus » ; plus jamais « s'use dans 0:00 ».

**4. Le gain.** Le nombre est ce que le flocon donnait au plus dans les dix derniers pouls, sans dépasser la baisse du revenu. La ligne reste 30 s. En portrait, l'Économie n'existe pas : le carnet le dit.

**5. Les restes.** Un seul se nomme à la fois. Il se nomme trois pouls à sa naissance, puis tant qu'il touche ton corps. Quand un combat dit déjà « contre un reste d'Azur », il se tait ; l'anneau reste. Sa feuille le
dit aussi. **Trouvé en le rejouant** : presque toutes les usures de la graine 22 (2:33, 2:41, 2:52, 2:54, 2:59, 4:27) et trois de la graine 21 (5:02, 5:51, 5:56) viennent d'un reste gris, non d'Azur
vivante. Le joueur accusait Azur.

**6. La flèche.** Le champ 52 donne les pas que le cœur a devant lui, par les fonctions de sa marche (`coeur.js`, `cibleMigration`, `distancesCorps`, `pasDepuis`). La flèche passe par chaque cellule. Le mot (181 a, 183 d) :
« a faim » le Trésor vide et le corps sans gain, comme au carnet et sur la feuille (163 k, la même fonction `aFaim`) ; sinon « Peu de sucre arrive ici : ton cœur part vers ce qui te nourrit ». Au téléphone :
« Ton cœur part manger ». Avant son premier pas, à la deuxième faim de suite seulement (181 b) : « Peu de sucre arrive ici : ton cœur part dans 1 pouls ».

**Ajouté, et dit ici** parce que la décision ne le demandait pas : à 4:06 (graine 21), le gain tombe sans que le revenu baisse. Le joueur en a donné une fausse cause (« le cou est trop mince »). L'Économie dit
maintenant « Tes veines ont épaissi : Entretien − 3 S par pouls », ou « Ton corps a grandi de N cellules », selon ce que la trame en montre (champ 29). Une rupture contre un reste dit « usé par un reste d'Azur ».

## 3. Les critères

| Critère | Exigé | Avant | Ici | Commande |
|---|---|---|---|---|
| 172-1, les coups dont la cause était inconnue, fausse ou juste en partie, sur la vraie page | chacun a sa cause écrite | 0 sur 16 | **16 sur 16** à 1400 × 966 | § 4, une capture par coup |
| 172-2, le nombre « à toi » de ses treize coupes | écart ≤ 1 cellule | 31 dites pour 0 tuée, écart 5 | **0 dite pour 0 tuée, écart 0** | `node tools/sondes/apercu-172.mjs` ; essai `apercu-172` |
| 172-3, un trait par une cellule éclairée, refusé « Trop loin » | 0 sur 40 | rien n'était éclairé | **0 sur 40** | `node --test tests/lame-172.test.mjs` |
| 172-3, un trait accepté hors de la zone | 0 sur 40 | | **0 sur 40** | la même |
| Une partie enregistrée se rejoue au bit près | oui | | **oui** : ses deux parties, sans un écart ; les essais de rejeu passent | `node --test tests/apercu-172.test.mjs tests/tic.test.mjs` |
| Le fantôme tient son budget (8 ms par image) | tenu | 8,1 ms la plus longue image, 4 images | **8,2 ms, 9 images** (§ 5) | `node tools/sondes/apercu-172.mjs --budget 8 --fois 5` |
| Une image n'alloue rien de neuf | ≤ 96 octets par redessin | 88 | **93,5** | `node --test tests/ecran-allocations.test.mjs` |
| Sabotages de la tâche | tous pris | | 77 sur 77 avant 181 ; la série D (10) et les fichiers retouchés se rejouent avec la suite, 183 | `node tools/sondes/mutations-s2e.mjs <copie> --json` |
| Sabotages anciens dont le motif a bougé | tous pris | | **18 sur 18**, dont 2 après correction | les huit outils, `--seules=…` (§ 7) |
| Autres sabotages anciens dont le fichier et l'essai ont bougé | tous pris | | **126 sur 126** | quinze outils, `--seules=…` (§ 7) |
| `npm run verifier` | code 0 | | code 0, 261 fichiers | |
| Suite complète, CI | la dette nommée seule | | 51801012130 (04240e6a) : six échecs, la dette seule, sur 3 608 essais ; la tête d'après 183 se lira ici | « Vérification » |

Ses deux parties se rejouent sans un écart sur cette branche : les 800 relevés de cellules sont les mêmes. Aucune scène n'a dû être refaite depuis un instantané.

## 4. La vraie page

Chromium du conteneur, rendu logiciel, à 1400 × 966 et 390 × 844. Les ordres du joueur neuf sont rejoués par le journal de la page, tic par tic. Captures : `docs/v2/s1/captures/s1-2e/`.

**Les seize coups dont la cause était inconnue (12), fausse (1) ou juste en partie (3).** « g21 » est la graine 21. Le texte est celui que la page écrit à cet instant ; la console est restée sans erreur.

| Coup | Le joueur en disait | L'écran écrit maintenant | Capture |
|---|---|---|---|
| g21 1:08, le cœur bouge | « il suit ce qui me nourrit », sans savoir qu'il avait faim | « Peu de sucre arrive ici : ton cœur part vers ce qui te nourrit », la flèche suit le bras | g21-0108-coeur |
| g21 2:00, le cœur recule | « je ne sais pas » | le même mot ; la flèche montre le détour : elle descend d'abord le long du corps, puis tourne à droite. C'est le chemin qu'il fait ensuite (2:11 à 2:30) | g21-0200-coeur |
| g21 2:29, usure | « pas sûr que ce soient les miennes » | « 2 à toi s'usent contre Azur : 1 pouls » | g21-0229-usure |
| g21 2:38, usure | « l'écran ne dit pas à qui » | « 2 cellules d'Azur mordues par toi, la première tombe dans 1 pouls » : c'étaient celles d'Azur | g21-0238-usure |
| g21 2:42, le gain tombe | « je grandis trop loin de mon cœur ? » | « Ton flocon de départ est vide : − 12 S par pouls » ; le carnet ajoute « Pose un Appel sur un autre flocon. » | g21-0242-gain |
| g21 4:06, le gain tombe | « le cou est trop mince » (faux) | « Tes veines ont épaissi : Entretien − 3 S par pouls » | g21-0406-gain |
| g21 5:02, une cellule tombe | rien | « Ta cellule tombe dans 2 pouls contre un reste d'Azur » | g21-0502-tombe |
| g21 5:51, « s'use dans 0:00 » | « je ne sais pas ce qui s'use » | « Ton Appel s'use dans 0:10 : il n'avance plus » | g21-0551-epingle |
| g21 3:03 à 7:40, « à toi » dans ses coupes | « je ne sais pas pourquoi elles meurent là » | l'aperçu ne les compte plus. 6:33 : « 2 à toi · 13 à Azur » avant ; « 13 à Azur » maintenant, « Entretien : 1 S de moins · Pertes : 1 S de moins ». Confirmée : Azur 45 → 32, lui 288 → 289 | g21-0633-apercu |
| g22 1:01, le cœur bouge | comme 1:08 | comme 1:08 | g22-0101-coeur |
| g22 2:12, « 4 à toi » | « je ne sais pas » | « ton sucre ne change pas », aucune à toi. Confirmée : lui 131 → 131, Azur 58 → 56 | g22-0212-apercu |
| g22 2:54, usure, − 7 S | « ce bras mort est sans danger » | « 3 cellules à toi s'usent contre un reste d'Azur, la première tombe dans 1 pouls » | g22-0254-reste |
| g22 2:59, usure, − 9 S | « trop maigre pour me battre partout » | « 3 à toi contre un reste d'Azur : 1 pouls » et « Ton flocon de départ est vide : − 9 S par pouls » | g22-0259-gain |
| g22 4:27, une cellule tombe | « un filament gris, je crois » | « Ta cellule tombe dans 1 pouls contre un reste d'Azur » | g22-0427-filament |
| g22 4:42, le cœur recule | « je ne sais pas » | le même mot ; la flèche part à gauche, comme lui, puis revient à droite par l'autre côté du trou | g22-0442-coeur |
| g22 4:52, « 5 à toi » | « je ne sais pas » | « ton sucre ne change pas », aucune à toi. Confirmée : lui 206 → 205 (la cellule s'usait déjà), Azur 47 → 40 | g22-0452-apercu |

**Et cinq de plus.** Les deux faims qu'il n'avait pas vues (g21 5:23, g22 2:35) : « Peu de sucre arrive ici : ton cœur part dans 1 pouls ». Le combat de 5:56, qu'il croyait contre Azur : « 2 cellules à toi s'usent contre un
reste d'Azur ». La Lame armée à 6:33 : la zone éclairée. Son trait refusé à 4:31 : « Ta Morsure n'a pas encore pris : 5 s. La Lame reste armée. » Un autre de ses traits de 4:31 est vraiment hors de portée ; il se dit toujours « Trop loin ».

**Au téléphone** (390 × 844 ; tel-g21, tel-g22) : huit des seize coups regardés, les mêmes causes, en formes courtes. Les autres n'y ont pas été rejoués. Celle de 4:06 n'y serait pas écrite, car l'Économie n'y est pas (§ 8).

**Ce que les captures ont montré, et que les essais ne voyaient pas**, corrigé ici, chaque essai vu échouer d'abord (`captures-s2e`, huit essais, huit échecs) :

| Vu | Maintenant |
|---|---|
| Le mot du cœur écrit sur le mot « vide » du flocon | Aucun mot ne se pose dessus ; l'étiquette essaie l'autre côté de son chemin, une ligne plus loin, puis se dit plus court |
| « Reste d'Azur » sans rien qui montre lequel | Un anneau gris en tirets autour de lui |
| « Ton corps a grandi de 2 cellules : Entretien − 2 S » : peu croyable, et faux | La trame dit si ce sont les veines ou les cellules. Si elles n'expliquent pas la moitié de la hausse, rien ne se dit |
| « Rompu ici : usé au contact d'Azur » contre un reste gris | « usé par un reste d'Azur » |
| Au téléphone, « Tronc » et « Artère » par-dessus la cause | Le nom d'une structure cède à une cause ; sans place, il se cache |
| Un corps qui a grandi, écrit en rouge comme une alerte | En rouge, le flocon vide seulement |
| À 2:00, le nom « Tronc » posé sur la flèche du cœur | Un nom de structure s'écarte de la flèche, ou se cache |
| Au téléphone, la flèche du cœur passe sur le nombre d'un combat | Un mot prend une place hors de la flèche, quitte à couvrir le rond d'un flocon |

**La critique** (`design:design-critique`, `design:ux-copy`, une fois chacune). À la première seconde l'œil va au corps doré, puis au rouge du combat : c'est juste. Ce qui reste :

| Défaut qui reste | Gravité | Proposition |
|---|---|---|
| L'étiquette d'un combat des deux côtés fait 78 signes à 1400 × 966 | mineure | La couper en deux lignes |
| « il reste un trou… » et « d'abord » gardent leur minuscule | mineure | Avec T2b (défaut 11) |
| La bulle « Première fois » et son trait passent sur des étiquettes (déjà vrai avant) | moyenne | Avec S1-2c3, qui touche à la bulle |
| L'étiquette du cœur peut couvrir le rond d'un flocon quand il marche (g21, 2:00) | mineure | Accepté : la flèche compte plus que le rond pendant ces secondes |
| « 1 tombent » dans l'aperçu, avec une seule (déjà vrai avant) | mineure | « 1 tombe » |

Les captures portent encore les mots d'avant 181. Elles se refont une seule fois, avec 183, qui change aussi l'étiquette des épingles.

**Les mots.** `ux-copy` a gardé la forme « quoi, puis pourquoi ». « Appel » partout, jamais « jeton ». Tous les mots neufs passent par `insecable` et par le lexique (essais `lexique`, `textes-s2c2`).

## 5. Ce que ça coûte

| Mesure (médianes, sous charge) | Avant | Après |
|---|---|---|
| Aperçu d'une coupe : lancement | 1,9 ms | 1,7 ms |
| images de 8 ms qu'il demande | 4 | 9 |
| la plus longue image ; la pire de toutes | 8,1 ms ; 9,7 ms | 8,2 ms ; 11,2 ms |
| calcul total | 27,5 ms | 63,1 ms |
| Premier aperçu d'une partie | 35 à 85 ms | 35 à 85 ms |
| Écrire la zone de la Lame, par tic | | 85 µs (95 % : 130 µs) |
| Écrire le chemin du cœur, par tic | | 9 µs |
| La trame | 1 031 792 octets | 1 044 932 octets |

L'aperçu prend donc environ 0,15 s au lieu de 0,07 s à 60 images par seconde. Il ne fait pas sauter d'image : la partie est en pause, et l'image qui recopie la partie garde le temps de cette copie dans son budget.

**Une faute trouvée et corrigée ici.** L'essai J2-43 b demande qu'aucune fonction du tic ne soit recompilée après le tic 1 000. Mon premier code en cassait trois sur `contact` (tic 1 400) et une sur `duelMiroir` (tic 4 100) : il
lisait hors de la maille, et le premier cœur affamé arrivait tard. 791ec59a a réglé `contact`. La CI a montré que `duelMiroir` et `disque` cassaient encore ; 24800a92 les règle. Maintenant 0, 0 et 0
(`node tools/desopt.mjs --scene contact --tics 6000 --apres 1000`, puis `duelMiroir` et `disque`). Aucun résultat de la règle ne change.

## 6. Les essais

Neufs, tous vus en échec avant leur code : `apercu-172`, `lame-172`, `coeur-172`, `usures-172`, `gain-172`, `captures-s2e`, `mots-181`. Treize essais ajoutés pour des sabotages qui survivaient passent d'emblée
et échouent sous leur sabotage (P5, P10, P12, L4, L8, L16, G6, G11, G12, R3, R11, C1, C7). Aucun essai n'est retiré ni sauté.

Refondus, chacun avec sa forme d'avant et la décision en note : `fantome` (l'aperçu ne compte que la différence), les essais de la trame (53 champs au lieu de 51 : `trame`, `trame-format`, `trame-j2`, `trame-s1`,
`trame-acte2-i2`, `lecteur-trame`, `lecteur-trame-acte2`, `partie`, `perf-j2`, `ui-u1`, `vivres-s1`, `victoires-v1`, `autodigestion-acte2`), et les mots (`coeur-155`, `coeur-faim-163`, `coeur-azur-s1`, `etiquettes-155`,
`etiquettes-163`, `hud`, `lentilles`, `lentilles-j2`, `mots-164`, `ressenti-s1`, `aveux-s2c2`). `ordres-155` et `scriptes` donnent à leur scène de fabrique la zone de la Lame, que l'écran ne calcule plus. `coupe-etrangere` compare maintenant la zone écrite par la règle à son
jugement, et à un second calcul (§ 7) : l'écran n'a plus de copie à comparer. Pour 181 et 183 (d), huit fichiers encore : `apercu-172`, `coeur-155`, `coeur-172`, `coeur-faim-163`, `hud`, `lentilles`, `ressenti-s1`, `ui-u1`.

**Trois fautes de méthode, dites.** À 75da433c, `usures-172` était rouge : le code disait « Une d'Azur », l'essai « une d'Azur ». Corrigé à 18f80a86. Et je n'avais pas vu en local que six essais voisins lisaient la forme
d'avant (quatre d'`ordres-155`, un de `ressenti-s1`, un de `scriptes`) et que deux scènes ralentissaient : la CI de 8ebc3cc2 a montré huit échecs à moi. Tous corrigés (24800a92, 04240e6a).
Enfin 9880ba48 a déplacé une ligne que le sabotage E4 (s2c2) cherchait : son motif était perdu, et je n'avais relu que mon outil. La CI de 1c30d747 l'a montré ; 51349e4e le refait, il est pris.

## 7. Les sabotages

`tools/sondes/mutations-s2e.mjs`, 87 : la prévision (P, 12), la Lame (L, 16), à qui (U, 10), le gain (G, 12), les restes (R, 11), la flèche (C, 9), les captures (V, 7), les mots de 181 (D, 10). Relevé :
`docs/v2/s1/releves/s2e-mutations.jsonl`. À la première campagne, treize survivaient : treize essais ajoutés (§ 6), chacun rejoué. Les sabotages des fichiers retouchés depuis ont été rejoués sur le code final.

Mon code a récrit des lignes que huit outils plus anciens sabotaient. Leurs dix-huit motifs suivent, chacun garde son sabotage : D6a, D6c, D6d (155) ; F5, L2, L3, L7, L8, B4 (157) ; L5, L6 (160) ; E10 (162) ;
K5 (163b) ; E12 (164) ; X7 (s1d) ; M4, V6, V21 (s2c2). Au premier passage, deux survivaient, et c'était ma refonte :

- **D6c** (155, « un mur ne ferme plus la diagonale »). L'écran avait sa copie de la règle ; l'essai comparait les deux. Ils ont maintenant le même juge, et se trompent ensemble. L'essai J2-08 b ter compare donc aussi
  la zone à un second calcul, écrit sans la règle, cellule par cellule, sur 600 scènes au hasard (3a11c20c).
- **E10** (162, « mordues » sans Morsure). J'avais mis le sabotage du côté d'Azur, que son essai ne regarde pas. Il est revenu du tien ; l'autre côté est U10, neuf, dans `mutations-s2e`.

**Les voisins.** J'ai aussi rejoué les 126 sabotages anciens dont le fichier et l'essai ont tous deux été touchés par la tâche, sans que leur motif bouge : 126 pris (quinze outils : 155, 157, 159, 160, 162, 163a, 163b, 164,
s1a, s1d, s1f, i1, i2, i2b, s2c2). Pour 181, deux motifs de 157 suivent (F5, S6).

## 8. Écarts et non fait

- **La zone éclairée comprend le sol**, pas seulement les cellules d'Azur. Un trait est accepté dès qu'il passe par ton territoire ou près de ton corps. Si seules les cellules d'Azur s'éclairaient, dix de ses
  traits acceptés passeraient hors de la lumière, et 172-3 serait faux.
- **Le nombre du flocon vide est 12, pas 13** (graine 21). C'est ce que ce flocon donnait. 13 est la baisse du revenu, qui tient aussi à un autre flocon.
- **Le temps que tient un reste ne se dit jamais dans ses parties.** La trame ne le sait que pour les cellules qui s'usent au contact.
- **Les restes ne se nomment qu'à Premier contact** (et là où la donnée `conduite` vaut 1) : ailleurs la trame ne dit pas qu'une cellule est coupée de son cœur.
- **Au téléphone, « Tronc » et « Artère » se cachent** près du cœur pendant qu'il marche, faute de place.
- **Au téléphone, l'Économie n'est pas là.** Le carnet dit le flocon vide ; les veines qui épaississent ne se disent pas.

## 9. Les huit points, après la décision 181

**Faits ici.**

| Point | Décision | Ce qui est fait |
|---|---|---|
| 1 | 181 (a), 183 (d) | « a faim » au Trésor vide et sans gain ; sinon « Peu de sucre arrive ici : ton cœur part vers ce qui te nourrit », court « Ton cœur part manger » (majuscule gardée, comme toute étiquette) |
| 2 | 181 (b) | « il part dans N pouls » à partir de la deuxième faim de suite. La faim démentie un pouls plus tard (g21 4:24, g22 5:00) ne se dit plus |
| 7 | 181 (c) | « Entretien : 1 S de moins · Pertes : 1 S de moins ». J'ai ôté « effet : » devant une dépense, pour ne pas écrire « effet : Entretien : » |

**Renvoyés ou clos.** 3 (une coupe qui sauve des cellules) : T2b-3. 4 (le temps d'un reste) et 8 (la lentille Solidité) : T2b-4. 5 (les restes aux autres lieux) : T3, un lieu à la fois. 6 (la faim au carnet) : non, la carte la dit
au bon endroit. La bulle « Première fois » : S1-2c3, sinon S1-2d.

**Un mot corrigé, 183 (d).** 181 (a) disait « Plus rien à manger ici ». Je l'ai vérifié sur les quatre parties des joueurs neufs (13, 14, 21, 22) : la carte le disait pendant 102 pouls ; pendant 38, un flocon encore
garni (30 unités au moins), que le joueur mangeait, était à 3 cellules du cœur ou moins. Graine 22, de 3:29 à 4:41, il lui en restait environ 1 000 ; à 0:59, le flocon de départ, sous le cœur, était à moitié plein.
La faim de la règle ne regarde pas le flocon, mais le sucre qui reste dans la cellule du cœur. « Peu de sucre arrive ici » est vrai 100 pouls sur 102 ; les deux autres fois, le cœur vient de faire un pas et il est
juste au seuil (0,050 et 0,051 pour 0,05). Le premier compte donné au directeur, 34 sur 99, lisait la règle ; celui-ci lit la carte. À rejouer : `node tools/sondes/mot-coeur-183.mjs`.
