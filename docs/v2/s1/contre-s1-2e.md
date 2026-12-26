# Contre-épreuve de S1-2e, « les causes » (branche `claude/causes`)

Agent des contre-épreuves, qui n'a écrit aucun commit de la tâche. Têtes lues : `51349e4e` (tout le travail de mesure), puis `47e70747`
(décision 181) et `93db1e77` (décision 183 d, rapport), arrivées pendant la relecture. Ces deux dernières ne changent que des mots de l'écran. Base de
comparaison : `0686d939`. Rien n'a été changé dans le dépôt.

(Versé au dépôt par l'auteur de la tâche, sans chemin de machine ; rien d'autre n'est changé. Ce qui en est fait : décision 184, cahier du J3, § 0.66, et
`docs/v2/s1/lot-s1-2e.md`.)

`$C` : le dossier de travail de la contre-épreuve, hors du dépôt ; scripts dans `$C/scripts/`, sorties dans `$C/out/`.
Dans les commandes, `<tête>` est une copie du dépôt à `51349e4e` (`$C/mut2`), `$C/tete2` une copie à `47e70747`, et `$C/avant` une copie à `0686d939`.
Les défauts sont mesurés à `51349e4e` ; `93db1e77` ne les corrige pas (relu dans le code).

## Verdict : tenu avec réserves

Le gros du travail est juste. L'aperçu d'une coupe est très exact, la zone de la Lame ne ment sur aucun trait, la flèche du cœur montre le vrai
chemin, et aucune règle du monde n'a bougé.

Mais quatre phrases neuves disent une cause fausse ou un nombre faux (défauts 1 à 4). Deux d'entre elles sont parmi les seize coups du critère 172-1 : il
est donc tenu pour quatorze coups sur seize, pas pour seize. Ces quatre défauts se corrigent en peu de lignes, dans l'écran seul. Je propose de les
corriger avant de réunir la branche.

## Défauts, du plus grave au plus léger

### 1. « Mordues par toi » se dit avant que la Morsure ait pris (faux 42 fois sur 64)

L'écran dit « mordues par toi » dès qu'une Morsure est posée à moins de 6 cellules. Or une Morsure ne fait rien avant la fin du pouls. Pendant ce
temps, ces cellules s'usent au contact ordinaire. Le même écran dit au même moment, si l'on tente la Lame : « Ta Morsure n'a pas encore pris ».

Exemple : graine 22, Morsure posée au tic 2 701. De 2 701 à 2 751, l'écran dit six fois « mordue par toi ». Elle ne prend qu'au tic 2 759.

C'est aussi le coup « g21 2:38 » du rapport, et sa capture `g21-0238-usure.jpg` : Morsure posée au tic 1 581, texte lu à 1 589, prise à 1 619. Deux
lignes de l'essai `usures-172` (graine 21, tic 1 589 ; graine 22, tic 2 750) demandent cette phrase fausse.

Preuve : `node $C/scripts/mordues.mjs <tête> neuf-e 22`, puis `neuf-e 21` et `neuf-d 13` ; le compte : `node $C/scripts/lire.mjs $C/out/v1 25`.

Cause : `ressenti.js`, `tombes`, `parToi = parToi || presDe(miennesPosees, x, y)`.

Correction essayée dans `$C/corr` : « mordue » demande en plus qu'une des neuf cases autour de la cellule soit dans le bras d'une Morsure (champ 53,
bit `PL_BRAS`, que la trame porte déjà). Rejoué sur trois journaux, les 22 phrases fausses disparaissent et les 15 vraies restent. Avant la prise, l'écran
dit alors « s'usent contre toi », qui est vrai. Deux essais d'`usures-172` sont à refaire : ils demandent la phrase fausse.

### 2. L'aperçu d'une Poussée dit « ton sucre ne change pas » quand elle vide le Trésor

Une Poussée prend jusqu'à 40 S au Trésor du cœur. L'aperçu ne le dit jamais (0 fois sur 64). Dans 8 cas sur 64 il écrit même « Poussée · effet : ton
sucre ne change pas ».

Exemple : trancher, graine 64, tic 1 839. Le Trésor passe de 15 S à 0. Autres cas : assaut 61 (2 297), assaut 64 (1 418, 1 614, 1 724), ecran 64
(2 421), vivres 64 (2 304 et 2 531). La feuille de l'épingle, elle, écrit le prix (`coutPoussee` : « Poussée : coûte … S »). Avant la tâche, l'aperçu taisait déjà
ce coût, mais il ne disait rien de faux.

Preuve : `node $C/scripts/apercu.mjs <tête> trancher 64 14` ; `node $C/scripts/morsures.mjs <tête> trancher 64` (champ `tres` : avec et sans l'ordre).

Correction : écrire « Trésor : 15 S de moins » avec `coutDePoussee`, qui existe déjà (`offre.js`), et ne jamais écrire « ton sucre ne change pas » pour
une Poussée. La décision 181 (c) a retouché cette fonction (`effetNomme`) sans ce cas.

### 3. « Contre Azur », quand c'est surtout un reste gris qui use (280 fois sur 1 988, 14 %)

Une seule cellule vivante d'Azur qui touche suffit pour que l'écran accuse « Azur », même si les restes gris font presque toute la force. C'est la
confusion que le point 5 devait lever. À l'inverse, « contre un reste » est toujours vrai (168 fois sur 168).

Exemple : journal neuf-d, graine 14, tic 2 571, en (57,61) : « Ta cellule tombe dans 1 pouls contre Azur » ; le reste gris fait 74 % de la force. La
rupture a le même défaut, mais plus rare : « usé au contact d'Azur » est surtout dû à un reste 2 fois sur 18.

Preuve : `node $C/scripts/verite.mjs <tête> neuf-d 14` ; `node $C/scripts/lire.mjs $C/out/v1 25`.

Cause : `ressenti.js`, `relever`, `if (!estReste(vue, j)) face.vif = true;`. Correction : compter les voisines vivantes et les voisines grises, et dire
« contre Azur et son reste » quand il y a des deux, ou nommer le plus nombreux. La décision 183 (a) va écrire « ce bras s'use contre Azur » : elle
aura la même faute si elle lit la même chose.

### 4. « Tes veines ont épaissi : Entretien − N S » : le nombre est toujours trop grand (22 fois sur 22)

Le nombre écrit est toute la hausse de l'Entretien, pas la part des veines. Dans 15 cas sur 22 il vaut au moins le double de ce que les veines coûtent.

| Partie, tic | L'écran dit | Les veines coûtent en plus |
|---|---|---|
| neuf-e 21, 2 459 (le coup « 4:06 » du rapport) | 3 S | 2,2 S |
| neuf-d 13, 1 379 | 4 S | 1,9 S |
| neuf-e 22, 2 699 | 3 S | 1,4 S |
| ecran 38, 2 939 | 2 S | 0,6 S |

Le reste de la hausse vient du corps qui a grandi au même moment. La cause est la plus forte des deux, mais le nombre est faux.

Preuve : `node $C/scripts/lire-gain.mjs $C/out/v1`. Cause : `ressenti.js`, `direGrandi`, `veinesEpaissies(s)`.

Correction essayée dans `$C/corr` : écrire `Math.round(veines)`, ou `Math.round(tissu)` pour « Ton corps a grandi ». Le coup « 4:06 » dit alors − 2 S. Deux
essais de `gain-172` portent le nombre d'avant et sont à refaire.

### 5. La lumière de la Lame montre où passer, pas ce qui sera coupé

La décision demande d'éclairer « les cellules d'Azur qu'elle peut trancher », et le rapport dit « la zone où elle coupe ». Ce n'est pas ce que la
lumière montre. Un trait qui touche la zone coupe aussi tout ce qu'il traverse au-delà. Sur 3 649 cellules d'Azur tuées par mes traits acceptés,
2 487 (68 %) étaient éteintes ; 280 traits sur 738 n'en ont tué que d'éteintes. Sur la capture `g21-0633-lame-armee.jpg`, une poignée de cellules
d'Azur brillent près du mur ; la coupe de ce moment-là en tue 13.

Le danger est l'inverse de « Trop loin » : le joueur peut croire qu'il n'atteint que ces quelques cellules. Le rapport (§ 8) dit que le sol est éclairé,
pas que la coupe dépasse la lumière.

Preuve : `node $C/scripts/lame.mjs <tête> trancher 82 25 60` (champs `tuees`, `tueesEteintes`, `traitsEteints`).

Correction : un mot à la ligne d'aide, « passe par la lumière : tout le trait coupe ». Ou bien, pendant qu'on trace, éclairer les cellules d'Azur sous le
trait dès qu'il est accepté.

### 6. « Il use encore ce qui le touche », alors qu'il n'use rien (32 % du temps)

Sur 1 330 relevés où un reste nommé touche le corps du joueur, 432 n'ont aucune cellule du joueur qui perd, et 184 aucune force au contact. La phrase est
alors fausse, ou au moins trop forte.

Preuve : `node $C/scripts/lire.mjs $C/out/v1` (ligne `restes`). Correction : garder « il use encore ce qui le touche » quand une cellule du joueur qui le
touche perd (champ 21) ; sinon « Reste d'Azur : coupé de son cœur ».

### 7. « Une image n'alloue rien de neuf » est mesuré là où aucune cause n'est écrite

L'essai `ecran-allocations` redessine l'Éveil, sans rivale, sans combat, sans Lame armée. Il est vert (93,5 octets, nombre rejoué). Sur une vraie mêlée
(journal neuf-d, graine 13, tics 2 120 à 2 219, 1400 × 966), un redessin alloue bien plus :

| Octets par redessin | avant la tâche | après |
|---|---|---|
| la même trame redessinée | 9 600 | 16 700 |
| une trame neuve à chaque image | 18 900 | 29 300 |

Le défaut est ancien, mais la tâche l'a presque doublé. Presque tout vient de `etiquette`, dans `placerRessenti` (`ressenti.js`) : dix places neuves par
texte et par rang, maintenant sur trois rangs. À 60 images par seconde, cela fait environ 1 Mo par seconde. Le temps d'un dessin, lui, ne change pas
de façon visible (0,3 ms avant et après). La lumière de la Lame n'ajoute rien.

Preuve : `node --expose-gc --no-concurrent-recompilation --min-semi-space-size=128 --max-semi-space-size=128 $C/scripts/alloc.mjs <tête> d 13 2120`, puis
avec `$C/avant` ; l'origine avec `alloc-ou.mjs`. Correction : garder le tableau des places, et ajouter une fenêtre de combat à `ecran-allocations`.

### 8. Des baisses du gain restent sans cause, et le flocon vide se dit en retard

Sur 103 baisses d'au moins 5 S en deux pouls (28 parties), 21 ont leur cause à l'Économie, 22 une rupture écrite sur la carte, 60 rien. Parmi ces 60 : 33
pertes ou échanges au combat, 15 flocons qui donnent moins sans être vides, 8 flocons vides. Ces 8 se disent, mais un pouls plus tard : 6 s après la
chute. Exemple : assaut 31, le gain passe de 11 à 3 au tic 1 499, la phrase vient au tic 1 559. La décision ne demandait que le flocon vide : c'est une
limite à écrire dans le rapport, plus qu'une faute.

Preuve : `node $C/scripts/lire-muets.mjs $C/out/v1 20`.

### 9. Petites choses

- **Une flèche sans un mot.** Un cœur repu (Trésor plein) qui marche garde sa flèche à moitié effacée, sans étiquette : 30 relevés sur 121 dans trancher
  33 (tics 3 361 à 3 651), 15 sur 237 dans assaut 31. La règle est ancienne, mais c'est un cœur qui bouge sans cause écrite. La phrase courte de 181 (a),
  « Ton cœur part manger », irait bien là.
- **Essais vus échouer avant la fin de leur chargement.** À `2e6bcffc` (`lame-172`, `coeur-172`) et `b4f59c62` (`gain-172`), l'échec est un import qui manque.
  Aucune affirmation n'a donc été vue fausse avant le code, et le commit de code retouche ensuite ces trois fichiers. Les sabotages compensent.
- **« Ta Morsure n'a pas encore pris : N s ».** Sur 38 traits au hasard, 2 étaient encore refusés au bout des N secondes (graine 21, tics 1 786 et 2 153).
- **Dix sabotages à moi survivent** (voir plus bas). Le plus parlant : la direction du flocon vide n'est essayée que vers le nord-ouest, où échanger est et
  sud ne change rien. « Ton flocon vers l'est » pourrait donc devenir « vers le sud » sans qu'un essai le voie.

## Ce qui est juste

- **L'aperçu (172-2).** 534 ordres au hasard (321 coupes chez soi, 74 chez Azur, 75 Morsures, 64 Poussées, 16 parties), comparés à la règle jouée un
  pouls avec et sans l'ordre, Azur décidant. Le nombre « à toi » s'écarte de plus d'une cellule 1 fois, celui d'Azur 3 fois. Les écarts viennent d'une
  décision d'Azur dans le pouls, que l'aperçu ne joue pas. Les treize coupes : 0 dite, 0 tuée, 31 mortes avec et 35 sans, comme écrit.
- **La zone de la Lame (172-3).** 10 530 traits au hasard, 183 états, dont 73 avec une Morsure posée, 48 avec un bras ouvert et 58 sans Appel libre :
  aucun trait éclairé refusé « Trop loin », aucun accepté hors de la zone, aucun écart entre l'écran et la règle.
- **La flèche du cœur.** Sur 798 pas, 766 suivent le premier pas de la flèche, 28 sont le tout premier (annoncé par « il part dans 1 pouls »), 4 vont
  ailleurs. Le bout est atteint 49 fois sur 61.
- **À qui est ce qui s'use.** Le compte et le côté sont justes. 98 % des morts au contact (1 419 sur 1 451) sont annoncées avant.
- **Le flocon vide.** La cause et le nombre sont justes dans les 28 cas vus.
- **Aucune règle du monde ne change.** Quatre journaux de joueurs neufs, quatre parties à Premier contact, une au Détour, une à La lampe, des deux côtés :
  les empreintes sont identiques, une tous les cent tics (`cmp $C/out/emp-avant.txt $C/out/emp-apres.txt`).
- **Recompilations.** 0 après le tic 1 000 sur `contact`, `duelMiroir` et `disque`, comme écrit. Sur le lieu entier, 30 et 32 au lieu de 31 et 34 avant.
- **Les places.** À 1400 × 966, aucune cause de combat, de rupture ou d'usure n'est cachée faute de place dans quatre parties. À 390 × 844, 21 combats
  sur 507 le sont.
- **Essai puis code.** Cinq paires rejouées, six fichiers : tous rouges sur le commit d'essai, tous verts sur le commit de code.
- **La décision 181.** Essais vus échouer (cinq sur cinq sur le code d'avant), puis verts. (b) L'annonce « il part dans N pouls » est tenue 14 fois sur 15 dans dix
  parties (démentie une fois : ecran, graine 45). (c) Le sens des mots est juste : une dépense qui baisse se dit « de moins ».
- **La décision 183 (d).** J'avais trouvé de mon côté que « Plus rien à manger ici » était faux : dans 10 parties sur 10, au premier départ du cœur, le flocon
  sous lui avait encore 93 à 181 S. L'auteur l'a vu et corrigé avant moi. « Peu de sucre arrive ici » est vrai par la règle même. Son compte se rejoue : 38
  pouls faux sur 102 avant, 100 vrais sur 102 après.
- **Nombres rejoués.** 93,5 octets, trame de 1 031 792 puis 1 044 932 octets, 261 fichiers vérifiés, 77 sabotages au relevé, tous pris.
- **Mes sabotages.** Vingt, tous différents des 77 : 9 pris, 1 sans effet visible, 10 qui survivent, aussi avec quatre à douze fichiers d'essais voisins.
  Ce sont des trous d'essais, pas des fautes du code. Survivent : le chemin du cœur publié dès la deuxième faim ; le bord non figé du témoin (mode `local`, que
  la page n'emploie pas) ; une Morsure qui mord à 18 cellules au lieu de 6 ; un combat des deux côtés marqué « reste » ; une Morsure d'Azur seulement
  annoncée qui « mord » déjà ; un reste neuf nommé avant celui qui touche ; « pas encore pris » dit d'une Morsure qui a pris ; le conseil du bras
  d'une Morsure sur le bouton gris ; la lumière de la Lame gardée d'un tic à l'autre ; et la direction du flocon vide.

## La CI

Aucune CI n'a fini sur le code final. Celles de `51349e4e` et de `47e70747` ont été annulées par l'envoi suivant. Celle de `93db1e77` (51821387248) tourne
encore. Celle de `04240e6a` a bien les six rouges de la dette seule, sur 3 608, comme le rapport l'écrit. La dernière finie (`3a11c20c`) en a 8 sur
3 610 : la dette, et deux à l'auteur (« 123 (d) mutation invalide » et la fumée de `mutations-s2c2`). Ces deux-là sont verts chez
moi à `47e70747` (`juger-mutation`, `sondes-s2c2`), avec douze autres fichiers touchés par la branche et les 87 motifs de `mutations-s2e --verifier`. La suite
entière reste à lire quand la CI aura fini.

## Non vérifié

- « Mordue par Azur » : la phrase n'est jamais parue dans mes 28 parties. Elle est écrite comme celle du défaut 1 et peut avoir la même faute.
- Le temps par image de l'aperçu (8,2 ms, 9 images) : ma machine était quatre fois trop chargée (13 ms, 16 images). Je ne peux ni confirmer ni nier.
- La vraie page : j'ai lu les captures de l'auteur, je n'en ai pas refait. Les phrases viennent du modèle que la page dessine.
- Les lieux autres que Premier contact, pour les causes. Les dix-huit motifs anciens et les 77 sabotages n'ont pas été rejoués, seulement lus.
- Les dix sabotages neufs de la décision 181 (série D), et les 126 sabotages voisins que le rapport ajoute : pas rejoués.
