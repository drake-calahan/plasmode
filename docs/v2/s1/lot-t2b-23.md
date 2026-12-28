# Lot T2b-23 : la merci tient parole, et l'horloge ne la vole pas (décisions 260 d, 262, 265 et 274, cahier du J3)

Deux joueurs neufs ont gagné Premier contact sans tout comprendre de leur victoire. L'un pressait le cœur d'Azur et lisait « À ta merci dans 4 s » ; il est mort dans la seconde, sans « Dévorer ou épargner ? ». Ce lot fait deux règles, mesurées à part, et ce que l'écran en dit. Une troisième les complète (274, § 6) : pendant sa merci, son cœur ne meurt que de ton choix.

Les parties : dix-huit joueurs de plan, graines 501 à 600, 1 800 parties, au lieu de T2b-2.

**Deux mesures, deux tables.** Celles des § 1 et § 2 (c2914b36) ont été jouées sur les règles seules, sans les phrases neuves du panneau : elles ne disent rien de l'écran. Celles du § 5 sont jouées sur l'état réuni avec v2, le panneau compris. Ce sont elles qui comptent.

## 1. Un cœur que ta pression va tuer se rend (décision 260 d)

- **La règle.** Au pas où ta pression tuerait un cœur d'une rivale, il ne meurt pas : il est à ta merci tout de suite, avant les six pas. Tant qu'il l'est, le contact ne l'use plus ; depuis 274, rien d'autre non plus (§ 6). Le tien meurt comme avant.
- **Où.** Là où tu peux choisir : Traiter ouvert, un acte permis. Ailleurs, il meurt comme avant.
- **Deux cœurs.** En presser un à mort ouvre la merci, et ton choix gagne le lieu, comme pour un cœur affamé (262 a).

| 1 800 parties, règle seule | avant | avec la règle |
|---|---|---|
| parties changées | | 46 |
| gagnées | 671 | 676 |
| victoires devenues défaites | | 0 |
| défaites devenues victoires | | 5 |
| gagnées sans « Dévorer ou épargner ? » | 16 | 0 |

- Les cinq : `complet5SansPrise` 525, 552 et 589, `raid` 529 et 542. Le joueur tuait un cœur ; la partie continuait sur l'autre, et se perdait.
- Relevé : `releves/t2b-23-parties.jsonl`, les 46 parties, avant et après.
- Un journal d'avant change : la campagne de graine 1, à sa dernière seconde seulement ; même issue, même tic. Il est réenregistré.

## 2. À 0:00, une merci ouverte retient la fin du lieu (décision 262)

- **La règle.** À 0:00, si le cœur de la rivale est à ta merci et que tu peux choisir, le lieu ne finit pas. Tu réponds : gagné au tic même. La merci se referme, ou ce cœur meurt : perdu aussitôt. Une merci ouverte après 0:00 ne retient rien : 18 s de plus au plus.
- **Partout où la réponse gagne** : toute rivale visée, tout lieu daté. La lampe et les autres objectifs finissent comme avant.
- **Ce qui la referme.** Ta merci dure 18 s, que tu presses ou non (§ 3.14 du modèle ; le cahier est corrigé, 265) ; seule celle d'une rivale sur ton cœur tombe sans pression. La carte dit donc : « À 0:00, Azur était à ta merci, mais la merci s'est refermée avant ta réponse. »
- **Ce qui ne change pas.** Mourir pendant ces secondes, plus de cellule ou plus de cœur, perd toujours (265).
- **Une chose trouvée en chemin.** Le lieu ne regardait ta victoire qu'une fois par seconde. Une réponse donnée dans la dernière se perdait donc aussi. Elle gagne maintenant.

| 1 800 parties, règles seules, contre la première | avant | avec la règle | borne |
|---|---|---|---|
| parties changées | | 27 | celles où une merci est ouverte à 0:00 |
| défaites avec une merci ouverte à 0:00 | 27 | 0 | 0 |
| les autres parties, octet pour octet | | 1 773 sur 1 773 | toutes |
| gagnées | 676 | 703 | |
| victoires devenues défaites | | 0 | 0 |
| attendre ; attendre trois Appels | 2 ; 6 sur 100 | 2 ; 6 | 10 |
| `vivres`, `trancher`, `assaut`, seuls | 31, 15, 26 | 31, 16, 27 | 60 |
| `trancher` et `assaut` qui suivent l'écran | 27, 43 | 29, 43 | 60 |
| `complet5`, qui sait jouer | 91 | 94 | 80 au moins |

Aucune borne ne casse. Les 27 mercis s'étaient ouvertes entre 0:05 et 0:00, et les plans répondent dans la seconde. Relevé : `releves/t2b-23-parties.jsonl`, seconde partie.

## 3. Ce que l'écran dit

| | avant | maintenant |
|---|---|---|
| le compte à rebours | toujours les pas qui manquent à six | la plus proche des deux fins : six pas, ou sa cellule qui cède |
| l'Objectif | « ou tue toutes ses cellules (reste 47, dont 12 visibles) » | les deux voies, chacune avec son état : « Son cœur mange sur 2 flocons. » ; « ou presse son cœur, 6 s : tu ne le touches pas. » |
| son dernier flocon, quand il la mène à 0:00 | « Il ne lui reste qu'un flocon. », et « Elle a de quoi manger jusqu'à 0:00. » à la place de l'autre voie | « Il ne lui reste qu'un flocon, il durera. » ; au téléphone, « Azur : plus qu'un flocon, il durera » (§ 5) |
| la plaie d'une coupe | rien ; un bras s'y arrêtait sans raison | son sol haché, avec sa durée : « Plaie fermée dans 10 s » |
| la carte de fin | tes parades comptées parmi tes coupes, ta Morsure tue | « Tes 4 coupes ont tué 21 cellules d'Azur. (…) Ta Morsure a tué 5 cellules. Tu as aussi paré 3 coupes d'Azur. » ; et si c'est ta pression : « Le cœur d'Azur a cédé à la pression de ta Morsure : à ta merci, tu l'as épargnée. » |
| à 0:00, une merci ouverte | « Temps restant 0:00 », « À 0:00, le lieu est perdu. » | « Temps écoulé : ta réponse décide » ; « perdu » n'est écrit nulle part. Juste avant : « À 0:00, ta réponse décide. » |

- **La feuille « Dévorer ou épargner ? » se retrouve toujours.** Échap, sa croix, un toucher dehors ou la Lame la ferment ; le panneau « Azur à ta merci › » la rouvre d'un toucher. Il disait « Choisis » et ne répondait pas au doigt. Le corps d'Azur y mène aussi, comme avant.
- **Elle n'est plus couverte.** Au téléphone couché (823 × 412), ce panneau cachait [Dévorer], son titre et la moitié de sa phrase. La feuille ouverte, il se tait : elle dit déjà le même compte.
- **Le panneau n'est jamais plus haut qu'avant.** Compté sur la vraie page, une partie de joueur neuf, de 1:30 à 3:58, toutes les deux secondes : 9 ou 10 lignes à 1400, les mêmes à chaque instant ; au téléphone, pareil ; au téléphone couché, 9 lignes tout le temps, là où il en avait 10 plus de quatre fois sur cinq, et 8 pendant quatorze secondes (`releves/t2b-23-lignes.jsonl`).

### Dit-il vrai ?

- **Le compte à rebours**, sur les 73 mercis de 32 parties : juste 51 fois, contre 33 avant ; faux de deux secondes ou plus 6 fois, contre 22 (`releves/t2b-23-compte.jsonl`). Ce qui reste vient de tes cellules et des siennes qui meurent entre-temps.
- **La plaie**, sur 83 plaies de six parties : 73 447 cases justes sur 74 536 (`releves/t2b-23-plaies.jsonl`).
- **Les parades** : sur 36 parties, 57 dites et 57 coupes annoncées qui tombent, relues aux événements (`releves/t2b-23-cartes.jsonl`).
- **La carte entière**, relue phrase par phrase dans le monde par un code à part (`verite-194.mjs`, qui apprend les parades, la Morsure, le cœur qui a cédé et la fin retenue) : `vivres`, `trancher` et `assaut`, 300 parties, 876 lignes, dont 36 sur la Morsure et 16 sur les parades. Une seule est refusée, et elle l'était déjà avant ce lot : `vivres` 529, « Tu le tenais encore quand il restait 3:04 » ; il l'a repris six secondes, de 2:53 à 2:47 (`releves/t2b-23-verite.jsonl`).

## 4. Essais et mutations

- Essais écrits et vus rouges d'abord : `merci-tient-260`, `merci-compte-260`, `merci-voies-260`, `plaie-260`, `carte-fin-260`, `horloge-262`, `horloge-ecran-262`.
- Mutations : table `tools/sondes/mutations-t2b23.mjs`, 115 (R 8, D 7, V 15, L 17, C 14, F 11, H 30, G 13 pour 274), toutes prises. Avant la réunion, 93 ; six survivaient au premier passage, un essai de plus les prend. Relevé : `releves/t2b-23-mutations.jsonl`.
- Les essais d'avant qui lisaient une phrase ou une règle changée sont refaits, et disent leur forme d'avant : `objectifs` (à ta merci à 0:00, la fin attend), `verite-194` (les phrases neuves de la carte), `ui-u1` (les deux voies au panneau, et son champ `retenu`), et ceux des phrases du panneau et des signes. La sonde `verite-sucre-203` connaît les phrases neuves : aucun compte faux sur la partie relue. Le journal `tests/donnees/j2-campagne-g1.json` est réenregistré : seule la dernière seconde de Premier contact y change, même issue, même tic.
- La page « Les signes » montre le sol haché avec le tracé même de la carte (plaies.js, `hacherSol`).
- Suite entière au banc distant, avant la réunion : `verifier` et `construire` à 0, 5 467 essais, 5 461 passent. Les six échecs sont les dettes déjà admises : `tresor` l. 167, `emergence` l. 125, 242 et 254, `coupe` l. 28 et 141.

## 5. La réunion avec v2 (55ebd586 : T2b-20 et T3-5 ; puis 75969081 : T2b-24)

Deux vraies fusions. La première a cinq conflits, résolus à la main ; la seconde, un seul, au registre. Aucun nom non défini ; toutes les tables de mutations se lisent encore contre le code. La page « Les signes », revue sur l'état réuni, montre le sol haché et sa phrase.

### Les 1 800 parties, rejouées une fois sur l'état réuni, le panneau compris

| 260 d, avec 274, contre v2 (75969081) | avant | avec la règle |
|---|---|---|
| parties changées | | 55 |
| gagnées | 673 | 678 |
| victoires devenues défaites | | 0 (1 sans 274, § 6) |
| défaites devenues victoires | | 5 |
| gagnées sans « Dévorer ou épargner ? » | 23 | 0 |

| 262, contre la première règle | avant | avec la règle | borne |
|---|---|---|---|
| parties changées | | 24 | celles où une merci est ouverte à 0:00 |
| défaites avec une merci ouverte à 0:00 | 24 | 0 | 0 |
| gagnées | 678 | 702 | |
| victoires devenues défaites | | 0 | 0 |
| attendre ; attendre trois Appels | 2 ; 6 sur 100 | 2 ; 6 | 10 |
| `vivres`, `trancher`, `assaut`, seuls | 31, 13, 25 | 31, 14, 25 | 60 |
| `trancher` et `assaut` qui suivent l'écran | 25, 46 | 27, 46 | 60 |
| `complet5`, qui sait jouer | 92 | 95 | 80 au moins |

- Les cinq victoires de 260 d : `assautSuit` 508, `complet5SansPrise` 525 et 589, `raid` 513 et 581.
- T2b-24 seule, entre les deux réunions : 27 parties changées, 672 gagnées puis 673.
- Les 1 800 parties ont été jouées avant 274. Avec elle, seules les parties qu'elle peut toucher ont été rejouées : 300, trois plans entiers. Une seule change, `complet5SansPrise` 552 ; les deux tables la comptent avec 274. Pour les quinze autres plans, je m'appuie sur le relevé des 702 mercis : ces joueurs répondent en six secondes au plus, et 552 est le seul cœur mort plus tôt.
- Relevé : `releves/t2b-23-parties-reunie.jsonl`.

### Un nombre avait cassé, et c'était une phrase

- **Ce qui a cassé.** Au premier passage sur l'état réuni, 260 d perdait quatre victoires, toutes chez `ordresEtat` (65 → 62 sur 100) : graines 506, 567, 575 et 591.
- **Pourquoi.** Ce joueur va au cœur d'Azur quand le panneau écrit « Il ne lui reste qu'un flocon ». Quand ce flocon la mène à 0:00, le lot écrivait à la place « Un seul lui suffit jusqu'à 0:00. ». Le signe qui envoie à son cœur avait disparu, pour un humain aussi.
- **Depuis quand.** Le défaut était déjà dans 925de001 : 66 parties gagnées avec le panneau, 69 avec les règles seules. La première table ne pouvait pas le voir.
- **Ce qui change.** Les mots d'avant restent à l'identique, et la suite s'y ajoute : « Il ne lui reste qu'un flocon, il durera. » Le joueur simulé n'a pas été touché.
- **Pas une ligne de plus.** Mesuré sur la vraie page : trois lignes à 1400, deux à 823 (226 px sur 233), le panneau garde sa hauteur. « …, assez jusqu'à 0:00. » et « …, assez jusqu'au bout. » en prenaient une troisième à 823.
- **Au téléphone, à 390**, la barre dit la même chose : « Azur : plus qu'un flocon, il durera », sur ses deux lignes. Elle disait « Azur mange jusqu'à 0:00, rien ne la presse ». Aucun joueur simulé ne lit cette barre : ce changement-là n'est pas mesuré.
- **Rejoué** : les 100 parties d'`ordresEtat` sont celles de v2, une à une ; 262 lui en gagne ensuite quatre (65 → 69). Les dix-sept autres joueurs ne lisent pas cette phrase : leurs parties sont celles du premier passage.

### La feuille « Dévorer ou épargner ? », l'horloge retenue

Sur la vraie page réunie, `trancher` 528, dix-huit secondes de merci ouvertes à 0:05, vue 4 s après 0:00 :

- **À 1400 × 966, 823 × 412 et 390 × 844** : [Dévorer] et [Épargner] entiers à l'ouverture et sous le doigt, la pause libre. Fermée par Échap ou par un toucher dehors, elle se rouvre d'un toucher sur « À ta merci › ».
- **À 823 × 412**, elle mordait le bas de l'Objectif de 8 px. Elle est plus basse de 16 px : il en reste 8 de libres, au plus long de l'Objectif.
- **À 390**, le panneau qui la rouvre fait 44 px de haut, comme les autres boutons du doigt ; il en faisait 40.

### Ce que la réunion avait cassé sans conflit

- Le titre de la bulle d'une plaie comptait à rebours : T2b-20 prend le premier morceau de la phrase. La plaie a maintenant son titre, « Une plaie ».
- Deux motifs de mutation d'autres lots (T2b-15, T2b-19) ne trouvaient plus leur ligne ; refaits, et pris.
- `verite-194` relit les phrases neuves de la carte de fin.

### Suite et mutations

- **Suite entière**, avec 274 : `verifier` vert, sept échecs. Six sont les dettes connues (trésor 167 ; émergence 125, 242, 254 ; coupe 28, 141). Le septième était de ce lot, dans `fantome-acte2`, et il est corrigé (§ 6).
- **Mutations** : celles de tous les lots dont un fichier a bougé, 2 518, dont les 115 du lot, toutes prises. 2 499 prises, 19 survivent.
- **Les 19 survivent déjà sur v2 (75969081), sans ce lot** : `157` T2 ; `162` E8, E13 ; `163a` C3 ; `i3` R2 ; `s1d` E1, E5, E11 ; `s2c2` E1, E9 ; `s2c3` C5 ; `s2e` L15 ; `t2b19` P13 ; `t2b3a` I6, I8 ; `t2b4` A22, F27, F28, Q2. Nommées ici, pas corrigées ici.
- **Deux de plus survivaient à cause de ce lot** (`t2b10` D23, D24) : l'essai de la barre ne lisait plus « Le cœur d'Azur mange sur un seul flocon », que la barre dit quand ton corps touche le sien. L'essai la relit, elles sont prises.
- Relevé : `releves/t2b-23-mutations-reunion.jsonl`.

## 6. Pendant sa merci, son cœur ne meurt que de ton choix (décision 274)

### Le nombre qui avait cassé

Sur l'état réuni avec 75969081, 260 d perdait une victoire : `complet5SansPrise` 552. Le cœur d'Azur, affamé, se rendait avec 0,108 de matière ; il mourait d'usure 3,1 s plus tard, avant la réponse. La merci promise pour 18 s se levait seule, et la partie se perdait sur l'autre cœur.

### La règle

Tant que tu peux choisir, le cœur d'une rivale à ta merci ne meurt de rien d'autre que de ton choix. Les dix-huit secondes passées, il suit son sort. Là où tu ne pourrais pas choisir, il meurt comme avant.

| cause | avant 274 | maintenant |
|---|---|---|
| usure et faim | il en mourait | il attend |
| le Phage | il en mourait | il attend ; sa voisine infectée meurt |
| une troisième rivale, sous un Pacte signé avec toi | il en mourait | il attend |
| Dévorer, par une troisième rivale | elle le prenait | refusé tant que tu peux choisir |
| la fonte d'un cœur provisoire dans un autre | il fondait, et une autre fonte pouvait décaler ta merci | il attend, et ta merci suit son rang |
| ta pression, et celle d'une troisième rivale sans Pacte | déjà impossible (260 d) | de même |
| la coupe | déjà impossible : le trait s'arrête avant un cœur | de même |
| le scalpel et la lampe | déjà impossible : ils ne prennent que tes cellules, jamais un cœur | de même |
| le sel et l'antibiotique | ils n'agissent que par l'usure | couverts avec elle |

- Un essai par cause, dans `merci-garde-274` ; les cinq premières vues échouer avant le code.
- Quand son cœur se réfugie dans une cellule voisine, il ne meurt pas : ta merci le suit, comme avant.
- À savoir : épargné presque vide, son cœur peut mourir au tic même de ton choix. Le lieu est gagné quand même (552, à 4020).

### La borne : dix-huit secondes entières

Un joueur qui ne choisit jamais, sur les 702 premières mercis des 1 800 parties :

| | avant 274 | avec 274 |
|---|---|---|
| mercis relevées | 691 (l'erreur ci-dessous a coupé la tranche des 11 autres) | 702 |
| durent leurs 18 s | 664 | 702 |
| finissent plus tôt | 27, la plus courte en 3,2 s | 0 |

Les 1 800 parties ne montraient qu'un de ces 27 cas : leurs joueurs répondent trop vite. Un joueur plus lent à répondre en aurait vu davantage. Relevé : `releves/t2b-23-mercis.jsonl`.

### Deux erreurs trouvées en route

- **Une erreur en ligne depuis T2b-3b.** Quand son cœur mourait de faim ou d'usure au tic même d'un pas de siège, avant ta merci, la logique relisait un cœur mort et le tic levait une erreur en son milieu (`noterFaims`, src/logique/coups.js). Vue 1 fois sur les 702 parties du joueur qui ne choisit jamais (`complet5SansPrise` 529, tic 4601), jamais sur les 1 800. Au banc, la partie s'arrêtait là. Dans la page, l'image suivante rappelait le même tic, qui passait : une image perdue, et un début de tic joué deux fois. Corrigée ; essai `panne-siege`, vu échouer ; mutation D24 de t2b3b.
- **Une erreur de ce lot.** La garde de 274 lisait l'organisme qui assiège sans vérifier qu'il existe. L'essai du fantôme (`fantome-acte2`) l'a vue au banc, avant toute livraison. Corrigée. Je ne connais pas de partie où cela arriverait.

## 7. Ce qui n'est pas réglé

- Le compte à rebours se trompe encore 22 fois sur 73, d'une seconde le plus souvent.
- **Défaut ouvert : au téléphone couché plus bas que 412 px, la feuille « Dévorer ou épargner ? » mord encore l'Objectif.** De 14 px à 844 × 390 ; de 61 px à 740 × 360, et de 15 px le panneau de droite. Les deux boutons et la pause restent entiers.
