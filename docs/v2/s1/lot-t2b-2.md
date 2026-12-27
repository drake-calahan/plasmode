# Lot T2b-2, première partie : son cœur se compte en minutes (décision 207-2, cahier du J3, § 0.89)

« Prive-la de flocons, 6 s de suite. Son cœur mange : encore 910 S. » Le joueur ne savait pas que cela fait plus de dix minutes, ni que la partie en dure dix, ni que presser son cœur est l'autre voie.
Le lieu où chaque geste compte (202, 207) viendra après, avec la règle de la décision 210. Cette partie-ci sert dès aujourd'hui.

**Verdict.** La durée reste, « Trop tard pour l'affamer » se tait. Sur les graines neuves, « Trop tard » a manqué sa borne : démenti 10 fois sur 188 (5,3 %, pour 5 % au plus), et surtout 8 fois sur 79 chez les joueurs qui agissent.
La durée la tient de peu, ou la manque de peu, selon le compte : 18,3 % d'erreur au médian des instants, 21,1 % au médian des parties, pour 20 %. L'écran l'arrondit donc plus gros qu'avant.
« Attendre ne suffira pas » reste : chez ceux qui attendent, démenti 2 fois sur 109.
Aucune règle du jeu ne change : rien dans `src/logique`, la trame non plus.

## 1. Ce que lit le joueur

| moment | avant | maintenant, au panneau | au portrait |
|---|---|---|---|
| attendre peut suffire | « Prive-la de flocons, 6 s de suite. Son cœur mange : encore 330 S. » | « Prive-la de flocons, 6 s de suite. Son cœur a encore à manger pour 3 min, si elle ne prend rien d'autre. » | « Azur a 3 min de sucre sans autre flocon » |
| elle a faim | « … Azur a faim : plus que 45 S. » | « … Azur a faim : plus que 50 s à manger, si elle ne prend rien d'autre. » | « Azur a faim : plus que 50 s de sucre » |
| la durée passe le temps restant | rien | « Prive-la de flocons ou presse son cœur, 6 s de suite. Il a encore à manger pour 8 min : attendre ne suffira pas. » | « Azur a 8 min de sucre : n'attends pas » |
| un flocon de plus, 6 s | « Un flocon de plus : encore 835 S » | « Un flocon de plus : 6 min à manger » | pareil |

Le siège (« Son cœur ne mange plus ») et la pression (« Son cœur est pressé ») gardent leurs phrases. Un lieu sans fin datée n'a que la première ligne. **« À temps » ne se dit jamais** : Azur trouve un autre flocon, et la promesse tomberait.
**« Trop tard » non plus** (§ 3) : la priver de flocons reste une voie jusqu'au bout.
La durée se dit de 10 à 50 s de dix en dix, puis 60 s, 90 s, et à la minute au-delà. Elle se trompe de 15 à 20 % au médian : « 110 s » promettait plus que l'écran ne sait.

## 2. D'où vient la durée

Ce qui reste sous son cœur (champ 51), divisé par ce qu'il mange, plus vingt secondes : les dernières cellules, presque vides, durent.
- **Ce qu'il mange se mesure** sur les vingt dernières secondes, d'une trame à l'autre. Il va de 1 à 3 S par seconde selon les cellules qu'elle a sur le sucre.
- **Avant dix secondes de mesure**, l'écran suppose le débit d'un cœur qui a autant à manger : 1,5 S par seconde s'il lui en reste 100, 3,1 s'il lui en reste 1 100.
- **Un flocon de plus, un bras tranché, un autre cœur** : la mesure repart, et la durée change dans la trame même.
- **La minute dite reste** tant que l'estimation en est à moins de huit dixièmes du cran voisin.

Les deux derniers réglages viennent de la vraie page : « 8 min, 9 min, 8 min, 9 min » toutes les deux secondes, et « 10 min » puis « 5 min » dix secondes après un flocon de plus.

## 3. 207-2, mesuré

`node tools/sondes/duree-207.mjs --plans … --graines …` : la sonde lit la phrase écrite, toutes les cinq secondes, et ce qui arrive ensuite. Six joueurs, chacun son plan.

Le jugement a joué 62f05c46, d'un seul coup, sur des graines jamais lues. Bornes écrites avant de le lancer : « trop tard » démenti 1 partie sur 20 au plus, la durée à 20 % près au médian quand Azur ne prend rien d'autre.

| mesure | réglage, 501 à 600 | **graines neuves, 1701 à 1760** | borne |
|---|---|---|---|
| « Trop tard », démenti, une fois par partie | 14 sur 287 (4,9 %) | **10 sur 188 (5,3 %)** | 5 % : manquée |
| … chez les quatre joueurs qui agissent | 14 sur 114 (12 %) | **8 sur 79 (10 %)** | |
| … chez les deux qui attendent | 0 sur 173 | 2 sur 109 | |
| erreur de la durée, au médian des instants | 16,6 % (2 052) | **18,3 %** (1 467) | 20 % : tenue |
| … au médian des parties | 19,5 % (99) | **21,1 %** (55) | 20 % : manquée de peu |
| « attendre ne suffira pas », chez ceux qui attendent | 2 sur 175 | 2 sur 109 | |
| … chez ceux qui agissent, son cœur se vide quand même | 54 sur 150 | 24 sur 93 | |

La dernière ligne n'est pas un démenti : la phrase dit de la priver de flocons ou de presser son cœur, et c'est ce qu'ils ont fait. « Trop tard pour l'affamer » leur disait le contraire.

« Trop tard » n'est donc plus dit. À 3 fois le temps restant, il ferait 4,3 % sur ces mêmes graines, et encore 7 sur 77 chez ceux qui agissent.
L'arrondi neuf (60 s, 90 s) ne coûte presque rien : 18,6 et 21,2 % sur les mêmes relevés.
Relevé, une ligne par partie, sans les instants : `releves/t2b2-duree.jsonl`.

**La leçon.** Une borne de phrase se juge aussi chez les joueurs qui agissent, à part de ceux qui attendent. Ceux qui attendent ne démentent presque jamais une phrase qui décourage : ils faisaient la moyenne, et cachaient une phrase fausse une fois sur dix pour qui joue. `--resumer` donne maintenant les deux comptes.

## 4. Ce que la mesure a contredit

- **« Trop tard » n'est pas sûr, même si Azur ne fait que manger.** Dit dès que la durée passe le temps restant, il est démenti 55 fois sur 100 chez un joueur qui prend ses flocons, 30 chez celui qui tranche, 44 chez celui qui va au cœur, et 0 à 4 chez ceux qui attendent. Le joueur lui ôte un flocon, ou un bras. D'où la seconde phrase, qui ne parle que d'attendre et nomme les deux voies. Un seuil de 2,25 fois ne l'a pas sauvé non plus (§ 3).
- **« À temps » est faux de 11 à 94 fois sur 100** selon le joueur, même avec une marge de 40 %.
- **Diviser par un seul nombre ne suffit pas** : 24 % d'erreur au médian avec 1,5 S par seconde pour tous, 34 % avec 1,2.

## 5. Vu sur la vraie page

| taille | vu |
|---|---|
| 1400 × 966 | la version finale (a656d855) : la durée au panneau, quatre lignes, rien ne déborde (`captures/t2b2/duree-1400.jpg`) ; « Un flocon de plus : 4 min à manger », puis la faim, « plus que 50 s », et « Son cœur ne mange plus » |
| 390 × 844 | la version finale : « Azur a 4 min de sucre sans autre flocon » sur deux lignes (`duree-390.jpg`), « Azur a faim : plus que 90 s de sucre », puis 60, 50, 40, 30, 20 ; console vide. « Azur a 6 min de sucre : n'attends pas », vu sur 62f05c46 (`attendre-390.jpg`), sa phrase n'a pas bougé |
| 823 × 707 | 62f05c46 : la durée et le flocon de plus (`flocon-823.jpg`) ; console vide |

Sur 62f05c46, à 390 px, « Trop tard : presse le cœur d'Azur » est sorti une fois (3:47), et deux secondes après « Azur a faim : plus que 30 s de sucre » : le démenti du § 3, vu sur la page.

## 6. Essais et mutations

- `tests/duree-207.test.mjs` (10), vus échouer dans leurs commits : ead7272b, 3460b0d5 et 35bb486d après la vraie page, 99cc7b75 après les graines neuves. `tests/sondes-t2b2.test.mjs` (3).
- `tools/sondes/mutations-t2b2.mjs` : **31 mutations, 31 prises** (`releves/t2b2-mutations.jsonl`). E3 et P9 survivaient d'abord ; un essai de plus pour chacune. Celles de « trop tard » sont parties avec lui. Trois motifs d'avant suivent le texte neuf : E3 de 162, H7 de 163b, V11 de s2c2.
- Six fichiers d'essais d'avant refondus, chacun cite sa forme d'avant : `vivres-azur-163`, `merci-ecran-s1`, `affichage-s2c2`, `ui-u1`, `coeur-azur-s1`, `captures-s2c2`.
- CI : 62f05c46 a les six dettes connues et la fumée de `mutations-t2b1c.mjs`, rouge sur sa base et corrigée par d74a8b4e, reçu depuis ; 8e7b5035, qui l'a reçue, n'a que les six dettes.

## 7. La réunion avec T2b-7, qui contient T2b-5

Sept endroits sur 1446f7b1, tous dans l'écran d'Azur (`vivres-azur.js`, `textes/acte1.js`, `hud.js`, `mutations-163b.mjs`). Les deux lots se gardent :
- Le compte de T2b-7 (pressé, qui redescend, de la faim seule) se dit comme elle l'a écrit ; la durée de 207-2 se dit quand aucun compte ne court.
- « Prive-la de flocons ou presse son cœur, 6 s de suite » n'est plus vrai (210-1 : un pas sans pression en retire un). Devenu : « Prive-la de flocons 6 s de suite, ou presse son cœur 6 s. »
- `FLOCON_RETROUVE` et `SUCRE_DE_PLUS` se disent en durée : « Un flocon retrouvé : 3 min à manger », « Azur a plus de sucre : 5 min à manger » (« Azur couvre… » passait 40 signes au portrait). La seconde ne sort que si la durée dite monte : « 5 min » expliqué par « 5 min » n'explique rien.
- Aux signatures, l'état du compte (`sens`) passe après `etat`.

## 8. Ce qui reste

- Le lieu (202, 207) attend T2b-9 et T2b-10 (décision 221, § 9).
- **Les relevés du § 3 lisent l'écran d'avant** (62f05c46) : l'arrondi neuf y est refait par calcul, pas rejoué. `ordres` y a l'ancienne sonde de [Cœur], sans effet sur ce qui est jugé.
- L'erreur tomberait vers 10 % si la trame disait combien de cellules sont à table. C'est une colonne de plus : pas faite.

## 9. Le lieu au tri : il attend la Lame (décision 221)

Le lieu nommé d'avance (centre en 49,57 ; 40 S par cellule au centre, 66 sous Azur) sur les règles de T2b-7, graines 501 à 600. Bornes de 202 et 207, écrites avant et pas touchées. Rien n'a été jugé : 901 à 1100 restent fermées.

| joueur | lieu nommé | lieu d'aujourd'hui | borne | |
|---|---|---|---|---|
| `complet` | 84 | 100 | 70 à 90 | tenue |
| … sans la Lame | 82 (+14 -12, p 0,85) | 99 | 10 de moins | **manquée** |
| … sans aller au cœur | 18 | 100 | 10 de moins | tenue |
| … sans la seconde prise | 69 (+24 -9, p 0,014) | 94 | 10 de moins | tenue |
| `raid`, `centreDabord`, `vivres`, `assaut`, `trancher` | 50, 40, 32, 29, 14 | `vivres` 82 | 60 au plus | tenue |
| `attendre`, `attendre3`, sur 50 | 3 et 1 | | 5 et 15 au plus | tenues |
| `ordres` | 32 | 82 | la moitié | **manquée** |

- Avant T2b-7, au même lieu et aux mêmes graines, `complet` sans la Lame gagnait 73 parties (+10 -1 depuis, p 0,012). Le cœur pressé suffit plus souvent.
- `ordres` n'a reçu aucune proposition en cent parties : il joue comme `vivres`. L'écran ne propose pas encore la coupe quand elle est vraie : c'est T2b-10.
- Au lieu d'aujourd'hui, aucun geste ne compte : le garder ne répond pas à la question.
