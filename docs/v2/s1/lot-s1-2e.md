# Tâche S1-2e du sprint S1 : les causes

Branche `claude/causes`, partie de la barre d'ordres (0686d939, puis abc4ca94, le rapport du cinquième joueur neuf). La tâche écrit la décision 172, point (c), ses six points, puis cinq décisions venues pendant
le travail : trois mots de 181, les huit corrections de 184 après une contre-épreuve, 183 (un Appel qui n'avance plus dit ce qui l'arrête) et 185 (la règle dit elle-même qu'une plaie arrête une pointe). Les
points (b) et (d) de 172 ne sont pas ici. **Aucune règle du monde ne change.** Toutes les mesures sont prises sous charge (4 cœurs partagés, `nice -n 19`).

**En bref.** Le joueur disait : « toujours des bras qui partent sans contrôle de ma part », « les appels ne marchent plus sans explication ». Le cinquième joueur neuf ne savait la vraie cause que de 12
des 28 coups qu'il a subis.

| Avant | Maintenant |
|---|---|
| Un Appel arrêté : « Ton Appel s'use dans 0:12 : il n'avance plus » | Dès cinq secondes sans avancer, la cause : « une plaie l'arrête encore 0:12 », « Azur lui barre le passage », « ce bras est coupé de ton cœur », « ce bras s'use contre Azur », « il attend du sucre » ; sa feuille dit quoi faire |
| L'aperçu d'une coupe comptait tout ce qui meurt dans le pouls, même loin de la lame : 31 cellules « à toi » annoncées, 0 tuée par la coupe | Il ne compte que ce que l'ordre change : 0 annoncée, 0 tuée. « Trancher · effet : Revenu + 3 ». Une dépense se dit en mots : « Entretien : 1 S de moins » |
| La Lame armée ne montrait rien : 19 traits sur 40 refusés « Trop loin » | La zone où un trait est accepté s'éclaire, écrite par la règle elle-même : « Passe par la lumière : tout ton trait coupe ». Sans Appel libre, le bouton dit « Lame chez toi » |
| « 2 usées, la première dans 1 pouls » | « 2 cellules à toi s'usent contre Azur, la première tombe dans 1 pouls » |
| Le flocon tombe à 0 S, le gain s'effondre, et rien ne relie les deux | « Ton flocon de départ est vide : − 12 S par pouls », à l'Économie et au carnet |
| Des cellules grises usaient ton corps sans un mot | « Reste d'Azur : il use encore ce qui le touche » quand tu y perds, « Reste d'Azur : coupé de son cœur » sinon ; un anneau gris montre lequel |
| La flèche du cœur, un trait droit, pointait à droite pendant qu'il reculait à gauche | Elle suit son chemin dans le corps. « Peu de sucre arrive ici : ton cœur part vers ce qui te nourrit » ; Trésor vide : « Ton cœur a faim : il part vers ce qui te nourrit » |

Les critères sont tenus (§ 3). **172-1 ne l'était pas quand je l'ai d'abord écrit** : j'annonçais seize coups sur seize, la contre-épreuve en a trouvé quatorze (`contre-s1-2e.md`). Deux des seize phrases étaient
fausses : « mordues par toi » avant que la Morsure ait pris (graine 21, 2:38), et « Entretien − 3 S » pour des veines qui n'en coûtaient que 2,2 (4:06). Les deux sont corrigées, les seize captures refaites.

## 1. Les commits

Chaque point : un commit d'essais vu échouer, puis un commit de code.

| Commits | Contenu |
|---|---|
| 477211e8, 0667bbd5 puis 381d28d7 ; 06916873 puis 551d534f | 172, point 1, la prévision et ses mots |
| 2e6bcffc puis 6c3996ba, e38a091b, ac0ca666, b451e069 | points 2 et 6, la Lame et la flèche : deux champs neufs dans la trame, 52 et 53 |
| 2910e227 puis 846069b2 ; 18f80a86 puis ee3d0e91 | points 3 et 5, à qui est ce qui s'use, les restes gris |
| b4f59c62 puis 18ec406d | point 4, le flocon vide et le gain |
| 791ec59a, 24800a92 | une faute à moi : trois fonctions ralentissaient le jeu après le tic 1 000 (§ 5) |
| c6e8bb88, eff4cb0b puis 75da433c ; 3c07fd8e puis 83baafd9 ; 32e86d69 puis 9880ba48 | ce que les captures ont montré (§ 4) |
| 5d748e56, 04240e6a ; 8ebc3cc2, 5ba4e758, 9bc73fc0, 868d3bee, d4f6468b, 1c30d747, 3a11c20c, 51349e4e | essais refondus ; sabotages, motifs anciens suivis, essais des survivants |
| 7910d6f7 puis 7ebe9643, a62abaaa ; 47e70747 ; 6d777bb9 puis ef60546c | décisions 181 (a, b, c) et 183 (d) |
| 99038913 ; 243359f9 puis 20aa71f9 ; dda10093 | la contre-épreuve versée ; décision 184 et ses 23 sabotages |
| a86b36e6 puis a251de88 ; faf2bb9c, 9bed02b6 puis a5be4725 ; 00ff8168 puis 9d2516b1 ; 8a58502c, bba5f9b9 | décision 183 et ses 33 sabotages |
| 23369adc puis 52ca73fd ; 7cf0bed3 ; 59922ac0 ; 02e48c7b | décision 185, un essai refondu, ses 6 sabotages, la sonde d'état, la sonde qui juge par la règle |
| 33e84483 | trois essais resserrés : trois sabotages leur survivaient |

## 2. Ce qui est fait, point par point

### La décision 172 (c)

**1. La prévision.** L'aperçu joue d'abord le pouls sans l'ordre (le témoin), repart de la partie, puis joue l'ordre. Il ne montre que la différence : morts, chutes, Revenu, Entretien, Pertes, Échanges, Humeur.
Un terme qui ne bouge pas ne s'écrit pas. Le revenu, les échanges et le total gardent leur signe ; l'Entretien et les Pertes se disent « 1 S de moins » ou « 1 S de plus » (181 c) ; si rien ne bouge, il dit « ton sucre ne change pas ». Une seconde Morsure ne se compte plus ce que la première prendra.

**2. La Lame.** Le champ 53 de la trame dit, cellule par cellule, où un trait est accepté. C'est le juge de la commande qui l'écrit (`coupe.js`, `caseAcceptee`) ; la copie de la règle que l'écran gardait
(`offre.js`) est retirée. La lumière montre où passer, **pas ce qui sera coupé** : un trait accepté coupe aussi tout ce qu'il traverse au-delà. Je l'avais appelée « la zone où elle coupe », c'était faux ; la ligne
d'aide le dit maintenant (184 e). Le long d'une Morsure posée depuis moins d'un pouls : « Ta Morsure n'a pas encore pris : 5 s ». Sans Appel libre, la case dit « Lame chez toi » avant qu'on l'arme.

**3. À qui.** Le combat dit combien sont à toi, combien à elle, contre qui, et quand la première tombe. L'épingle qui s'use dit laquelle et pourquoi ; plus jamais « s'use dans 0:00 ».

**4. Le gain.** Le nombre est ce que le flocon donnait au plus dans les dix derniers pouls, sans dépasser la baisse du revenu. La ligne reste 30 s. En portrait, l'Économie n'existe pas : le carnet le dit.

**5. Les restes.** Un seul se nomme à la fois. Il se nomme trois pouls à sa naissance, puis tant qu'il touche ton corps. Quand un combat dit déjà « contre un reste d'Azur », il se tait ; l'anneau reste. Sa feuille le
dit aussi. **Trouvé en le rejouant** : presque toutes les usures de la graine 22 et trois de la graine 21 viennent d'un reste gris, non d'Azur vivante. Le joueur accusait Azur.

**6. La flèche.** Le champ 52 donne les pas que le cœur a devant lui, par les fonctions de sa marche (`coeur.js`). La flèche passe par chaque cellule. Le mot (181 a, 183 d) : « a faim » le Trésor vide et le corps
sans gain ; sinon « Peu de sucre arrive ici : ton cœur part vers ce qui te nourrit », au téléphone « Ton cœur part manger ». Avant son premier pas, à la deuxième faim de suite seulement (181 b).

**Ajouté, et dit ici** parce que la décision ne le demandait pas : quand le gain tombe sans que le revenu baisse, l'Économie dit « Tes veines ont épaissi : Entretien − 2 S par pouls », ou « Ton corps a grandi de N
cellules », selon ce que la trame en montre (champ 29). Une rupture contre un reste dit « usé par un reste d'Azur ».

### La décision 184 : les huit points de la contre-épreuve

Ses propres scripts, rejoués sur les mêmes vingt-huit parties avant et après :

| Point | Ce que l'écran disait | Avant | Après |
|---|---|---|---|
| (a) | « mordues par toi » avant que la Morsure ait pris | 42 fausses sur 64 | **0** ; les 22 vraies restent |
| (b) | une Poussée : « ton sucre ne change pas » | 8 aperçus sur 64 | **0** : « Poussée · Trésor : 15 S de moins » |
| (c) | « contre Azur », quand un reste fait le plus gros de la force | 280 sur 1 988 | **134** ; et 8 fois l'inverse |
| (c) | la même faute, à une rupture | 2 sur 18 | 2 sur 18 : autant de cellules grises que de vives (50 % et 62 % de la force) |
| (d) | « Tes veines ont épaissi », nombre trop grand | 22 sur 22 | **0 sur 22** |
| (e) | la ligne d'aide de la Lame | rien sur ce qui est coupé | « Passe par la lumière : tout ton trait coupe · gratuit chez toi, 1 Appel chez une rivale » |
| (f) | un reste « use encore » et personne n'y perd | 432 sur 1 330 | **0** |
| (g) | octets alloués par un redessin en pleine mêlée | 16 700 (9 600 avant la tâche) | **6 849** ; une trame neuve : 29 300 (18 900 avant la tâche), puis **11 891** |
| (h) | un cœur repu qui marche, sans mot | muet | « Ton cœur part manger » |

(c) compte les cellules, comme la décision le demande ; la force n'est pas dans la trame. Il reste donc 134 combats où peu de cellules grises pèsent plus que beaucoup de vives.

### La décision 183 : un Appel qui n'avance plus dit ce qui l'arrête

`src/interface/arret.js` lit la trame seule. Il cherche six causes dans l'ordre de la décision : bras coupé, plaie, rivale, mur, usure, sucre. Une seule étiquette par épingle : le rang, « d'abord » et les cellules tenues
y entrent. La feuille ajoute quoi faire ; le carnet le dit une fois par Appel. Trois choses que la décision ne disait pas, venues des mesures :

- **Au contact, deux causes se relaient d'un tic à l'autre.** Un mot ne s'écrit que s'il est vrai à ce tic et le plus fréquent des huit dernières secondes. Sans cela, 429 arrêts sur 522 étaient justes au lot de réglage ; avec, 477.
- **Le compteur de la règle attend** sous une Poussée, ou derrière une épingle « d'abord ». L'écran compte donc lui-même le progrès du bras. Une épingle « en attente » dit aussi ce qui l'arrête.
- **Au téléphone, le mot n'avait pas toujours de place.** Dans la partie 13 du quatrième joueur neuf, celle qui a fait naître la décision, la plaie se cachait seize secondes de suite. La cause cherche maintenant une rangée de
  plus. Sur les quatre parties des joueurs neufs, à 390 × 844 : 36 causes cachées sur 754 avant, 1 après ; à 1400 × 966, aucune. Sur la vraie page, trois parties, une vue toutes les quatre secondes : 6 cachées sur 126 avant, 0 après.

### La décision 185 : la règle dit qu'une plaie arrête une pointe

Une pointe vise une seule cellule. Si elle est dans une plaie, rien ne pousse, même quand la voisine est libre. L'écran ne pouvait pas le deviner et disait « il attend du sucre » : 537 tics manqués sur 1 402. Le champ 53 porte
maintenant le bit 8, `PL_PLAIE`, écrit par `plaiesVisees` (`coupe.js`) avec le test même que `naissanceCicatrice` emploie. Les cercles du champ 28 ne donnent plus que le temps.

| Condition | Valeur | Commande |
|---|---|---|
| L'état du monde, identique à l'octet, tic par tic, sur dix parties | **oui** : quatre journaux de joueurs neufs (6 000 tics chacun), assaut, trancher et vivres graines 1 et 2 | `node tools/sondes/etat-identique.mjs <copie avant> <copie après>` |
| Aucune conduite ne le lit | oui : l'essai le cherche dans le code d'Azur et des automates ; l'état identique le confirme | `node --test tests/plaie-185.test.mjs` |
| Seulement sur les cellules du joueur | oui | le même essai |
| Rien n'est alloué par tic | aucun objet créé ; `alloc-s1` et `alloc-rares` passent (23 sur 23) | `node --test tests/alloc-s1.test.mjs tests/alloc-rares.test.mjs` |
| Coût d'un tic, médianes | 0,804 → 0,812 ms ; 0,773 → 0,770 ; 0,806 → 0,816 ; 0,744 → 0,752 ; 1,263 → 1,274 ; 0,898 → 0,909 : environ 1 % | la même sonde |
| Il dit ce que la règle fait | 1 394 des 1 402 tics ; le temps restant est juste 11 175 fois sur 11 369 | |

**Un seul essai a une trame qui bouge** : la zone de la Lame, dans `lame-172` (7cf0bed3), qui compte maintenant sans ce bit.

**`PL_BARRE` n'est pas posé.** Le plus gros écart restant est bien entre « Azur lui barre le passage » et « ce bras s'use contre Azur », mais ce n'est pas une erreur de lecture : au même tic, l'écran et la règle sont d'accord
135 847 fois sur 136 757, et « barre » n'est lu à tort que 14 fois. Ces deux causes se relaient au contact ; un bit de plus n'y changerait rien.

## 3. Les critères

| Critère | Exigé | Avant | Ici | Commande |
|---|---|---|---|---|
| 172-1, les coups dont la cause était inconnue, fausse ou juste en partie, sur la vraie page | chacun a sa cause écrite | 0 sur 16 ; 14 à la contre-épreuve | **16 sur 16** à 1400 × 966 | § 4, une capture par coup |
| 172-2, le nombre « à toi » de ses treize coupes | écart ≤ 1 cellule | 31 dites pour 0 tuée, écart 5 | **0 dite pour 0 tuée, écart 0** | `node tools/sondes/apercu-172.mjs` ; essai `apercu-172` |
| 172-3, un trait par une cellule éclairée, refusé « Trop loin » | 0 sur 40 | rien n'était éclairé | **0 sur 40** | `node --test tests/lame-172.test.mjs` |
| 172-3, un trait accepté hors de la zone | 0 sur 40 | | **0 sur 40** | la même |
| 183-1, la cause écrite est celle de la règle | 9 arrêts de dix secondes sur 10 | | **346 sur 371, 93,3 %** | `node tools/sondes/arret-183.mjs <plan> 51-60` |
| 183-2, « plaie », « barre », « coupé », « mur » quand ce n'est pas vrai | jamais | | **0 faux sur 468** mots, au tic où ils s'écrivent (à lire avec le § 8) | la même |
| 183-3, plus d'une étiquette par épingle ; une cause de moins d'un pouls | jamais | | **0 ; 0 sur 469** | la même ; `node --test tests/arret-183.test.mjs` |
| Une partie enregistrée se rejoue au bit près | oui | | **oui** : ses deux parties, sans un écart ; les essais de rejeu passent | `node --test tests/apercu-172.test.mjs tests/tic.test.mjs` |
| Le fantôme tient son budget (8 ms par image) | tenu | 8,1 ms la plus longue image, 4 images | **8,1 à 8,4 ms, 8 à 9 images** (§ 5) | `node tools/sondes/apercu-172.mjs --budget 8 --fois 5` |
| Un redessin sans combat (l'Éveil) | ≤ 96 octets | 88 | tenu | `node --test tests/ecran-allocations.test.mjs` |
| Un redessin en pleine mêlée | pas plus qu'avant, 9 600 | 9 600 | **6 849** | le même essai |
| Sabotages de la tâche | tous pris | | **149 sur 149**, dont 3 après un essai resserré | `node tools/sondes/mutations-s2e.mjs <copie> --json` |
| Sabotages anciens dont le motif a bougé, et leurs voisins | tous pris | | **53 sur 53** : les 14 motifs que 184 et 183 ont déplacés et leurs voisins ; avant elles, 18 sur 18 et 126 sur 126 | § 7 |
| `npm run verifier` | code 0 | | code 0, 262 fichiers | |
| Suite complète, CI | la dette nommée seule | | 7160b68a, tout le code et tous les essais (51846166964) : **la dette seule, six échecs sur 3 659 essais**. Le commit d'après ne change que ce rapport, le registre et le relevé des sabotages ; sa suite est au compte rendu | « Vérification » |

**Le jugement de 183-1.** Fait une seule fois, sur les graines 51 à 60 des trois plans, que je n'avais pas lues, code gelé à 02e48c7b. La vérité est la règle (185 d). La sonde du directeur, à vol d'oiseau, est donnée à côté.
Relevé, une ligne par partie : `docs/v2/s1/releves/arret-183.jsonl`.
La sonde lit la cause que l'écran a retenue, pas l'étiquette posée ; sa place est mesurée à part (§ 2) : 1 cause cachée sur 754 au téléphone, 0 à 1400 × 966.

| Plan | Par la règle | À vol d'oiseau |
|---|---|---|
| assaut | 132 sur 143, 92,3 % | 104 sur 143 |
| trancher | **43 sur 50, 86,0 %** : ce plan seul est sous la borne | 38 sur 50 |
| vivres | 171 sur 178, 96,1 % | 162 sur 178 |
| ensemble | **346 sur 371, 93,3 %** | 304 sur 371, 81,9 % |

Causes jugées : sucre 120, rivale 111, coupe 75, usure 59, plaie 6, mur 0. La plaie est rare dans ces plans, moins chez les joueurs neufs. Déjà lus en écrivant le code, donc sans valeur de
jugement : graines 41 à 50, 394 sur 432 (91,2 % ; 391 avant le bit ; à vol d'oiseau 361 sur 430) ; journaux 13, 14, 21 et 22, 50 sur 57 (87,7 % ; 48 avant le bit), 0 mot faux sur 78. Les journaux du joueur neuf de T2a
serviront de second jugement.

**Pourquoi les deux sondes diffèrent.** Quand celle du directeur dit qu'une cellule est libre et la mienne non, sur 1 848 tics : 1 126 fois c'est une diagonale dont Azur tient un coin, que la règle ferme ; 603 fois une autre tête
du corps est plus près par le chemin (« un mur » à vol d'oiseau) ; 119 fois la place est libre, mais une autre tête est plus près.

## 4. La vraie page

Chromium du conteneur, rendu logiciel, à 1400 × 966 et 390 × 844. Les ordres des joueurs neufs sont rejoués par le journal de la page, tic par tic. Captures : `docs/v2/s1/captures/s1-2e/`, **toutes refaites avec les mots
d'aujourd'hui**. Console sans erreur. Un ordre donné et confirmé : la coupe de 6:33, Azur 45 → 32, le joueur 288 → 289.

**Les seize coups dont la cause était inconnue (12), fausse (1) ou juste en partie (3).** « g21 » est la graine 21.

| Coup | Le joueur en disait | L'écran écrit maintenant | Capture |
|---|---|---|---|
| g21 1:08, le cœur bouge | « il suit ce qui me nourrit », sans savoir qu'il avait faim | « Peu de sucre arrive ici : ton cœur part vers ce qui te nourrit », la flèche suit le bras | g21-0108-coeur |
| g21 2:00, le cœur recule | « je ne sais pas » | le même mot ; la flèche montre le détour, celui qu'il fait ensuite (2:11 à 2:30) | g21-0200-coeur |
| g21 2:29, usure | « pas sûr que ce soient les miennes » | « 2 à toi s'usent contre Azur : 1 pouls » | g21-0229-usure |
| g21 2:38, usure | « l'écran ne dit pas à qui » | « 2 cellules d'Azur s'usent contre toi, la première tombe dans 1 pouls » (avant 184 : « mordues par toi », faux) | g21-0238-usure |
| g21 2:42, le gain tombe | « je grandis trop loin de mon cœur ? » | « Ton flocon de départ est vide : − 12 S par pouls » ; « Ton Appel s'use dans 0:15 : il attend du sucre » ; « Une cellule d'Azur mordue par toi tombe dans 1 pouls », vrai cette fois | g21-0242-gain |
| g21 4:06, le gain tombe | « le cou est trop mince » (faux) | « Tes veines ont épaissi : Entretien − 2 S par pouls » (avant 184 : − 3 S, faux) ; « 1 · d'abord · ce bras est coupé de ton cœur » | g21-0406-gain |
| g21 5:02, une cellule tombe | rien | « Ta cellule tombe dans 2 pouls contre un reste d'Azur » | g21-0502-tombe |
| g21 5:51, « s'use dans 0:00 » | « je ne sais pas ce qui s'use » | « Ce bras s'use contre un reste d'Azur », en alerte | g21-0551-epingle |
| g21 3:03 à 7:40, « à toi » dans ses coupes | « je ne sais pas pourquoi elles meurent là » | l'aperçu ne les compte plus. 6:33 : « 2 à toi · 13 à Azur » avant ; « 13 à Azur » maintenant | g21-0633-apercu |
| g22 1:01, le cœur bouge | comme 1:08 | comme 1:08 | g22-0101-coeur |
| g22 2:12, « 4 à toi » | « je ne sais pas » | « ton sucre ne change pas », aucune à toi. Confirmée : lui 131 → 131, Azur 58 → 56 | g22-0212-apercu |
| g22 2:54, usure, − 7 S | « ce bras mort est sans danger » | « 3 cellules à toi s'usent contre un reste d'Azur, la première tombe dans 1 pouls » ; « 1 · ce bras s'use contre un reste d'Azur » | g22-0254-reste |
| g22 2:59, usure, − 9 S | « trop maigre pour me battre partout » | « 3 à toi contre un reste d'Azur : 1 pouls » et « Ton flocon de départ est vide : − 9 S par pouls » | g22-0259-gain |
| g22 4:27, une cellule tombe | « un filament gris, je crois » | « Ta cellule tombe dans 1 pouls contre un reste d'Azur » | g22-0427-filament |
| g22 4:42, le cœur recule | « je ne sais pas » | le même mot ; la flèche montre par où il passe | g22-0442-coeur |
| g22 4:52, « 5 à toi » | « je ne sais pas » | « ton sucre ne change pas », aucune à toi. Confirmée : lui 206 → 205 (la cellule s'usait déjà), Azur 47 → 40 | g22-0452-apercu |

**Pour 183**, la partie 13 du quatrième joueur neuf :

| Moment | L'écran écrit | Capture |
|---|---|---|
| 2:40, l'épingle derrière une coupe | « 1 · d'abord · ce bras est coupé de ton cœur » | d13-0240-coupe |
| 3:50, l'Appel de 3:12 devant la plaie | « 1 · d'abord · une plaie l'arrête encore 0:24 » | d13-0350-plaie |
| 4:05 | « Ton Appel s'use dans 0:15 : une plaie l'arrête encore 0:09 » et « d'abord · Azur lui barre le passage » | d13-0405-rivale |
| 4:10, la feuille de l'épingle ouverte | « Une plaie l'arrête encore 0:04. Rien ne pousse sur une plaie fraîche. Attends, ou appelle d'un autre côté. » | d13-0410-feuille |

**Et cinq de plus.** Les deux faims qu'il n'avait pas vues (g21 5:23, g22 2:35). Le combat de 5:56, qu'il croyait contre Azur. La Lame armée à 6:33. Son trait refusé à 4:31 : « Ta Morsure n'a pas encore pris : 5 s. La Lame reste armée. »

**Au téléphone** (tel-g21, tel-g22, tel-d13) : huit des seize coups et trois moments de 183 regardés, les mêmes causes, en formes courtes. Celle de 4:06 n'y serait pas écrite, car l'Économie n'y est pas (§ 8).

**Ce que les captures ont montré, et que les essais ne voyaient pas**, corrigé ici, chaque essai vu échouer d'abord (`captures-s2e`, neuf essais) :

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
| Au téléphone, la plaie qui arrête un Appel n'était écrite nulle part sur la carte | La cause cherche une rangée de plus (§ 2, 183) |

**La critique** (`design:design-critique`, `design:ux-copy`, une fois chacune). À la première seconde l'œil va au corps doré, puis au rouge du combat : c'est juste. Ce qui reste :

| Défaut qui reste | Gravité | Proposition |
|---|---|---|
| « Ton Appel s'use dans 0:15 : ce bras s'use contre un reste d'Azur » : deux fois « s'use », pour deux choses, l'Appel qui se perd et les cellules qui meurent | moyenne | Au directeur : un autre verbe pour l'Appel, « Ton Appel se perd dans 0:15 » |
| La bulle « Première fois » et son trait passent sur des étiquettes (déjà vrai avant) | moyenne | Avec S1-2c3, qui touche à la bulle |
| L'étiquette d'un combat des deux côtés fait 78 signes à 1400 × 966 | mineure | La couper en deux lignes |
| Près du cœur d'Azur, une étiquette d'épingle peut toucher l'anneau bleu ou l'épingle voisine (d13 3:50, g21 5:51) | mineure | Accepté : le mot se lit |
| « il reste un trou… » et « d'abord » gardent leur minuscule | mineure | Avec T2b (défaut 11) |
| « 1 tombent » dans l'aperçu, avec une seule (déjà vrai avant) | mineure | « 1 tombe » |

**Les mots.** `ux-copy` a gardé la forme « quoi, puis pourquoi ». « Appel » partout, jamais « jeton ». Tous les mots neufs passent par `insecable` et par le lexique (essais `lexique`, `textes-s2c2`). Pour 183, les mots sont ceux du
directeur, avec trois formes à moi : « contre un reste d'Azur » quand c'est lui, « elle » pour une Route, et à l'étroit « S'use dans 0:12 : … », puis la cause seule.

## 5. Ce que ça coûte

| Mesure (médianes, sous charge) | Avant | Après |
|---|---|---|
| Aperçu d'une coupe : lancement | 1,9 ms | 1,7 à 2,2 ms |
| images de 8 ms qu'il demande | 4 | 8 à 9 |
| la plus longue image ; la pire de toutes | 8,1 ms ; 9,7 ms | 8,1 à 8,4 ms ; 8,7 à 11,2 ms |
| calcul total | 27,5 ms | 61 à 70 ms |
| Premier aperçu d'une partie | 35 à 85 ms | 35 à 85 ms |
| Écrire la zone de la Lame, par tic | | 85 µs (95 % : 130 µs) |
| Écrire le chemin du cœur, par tic | | 9 µs |
| Chercher ce qui arrête les Appels, par trame, à l'écran | | 60 à 80 µs (99 % : 300 à 600 µs) |
| La trame | 1 031 792 octets | 1 044 932 octets ; le bit de 185 n'en ajoute pas |

L'aperçu prend donc environ 0,15 s au lieu de 0,07 s à 60 images par seconde. Il ne fait pas sauter d'image : la partie est en pause, et l'image qui recopie la partie garde le temps de cette copie dans son budget.

**Les allocations.** J'avais écrit « une image n'alloue rien de neuf : 93,5 octets ». Ce nombre est celui de l'Éveil, sans rivale ni combat. En pleine mêlée, mon premier code allouait 16 700 octets par redessin contre 9 600 avant la
tâche. La pose et le tracé reprennent maintenant leurs brouillons : 6 849. La fenêtre de cette mêlée est dans `ecran-allocations`.

**Une faute trouvée et corrigée ici.** L'essai J2-43 b demande qu'aucune fonction du tic ne soit recompilée après le tic 1 000. Mon premier code en cassait trois sur `contact` et une sur `duelMiroir` : il lisait hors de la maille, et le
premier cœur affamé arrivait tard. 791ec59a et 24800a92 les règlent. Maintenant 0, 0 et 0, le bit de 185 compris (`node tools/desopt.mjs --scene contact --tics 6000 --apres 1000`, puis `duelMiroir` et `disque`).

## 6. Les essais

Neufs, tous vus en échec avant leur code : `apercu-172`, `lame-172`, `coeur-172`, `usures-172`, `gain-172`, `captures-s2e`, `mots-181`, `causes-184`, `arret-183`, `plaie-185`. **Pour deux commits, l'échec ne valait rien** : à 2e6bcffc
et b4f59c62, plusieurs essais tombaient sur un import qui n'existait pas encore, pas sur leur affirmation. Ce sont les sabotages qui les prouvent. Pour 184, 183 et 185, chaque échec est sur l'affirmation : 21, puis 13, 2, 1, 5 et 1.
Les essais ajoutés pour des sabotages qui survivaient passent d'emblée et échouent sous leur sabotage. Aucun essai n'est retiré ni sauté.

Refondus, chacun avec sa forme d'avant et la décision en note :
- **172** : `fantome` (l'aperçu ne compte que la différence) ; les essais de la trame (53 champs au lieu de 51 : `trame`, `trame-format`, `trame-j2`, `trame-s1`, `trame-acte2-i2`, `lecteur-trame`, `lecteur-trame-acte2`, `partie`,
  `perf-j2`, `ui-u1`, `vivres-s1`, `victoires-v1`, `autodigestion-acte2`) ; les mots (`coeur-155`, `coeur-faim-163`, `coeur-azur-s1`, `etiquettes-155`, `etiquettes-163`, `hud`, `lentilles`, `lentilles-j2`, `mots-164`, `ressenti-s1`,
  `aveux-s2c2`) ; `ordres-155` et `scriptes`, dont la scène de fabrique reçoit la zone de la Lame ; `coupe-etrangere`, qui compare la zone écrite par la règle à un second calcul.
- **181 et 183 (d)** : `apercu-172`, `coeur-155`, `coeur-172`, `coeur-faim-163`, `hud`, `lentilles`, `ressenti-s1`, `ui-u1`.
- **184** : `usures-172`, `gain-172`, `coeur-azur-s1`, `ui-u1`, `captures-s2e` : onze essais qui demandaient une phrase fausse, ou la supposaient.
- **183** : S1-09 (`ressenti-s1`) et 172 (c) 3 (`usures-172`) : la cause remplace « il n'avance plus ».
- **185** : la zone de la Lame (`lame-172`), seul essai dont la trame bouge ; trois scènes d'`arret-183` où la plaie se dit par le bit, plus par le cercle.

**Fautes de méthode, dites.** À 75da433c, `usures-172` était rouge : corrigé à 18f80a86. Je n'avais pas vu en local que six essais voisins lisaient la forme d'avant et que deux scènes ralentissaient : la CI de 8ebc3cc2 a montré huit échecs
à moi, tous corrigés. 9880ba48 a perdu le motif d'un sabotage ancien ; depuis, je relis les 58 outils après chaque déplacement de code.

## 7. Les sabotages

`tools/sondes/mutations-s2e.mjs`, 149 : la prévision (P, 12), la Lame (L, 16), à qui (U, 10), le gain (G, 12), les restes (R, 11), la flèche (C, 9), les captures (V, 7), 181 (D, 10), 184 (E, 23), 183 (F, 33), 185 (H, 6). Relevé :
`docs/v2/s1/releves/s2e-mutations.jsonl`. À la première campagne (172), treize survivaient : treize essais ajoutés. À celle-ci, jouée sur 02e48c7b, 145 sur
148 étaient pris ; trois survivaient, et mes essais étaient trop lâches :

- **F14** (« une cellule morte de l'autre côté du corps use ce bras »). La scène disait déjà l'Appel arrêté à la trame d'avant ; « il attend du sucre », tenu un pouls, cachait la faute.
- **E4** (« le bras d'une Morsure d'Azur est tracé depuis ton corps »). La Morsure visait la cellule même qui s'usait : les deux bras s'y confondaient. Elle vise maintenant quinze cellules plus loin.
- **E6** (« autant de grises que de vives : un reste »). Trois voisines ne font jamais une égalité. La scène en a deux.

33e84483 resserre les trois essais ; les trois sabotages, et F33 qui garde la rangée de plus, sont pris.

Mon code a récrit des lignes que des outils plus anciens sabotaient. Leurs motifs suivent, chacun garde son sabotage. Pour 172 et 181 : D6a, D6c, D6d (155) ; F5, L2, L3, L7, L8, B4, S6 (157) ; L5, L6 (160) ; E10 (162) ; K5 (163b) ; E12 (164) ;
X7 (s1d) ; E4, M4, V6, V21 (s2c2). Pour 184 et 183 : D4e, H1 (155) ; N1, N2 (157) ; E10, E11 (162) ; B1, D4, E12 (164) ; T8, T9 (s1e) ; E4 (s2c1) ; E4, E5 (s2c2). Les 14 de la seconde liste et leurs 42 voisins (155, 159, 162, s1d ; trois sont dans les deux) ont été rejoués sur le code final : 53 pris sur 53. Deux fois, la faute était ma refonte :

- **D6c** (155, « un mur ne ferme plus la diagonale »). L'écran avait sa copie de la règle ; l'essai comparait les deux. Ils ont maintenant le même juge, et se trompent ensemble. L'essai J2-08 b ter compare donc aussi
  la zone à un second calcul, écrit sans la règle, cellule par cellule, sur 600 scènes au hasard (3a11c20c).
- **E10** (162, « mordues » sans Morsure). J'avais mis le sabotage du côté d'Azur, que son essai ne regarde pas. Il est revenu du tien ; l'autre côté est U10, neuf, dans `mutations-s2e`.

## 8. Écarts, limites et non fait

**Sur 183.**
- **Un mot tient un pouls, et peut devenir faux avant la fin.** Au tic où il s'écrit, il est toujours vrai. Pendant qu'il tient : « Azur lui barre le passage » est faux 2 369 tics sur 9 892, « ce bras s'use » 163 sur 6 693, « coupé » 236 sur
  7 744, la plaie 39 sur 567, le sucre 67 sur 15 838. Relu au lot de réglage : dans ces tics, une cellule vient de se libérer devant le bras, qui s'use toujours contre Azur ; le dernier tic exactement vrai est à 1,3 s (médiane), 5,9 s au plus. C'est le prix de
  « elle tient au moins un pouls ».
- **« Un mur l'arrête » ne se dira presque jamais** : par le chemin de la règle, un mur se contourne. Les 34 Appels « un mur » du premier compte étaient à vol d'oiseau.
- **Trancher est à 86 %**, sous la borne, sur 50 arrêts.
- **Après une partie rechargée**, un Appel qui attend derrière une épingle « d'abord » met cinq secondes à redire sa cause : l'écran recompte.
- Le carnet ne dit que la première cause d'un Appel, une fois, sans le remède. Tenir, Relier et la Morsure gardent leurs mots. « Il n'avance plus » reste quand le bras est arrivé.
- Quand la place manque, l'étiquette perd d'abord « s'use dans 0:12 », jamais la cause ; elle se cache plutôt que de couvrir la flèche du cœur.
- « Rien n'y mène », au carnet quand un Appel s'use, peut être faux si une rivale ou une plaie l'arrêtait (`ligneUsure`, déjà vrai avant). Proposition : y dire la cause.

**Sur 184.**
- « Contre Azur » reste faux 134 fois sur 1 988, et 2 ruptures sur 18 : on compte les cellules, pas leur force.
- La ligne d'aide de la Lame ne change que quand une cellule d'Azur est éclairée ; sinon elle garde le geste et son prix.
- La rupture « par une Morsure » vient de la règle, qui regarde à 6 cellules : elle n'a pas changé.
- Deux sabotages de la contre-épreuve sur dix ne sont pas couverts : le bord non figé du témoin, dans un mode que la page n'emploie pas, et la Morsure qui mord à 18 cellules, dont le code n'existe plus.
- « Ta Morsure n'a pas encore pris : 5 s » : la contre-épreuve a vu 2 traits sur 38 encore refusés au bout de ce temps.
- **Soixante baisses du gain sur 103 n'ont pas de cause écrite**, dont 33 pertes au combat et 15 flocons qui donnent moins sans être vides : T2b-3, a dit le directeur. Un flocon vide se dit six secondes après la chute.

**Sur 172.**
- **La zone éclairée comprend le sol**, pas seulement les cellules d'Azur : si seules celles-ci s'éclairaient, dix de ses traits acceptés passeraient hors de la lumière, et 172-3 serait faux.
- **Le nombre du flocon vide est 12, pas 13** (graine 21) : c'est ce que ce flocon donnait. 13 est la baisse du revenu, qui tient aussi à un autre flocon.
- **Le temps que tient un reste ne se dit jamais dans ses parties** : la trame ne le sait que pour les cellules qui s'usent au contact.
- **Les restes ne se nomment qu'à Premier contact** (et là où la donnée `conduite` vaut 1).
- **Au téléphone**, « Tronc » et « Artère » se cachent près du cœur pendant qu'il marche ; l'Économie n'y est pas, donc les veines qui épaississent ne s'y disent pas.

## 9. Ce qui va au directeur

1. **« S'use » dit deux choses** dans la même étiquette (§ 4). Je propose « Ton Appel se perd dans 0:15 : ce bras s'use contre un reste d'Azur ».
2. **« Un mur l'arrête »** : la cause est écrite et essayée, mais ne sert presque jamais. La garder ou l'ôter.
3. **« Rien n'y mène »** au carnet : le remplacer par la cause, si elle est connue (§ 8).
4. **Second jugement de 183-1** : les journaux du joueur neuf de T2a, par `node tools/sondes/arret-183.mjs <journal.json> <graine>-<graine>`.
5. Déjà renvoyés par 181 et 184 : une coupe qui sauve des cellules et les baisses sans cause (T2b-3) ; le temps d'un reste et la lentille Solidité (T2b-4) ; les restes aux autres lieux (T3) ; la bulle « Première fois » (S1-2c3).

**Les huit points d'avant 181**, pour mémoire : 1, 2 et 7 faits (181 a, b, c) ; 3, 4, 5 et 8 renvoyés ; 6 clos (la carte dit la faim au bon endroit). **183 (d)** : 181 (a) disait « Plus rien à manger ici », faux 38 pouls sur 102 (un flocon encore
garni, que le joueur mangeait, à 3 cellules du cœur ou moins) ; la faim de la règle ne lit pas le flocon, mais le sucre qui reste dans la cellule du cœur. « Peu de sucre arrive ici » est vrai 100 pouls sur 102. À rejouer : `node tools/sondes/mot-coeur-183.mjs`.
