# Troisième contre-épreuve du lot 171 : la décision 177, « d'abord chez elle »

Agent des contre-épreuves, qui n'a écrit aucun commit du lot. Têtes lues : `82f89ea4` (essais), `f8a93afb` (code), `71f92845` (mesures), `96b3ba89`, puis `f95af558` et `6f26e01d`, arrivées pendant la relecture.
Le code du jeu est le même de `f8a93afb` à `6f26e01d`. Rien n'a été changé dans le dépôt.

`$C` : un dossier de travail de la relecture, hors du dépôt. Scripts dans `$C/scripts/`, sorties dans `$C/out/`.
Copies : `tete` (`71f92845`), `der` (`6f26e01d`), `r176` (`8e547ba5`, sans 177), `avant` (`43e914f5`, en ligne), `instr` (la tête avec un compteur),
`corr` (la tête avec ma correction du défaut 1), `mut` (mes mutations).

## Verdict : tenu avec réserves

La règle fait ce que le modèle § 3.31 écrit, sauf une phrase. Ses nombres sont justes et se rejouent au tic près. Son effet est réel, aussi sur des
graines que personne n'avait regardées. La borne non tenue de l'écran est dite sans détour.

Un défaut de code est à corriger ou à noter (1). Le reste est dans les textes : la cause annoncée n'est pas établie (2), la phrase pour le joueur
ne décrit pas ce qu'on voit (3), et la baisse de l'écran est mise au compte de 177 seule, alors qu'elle vient surtout des règles
d'avant (4).

## Défauts, du plus grave au plus léger

### 1. Azur se bloque sur un Appel sans effet, et 177 l'y enferme (code)

Elle appelle une cellule d'un flocon qu'elle tient déjà. L'Appel est atteint au tic où il est posé, le jeton redevient libre, et elle recommence dix
tics plus tard. Une décision ne fait qu'une action : elle ne fait donc rien d'autre pendant ce temps.

La boucle vient de deux règles plus anciennes : `resteDe` (162 c) propose une cellule d'un flocon qu'elle tient à peine, et `dejaTenue`
(`intention.js`) dit cet Appel atteint aussitôt. Mais 177 met à 0 l'Appel utile de l'autre côté parce que cet Appel sans effet « lui fait envie ».
Le modèle écrit : « Sinon rien ne change : elle ne reste jamais sans but. » C'est faux.

Exemple : trois Appels puis attendre, graine 5. À partir du tic 4 422, elle appelle (68,75) quarante fois de suite, alors que son cœur est en (68,76).
L'Appel utile, vers (36,35), valait 500 contre 315.

| parties avec dix Appels sans effet de suite ou plus | sans 177 | avec 177 |
|---|---|---|
| trois Appels puis attendre, graines 1 à 30 | 8 (661 Appels sans effet) | 12 (1 030), la plus longue de 151 décisions |
| trancher, graines 1 à 20 | 0 (6 Appels sans effet) | 4 (375) : graines 10, 12, 15 et 16 |

L'effet sur les gains est petit (voir la correction). Aucune des douze défaites de l'écran n'en vient.

Preuve : `node $C/scripts/bloc.mjs $C/instr/ attendre3 5 4400 4520` ; `node $C/scripts/vide.mjs $C/instr/ trancher 15-16`.

Correction essayée dans `corr`, une condition de plus à la ligne de `resteDe` : ne pas proposer la cellule si `dejaTenue(...)` est vrai. Rejouées
(graines 5 et 6 d'attendre3, 15 et 16 de trancher), les boucles disparaissent, et cinq fichiers d'essais voisins restent verts. Gains : attendre3
10, 5 et 6 au lieu de 9, 5 et 6 ; sur 1 à 40, trancher 22 (22), assaut 25 (25), vivres 36 (35). La première série est alors juste à la borne de 10.
L'écran et J2-38 n'ont pas été rejoués avec elle.

### 2. La cause annoncée n'est pas établie (rapport et cahier § 0.59)

Le texte dit : « Quand elle a un second flocon de son côté avant le tic 1 200, attendre perd ; sinon, attendre gagne. » Compté sur les graines 1 à 40,
un flocon « eu » étant un flocon qui porte plus de 100 S sous le corps de son cœur :

| version | second flocon avant 1 200 : le joueur perd / gagne | sinon : perd / gagne |
|---|---|---|
| en ligne | 11 / 3 | **16** / 10 |
| sans 177 | 19 / 4 | **12** / 5 |
| avec 177 | 25 / 6 | **6** / 3 |

La seconde moitié de la phrase est fausse dans les trois versions : sans ce second flocon, attendre perd encore le plus souvent. La première est une
tendance, pas une règle. « Elle n'y arrivera jamais », au centre, est faux aussi : elle y mange dans 9 parties sur 40 en ligne et 10 sans 177.

Preuve : `node $C/scripts/cause.mjs $C/r176/ attendre3 1-40`, puis `cause-lire.mjs`.

Proposition : « elle a plus souvent un second flocon avant le tic 1 200 (31 parties sur 40 au lieu de 23), et attendre gagne moins souvent ».

### 3. « Azur mange d'abord de son côté » ne décrit pas ce qu'on voit

Un flocon compte dès qu'il est appelé, avant qu'elle y mange. Sur 120 graines, elle appelle un flocon à elle au tic 2, puis **le centre au tic 12, une
seconde plus tard, dans 110 parties**. Dans 9 autres, elle ouvre encore par le centre. Dans 83 parties, 177 ne fait qu'inverser l'ordre des deux mêmes
Appels. L'Appel du centre reste donc posé, comme avant.

Le rapport le montre sans le dire : dans le tableau des essais refondus, au rejeu de la graine 14, Azur atteint le centre **14 secondes plus tôt** avec
177 (tic 1 240 au lieu de 1 380).

Le commentaire du code (« ceux de l'autre côté ne lui en font plus », « elle ouvrait par le flocon riche du centre… et s'y entêtait ») a le même tort.
Phrase plus juste : « Azur appelle d'abord un flocon de son côté. » Preuve : `node $C/scripts/ouverture.mjs $C/tete/ 1 120 60`.

### 4. La borne non tenue : la phrase est honnête, mais la baisse ne vient pas surtout de 177

« Une borne n'est pas tenue », en gras dans le résumé, dans le tableau et dans une section : rien n'est adouci. Mais il manque un témoin, et il
change la lecture. J'ai rejoué le joueur automatique de l'écran sur les 80 graines avec les deux versions d'avant :

| version | 1 à 20 | 1 à 40 | 1 à 80 | graines perdues |
|---|---|---|---|---|
| en ligne | 20 | 39 | **77** | 33, 55, 68 |
| 171, 175 et 176, sans 177 | 19 | 37 | **71** | 12, 33, 35, 44, 54, 55, 58, 67, 68 |
| avec 177 (relevé de l'auteur) | 18 | 34 | **68** | 2, 12, 25, 33, 34, 35, 44, 54, 58, 67, 68, 73 |

Sur les vingt graines de la borne, c'est bien 177 qui fait passer de 19 à 18 (graine 2). Mais sur 80, six des neuf victoires perdues le sont **avant
177** ; elle en ôte quatre (2, 25, 34, 73) et en rend une (55). Les deux défaites « à la porte de l'antre » (44 et 54) existent déjà sans elle. Or la
décision 178 dit : si le joueur neuf perd deux fois sans comprendre, « 177 est rouverte ». Elle vise la plus petite part de la baisse : les règles 171,
175 et 176 doivent être rouvertes avec elle. Laquelle pèse le plus sur l'écran n'a pas été mesuré.

Le rapport laisse aussi de côté :

- la cause de huit des douze défaites (2, 12, 25, 34, 35, 58, 67, 73). Le cahier en donne une au § 0.60 : « elle a pris les deux flocons du centre
  avant lui ». Rejouées, elles montrent qu'elle mange avant lui, ou en même temps (graine 12), ses deux flocons **nord et sud** ; au centre, c'est le
  joueur qui mange le premier, les huit fois ;
- la baisse de J2-38 due à 177 (66 à 62 sur 70), qui est au cahier ;
- les relevés de « 20 sur 20 », « 39 sur 40 » et « 94 % » en ligne, et des deux gestes d'écran à 68 sur 80. Les deux premiers nombres sont justes.

« Un peu moins souvent qu'avant » est faible pour l'assaut, qui passe de 87 à 70 gains sur 120. Le paragraphe des mesures donne les vrais nombres.

Preuve : `node $C/scripts/ecran-lire.mjs $C` ; `node $C/scripts/defaites.mjs $C/r176/ 44,54`.

### 5. L'ablation la plus parlante est au relevé, pas au rapport

`171-plans-177-sans-les-deux.jsonl` joue 177 sans la hâte ni l'Appel gardé : trois Appels puis attendre gagnent 14, 11 et 11, soit **36 sur 120, le
même total qu'en ligne**. Seule, 177 ne fait donc pas baisser ce plan ; c'est avec l'Appel gardé qu'elle agit. Le rapport ne cite que les deux autres
ablations.

Il ne dit pas non plus ce que coûte l'Appel gardé au joueur actif : sans lui, l'assaut gagne 84 fois sur 120 au lieu de 70, et prendre ses vivres 108
au lieu de 101. C'est un choix défendable, mais il doit se lire.

### 6. Deux phrases du rapport sont fausses

- « Le départ du lieu, le second Appel, la faim d'un seul pas, vus en échec avant le code (`82f89ea4`) » : sur `82f89ea4`, 4 essais sur 19 échouent, les
  trois de 177 et la faim d'un seul pas. Le départ du lieu et le second Appel **passent déjà** : ce sont des essais de couverture, vus en échec sous les
  mutations A15 et A17 seulement. La ligne du registre (`6f26e01d`) le répète.
- Sur le Scripté : « Son seul effet mesuré est cette graine 3 : aux graines 51 à 70, il gagne autant de parties avec qu'avant. » C'était ma mesure sur
  `bb8c913d`. Sur `84f0554a`, il gagne 17 parties sur 20 avec, contre 15 sans (56 et 59 en plus). La correction vaut plus que le rapport ne le dit.

### 7. Trois mutations survivent

- **K15** : la règle ne retient qu'un seul flocon de l'autre côté. La scène d'essai n'en a qu'un ; à Premier contact il y en a trois. Un second suffit.
- **K5** : le flocon flairé est compté à sa vraie place, qu'elle n'a pas vue. Sans effet à Premier contact (même côté sur 200 graines), mais c'est une
  lecture d'une chose cachée qu'aucun essai ne garde.
- **Y2** : un bras à approcher n'empêche plus le Scripté de presser. Le commentaire de `scriptes.test.mjs` l'annonce, l'essai ne le prend pas.

### 8. Détails

- Un Appel posé au flair, à l'endroit senti, cesse de compter si le flocon est révélé et que l'épingle est hors du flocon. Pas vu en vraie partie.
- Un seul Appel entre deux taches proches compterait pour deux flocons. Impossible à Premier contact, où les taches sont éloignées.
- « Deux parties de deux minutes chacun » pour les cinq autres lieux : elles durent de 1 081 à 7 200 tics, donc de 2 à 12 minutes.
- `71f92845` et `96b3ba89` laissaient quatre essais rouges dans trois fichiers. `f95af558` les refond ; je les ai rejoués, 18 sur 18, et les raisons
  écrites sont justes. le résultat de l'intégration continue y manque encore.

## Ce qui est juste

- **Le code** : second cœur vrai ou provisoire, départ absent, flocon vidé, Appel sur une cellule du flocon, bouchée de 100 S, candidat à U nul ou
  négatif : tout suit le modèle. Un Appel à une cellule hors du bord ne compte pas. Elle ne lit rien de caché.
- **R1 à R4** : R1, R3 et R4 sont justes. R2 l'est, sauf Y2. L'ordre essai puis code est vrai pour 177 (3 échecs, puis 19 sur 19).
- **Déterminisme et reprise** : graine 3 sauvée aux tics 1, 2, 12, 2 090 et 4 000, graine 5 aux tics 3 et 4 500 (en pleine boucle) : mêmes empreintes
  jusqu'au tic 5 400. Une partie sauvée par `8e547ba5` garde son départ ; une partie de la version en ligne se reprend sans lui, donc sans la règle.
- **Les nombres** : tous ceux du tableau, recomptés, sont exacts. Quatre parties tirées au hasard (trancher 81 et 177, vivres 33 et 177) redonnent la
  ligne du relevé à l'identique. Les douze défaites de l'écran aussi : issue, tic et cellules d'Azur.
- **L'effet**, avec le témoin qui manquait aux graines 121 à 200, trois Appels puis attendre :

| | 1 à 120 | 121 à 200 (mes parties pour les deux premières lignes) | sur 200 |
|---|---|---|---|
| en ligne | 36 | 30 | 66 (33 %) |
| sans 177 | 30 | 19 | 49 (25 %) |
| avec 177 | 20 | 14 | 34 (17 %) |

  Graine à graine, 177 fait gagner 3 parties au joueur qui attend et lui en ôte 18 (test des signes, p ≈ 0,002, mais la règle a été choisie sur les
  120 premières) ; sur 121 à 200 seules, 1 et 6, même sens mais trop peu pour conclure. Le rapport peut citer ces témoins : ils sont en sa faveur.
- **Mes mutations** : 18 sur 177, 16 prises (15 par `prevoyance-171`, une par `vivres-coeur-163`). Parmi celles de l'auteur, G1 à G9, A15 à A17 et F6
  rejouées : 13 sur 13 prises.

## Non vérifié

La suite d'essais complète, les 39 autres mutations de l'auteur, J2-38 et les 68 victoires de l'écran rejoués par moi, les cinq autres lieux rejoués par
moi (j'ai seulement comparé ses empreintes d'avant et d'après, identiques), et le jeu à la main.
