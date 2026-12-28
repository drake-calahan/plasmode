# Lot T2b-23 : la merci tient parole, et l'horloge ne la vole pas (décisions 260 d et 262, cahier du J3)

Deux joueurs neufs ont gagné Premier contact sans tout comprendre de leur victoire. L'un pressait le cœur d'Azur et lisait « À ta merci dans 4 s » ; il est mort dans la seconde, sans « Dévorer ou épargner ? ». Ce lot fait deux règles, mesurées à part, et ce que l'écran en dit.

Les parties : dix-huit joueurs de plan, graines 501 à 600, 1 800 parties, au lieu de T2b-2.

## 1. Un cœur que ta pression va tuer se rend (décision 260 d)

- **La règle.** Au pas où ta pression tuerait un cœur d'une rivale, il ne meurt pas : il est à ta merci tout de suite, avant les six pas. Tant qu'il l'est, le contact ne l'use plus. Rien d'autre ne le protège. Le tien meurt comme avant.
- **Où.** Là où tu peux choisir : Traiter ouvert, un acte permis. Ailleurs, il meurt comme avant.
- **Deux cœurs.** En presser un à mort ouvre la merci, et ton choix gagne le lieu, comme pour un cœur affamé (262 a).

| 1 800 parties | avant | avec la règle |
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
- **Ce qui la referme.** Le cahier écrivait « faute de pression ». Ta merci dure 18 s, que tu presses ou non (§ 3.14 du modèle) ; seule celle d'une rivale sur ton cœur tombe sans pression. La carte dit donc : « À 0:00, Azur était à ta merci, mais la merci s'est refermée avant ta réponse. »
- **Ce qui ne change pas.** Mourir pendant ces secondes, plus de cellule ou plus de cœur, perd toujours.
- **Une chose trouvée en chemin.** Le lieu ne regardait ta victoire qu'une fois par seconde. Une réponse donnée dans la dernière se perdait donc aussi. Elle gagne maintenant.

| 1 800 parties, contre la première règle seule | avant | avec la règle | borne |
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
- Mutations : table `tools/sondes/mutations-t2b23.mjs`, 93 (R 8, D 7, V 11, L 15, C 14, F 11, H 27), toutes prises ; six survivaient au premier passage, un essai de plus les prend. 35 d'avant, dont le code ou l'essai a changé, refaites : toutes prises. Relevé : `releves/t2b-23-mutations.jsonl`.
- Les essais d'avant qui lisaient une phrase ou une règle changée sont refaits, et disent leur forme d'avant : `objectifs` (à ta merci à 0:00, la fin attend), `verite-194` (les phrases neuves de la carte), `ui-u1` (les deux voies au panneau, et son champ `retenu`), et ceux des phrases du panneau et des signes. La sonde `verite-sucre-203` connaît les phrases neuves : aucun compte faux sur la partie relue. Le journal `tests/donnees/j2-campagne-g1.json` est réenregistré : seule la dernière seconde de Premier contact y change, même issue, même tic.
- La page « Les signes » montre le sol haché avec le tracé même de la carte (plaies.js, `hacherSol`).
- Suite entière au banc distant, sur ce code (seuls ce rapport et le registre ont changé depuis) : `verifier` et `construire` à 0, 5 467 essais, 5 461 passent. Les six échecs sont les dettes déjà admises : `tresor` l. 167, `emergence` l. 125, 242 et 254, `coupe` l. 28 et 141.

## 5. Ce qui n'est pas réglé

- Le compte à rebours se trompe encore 22 fois sur 73, d'une seconde le plus souvent.
- Un joueur qui meurt pendant la fin retenue, sa merci ouverte, perd. C'est la règle de toute la partie ; à trancher si un joueur s'en plaint.
- Au téléphone couché, la feuille touche encore le bas du panneau de l'Objectif.
