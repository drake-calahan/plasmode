# Lot T2b-6 : l'écran conseille juste (décision 209, cahier du J3, § 0.91)

Un joueur qui suivait les conseils de l'écran gagnait moins souvent que le même joueur qui ne les suivait pas : 69 parties sur 100 contre 83, avec l'Appel qui va droit (T2b-1c).
Chaque proposition est jugée de deux façons : ce qu'elle annonce arrive-t-il, et la suivre fait-elle perdre ?

**Verdict.** Trois propositions sur cinq se taisent. [Tenir] n'était jamais vraie. [D'abord] l'était une fois sur trois et coûtait 13 parties sur 100. [Cœur] disait vrai et n'aidait à rien. Leurs gestes restent dans la barre.
Les deux autres restent, et une neuve paraît : « Ce bras tient : lève l'épingle ».
**À Premier contact, l'écran ne propose donc plus rien** : on ne conseille pas un joueur sur un plan qu'on ne sait pas gagnant. Le joueur `ordres` y joue, partie pour partie, comme `vivres` ; 209-2 est tenue.
Aucune règle du jeu ne change : rien dans `src/logique`.

## 1. Ce qui change

| proposition | avant | maintenant | pourquoi |
|---|---|---|---|
| [Tenir] « Ce bras s'amincit : tiens-le » | à 2:23 en ligne, à 1:20 avec l'Appel droit (médianes) | muette | 0 vraie sur 239 : une minute après, le bras est toujours là |
| [D'abord] « Tes bras se partagent : dis lequel passe d'abord » | à 1:24, à 1:13 | muette | le bras montré y va seul deux fois sur trois ; l'autre fois l'Appel s'use, et le geste n'y change presque rien (§ 4) |
| [Cœur] « Ton cœur a faim ici : rapproche-le du flocon, c'est gratuit », ou « Peu de sucre arrive ici… » | | muette | 162 vraies sur 196 (83 %), et la suivre n'aide à rien : 80 parties contre 83 sur 100 (§ 3) |
| [Relier] « Le scalpel va couper ce bras : relie-le à l'autre » | rien sur l'Appel qu'elle prend | « … · 1 Appel » | 209-3 ; 56 vraies sur 56 au Détour |
| [Route] « La Route est un Appel qui passe par où tu veux » | | pareille | ne sort ni à Premier contact ni au Détour (elle sort au Dédale) |
| [Lever] « Ce bras tient : lève l'épingle » | n'existait pas | une minute après un [Tenir] posé | 209-3 : l'Appel pris se rend |

[Lever] a son bouton dans la bulle : il lève l'épingle sans ouvrir de feuille. Elle se tait si le bras n'est plus relié à ton cœur, ou si [Tenir] y attire encore ton corps. Gardée exprès, la même épingle ne fait parler l'écran qu'une fois.

## 2. 209-1 : ce qu'elle annonce arrive-t-il, à qui ne la suit pas ?

`node tools/sondes/conseils-209.mjs [--lieu detour] [--fige]`. Borne : deux fois sur trois. « Figé » : l'avis lu, le joueur laisse ses Appels comme ils sont une minute.

| proposition | v2 en ligne (7e789164), 60 parties | Appel droit (c78dd28d), 60 parties | Appel droit, 120 parties neuves, figé | verdict |
|---|---|---|---|---|
| Tenir, Premier contact | 0 sur 60 | 0 sur 60 | 0 sur 119 | se tait |
| D'abord, Premier contact | 3 sur 52 | 14 sur 34 | **38 sur 120** | se tait |
| D'abord, Le détour | 0 sur 50 | 0 sur 55 | | se tait |
| Cœur, Premier contact | 59 sur 102 (58 %) | 73 sur 89 (82 %) | **162 sur 196 (83 %)** | vraie ; se tait quand même (§ 3) |
| Relier, Le détour | 58 sur 58 | 56 sur 56 | | reste |
| Route | jamais dite | jamais dite | jamais dite | reste, non jugée ici |

Les avis dont la minute ne se lit pas (la partie finit, l'épingle est levée par le joueur) ne comptent pas. Relevé : `releves/t2b6-conseils.jsonl`.

## 3. 209-2 : la suivre fait-elle perdre ?

`node tools/sondes/plans-contact.mjs --plans ordres,vivres [--sauf …] [--coeur]`. Le joueur `ordres` est le joueur `vivres`, qui suit en plus tout ce que l'écran propose.

**[Cœur], suivi pour de bon**, graines 501 à 600, l'Appel droit (4caa1177). Relevé : `releves/t2b6-coeur.jsonl`.

| parties | cœur mené au flocon | cœur resté chez lui | par paires |
|---|---|---|---|
| les 100 | 80 | 83 | + 5, − 8 (p 0,29 à un sens) |
| 85, où il arrive au flocon | 69 | 69 | + 5, − 5 |
| 12, où il s'arrête en chemin | 8 | 11 | + 0, − 3 |
| les 100, mené au flocon le plus riche | 76 | 83 | + 8, − 15 (p 0,11 à un sens) |

- **Un cœur du joueur qui a faim ne perd rien.** Sa faim rend sa marche gratuite, et c'est tout. Seul le cœur d'Azur paie la sienne. L'écran montrait un problème qui n'en est pas un.
- **Ce qui coûte est l'arrêt en chemin.** La marche est gratuite, et le flocon de départ est vide avant l'avis. Mais quand le bras du flocon visé est coupé, l'ordre tombe, et le cœur reste au milieu. Douze parties, c'est peu ; tout l'écart vient de là.
  - 551 : il part vers le flocon de côté et s'arrête après 7 pas. Le centre riche se perd à 3:25, pour toujours ; sans ce voyage, il n'est jamais perdu.
  - 575 : il part vers le centre et s'arrête après 4 pas, Azur a coupé ce bras. Le centre revient à 9:35, trop tard ; à 4:55 sans ce voyage.
  - 597 : il arrive, mais le centre se perd à 3:30, pendant qu'il marche, et ne revient pas ; sans ce voyage, il tient depuis 3:05.
- **Aucune condition ne le sauve.** Sans le suivre, le cœur souffre pour de bon 7 fois sur 97 : 2 meurent, 5 corps fondent d'un tiers. Le suivre y gagne 1 partie, ne pas le suivre 1 aussi. Et la meilleure des conditions essayées (trésor, revenu, taille, distance d'Azur, flocons tenus) les annonce 1 fois sur 6.

Restent : l'étiquette sur le cœur, la case [Cœur], et « Ton cœur ici » sur la carte quand le joueur arme la case.
Que la faim du cœur coûte quelque chose est une règle, pas un texte : à décider.

**Le jugement sur 1301 à 1500 ne disait rien de [Cœur].** Il donnait 144 parties sur 200 à `ordres` et 155 à `vivres` (p 0,061), et ce rapport y lisait le prix de [Cœur]. C'était faux : la sonde envoyait le cœur à la cellule d'à côté, sur le flocon vide de sa naissance. Aucune partie n'y suit [Cœur]. Corrigé (405fdd0a). Tous les nombres « ordres » d'avant ont ce défaut, ceux de 191 et de 201 aussi.

**[Tenir] et [D'abord], pour en arriver là**, sur les graines de réglage 501 à 600 (gagnées sur 100) :

| joueur | v2 en ligne (7e789164) | Appel droit (25f07b49, puis c78dd28d) |
|---|---|---|
| `vivres`, qui ne suit rien | 85 | 83 |
| `ordres`, la première mesure (il levait la plus vieille épingle, le centre) | 82 | 43 |
| `ordres`, il lève l'épingle qu'un joueur lèverait | 81 | 69 |
| le même, [Tenir] muet | 84 | 68 (25f07b49) et 69 (c78dd28d) |
| le même, [Tenir] et [D'abord] muets | 86 | **82** |
| le même, [Tenir] et [Cœur] muets | 87 | 68 |

- **26 des 40 parties perdues venaient de la sonde**, pas de l'écran : pour obéir sans Appel libre, elle levait l'épingle la plus vieille, celle du flocon riche. Elle lève maintenant celle qu'un joueur lèverait (`quiLever`) : un bras arrivé sans flocon plein dessous, sinon celui qui avance le moins.
- **[Tenir] ne coûtait donc presque rien une fois bien obéi** ; il se tait parce qu'il est faux.
- **[D'abord] coûte 13 parties sur 100 à lui seul.**
- Dans ce tableau, « suivre [Cœur] » voulait dire un pas de côté (l'erreur ci-dessus) : il ne dit rien de [Cœur].
Relevé : `releves/t2b6-ordres.jsonl`.

## 4. [D'abord] : les deux idées essayées pour le sauver

La décision demandait de le rendre juste avant de le faire taire, avec deux idées : l'Appel n'avance plus alors qu'un autre bras avance ; et il mène au flocon le plus riche. Six conditions ont été jouées, sur l'Appel droit.

| condition, en plus de celle d'avant | parties gagnées (501 à 600) | dite, vraie (graines 61 à 180, joueur figé) |
|---|---|---|
| rien (celle d'avant) | 69 | 120 fois, 38 vraies |
| a : dix secondes sans un pas, un autre bras avance | 78 | |
| b : a, et le flocon le plus riche | 83 | |
| c : b, à quinze secondes (les deux idées) | 83 | **16 fois, 14 vraies** |
| d : le flocon le plus riche, seul | 82 | |
| e : quinze secondes sans un pas, seul | 75 | 120 fois, 70 vraies |
| f : a, à quinze secondes | 81 | 51 fois, 45 vraies |

**Ce qui coûtait était le flocon montré** : d suffit à retrouver 82. **Et les formes vraies ne servent presque à rien** : suivi, [D'abord] mène le bras au bout en une minute 3 fois sur 10 (c) et 3 fois sur 20 (f) ; sans lui, sur les mêmes avis, 2 fois sur 10 et 0 sur 20.
L'Appel est alors à douze secondes de s'éteindre, et [D'abord] ne remet pas son usure à zéro. Plus tôt, le conseil est faux deux fois sur trois.
Il redeviendrait utile si « d'abord » rendait du temps à l'Appel. C'est une règle, pas un texte : à décider.

## 5. 209-3 : un Appel pris se dit, et se rend

`node tools/sondes/rendre-209.mjs [--garde | --relier]`, 60 parties par ligne. Relevé : `releves/t2b6-rendre.jsonl`.

| mesure | v2 en ligne | Appel droit |
|---|---|---|
| [Tenir] posé, « Ce bras tient » se dit | 59 sur 60 | 57 sur 60 |
| … l'épingle levée, le bras est encore là une minute après | 59 sur 59 | **54 sur 57** |
| … l'épingle gardée, le témoin | 59 sur 59 | 54 sur 57 |

L'épingle levée ou gardée, le même nombre de bras tombe : l'avis est vrai, et l'Appel servait à rien.
**Relier n'a pas sa phrase pour rendre l'Appel, et c'est voulu.** Au Détour, son passage reste nécessaire jusqu'au bout dans 45 des 50 parties où il s'ouvre. Dans les 5 autres, il devient de trop par moments, et un second scalpel peut encore venir. Dire « lève-le » serait un mauvais conseil.

## 6. Vu sur la vraie page

| taille | vu |
|---|---|
| 1400 × 966 | la partie où [Tenir] sortait à 2:20 : sur v2 la bulle et sa case qui bat (`captures/t2b6/avant-tenir-1400.jpg`), sur le lot rien, puis [Cœur] (`apres-tenir-1400.jpg`), qui se tait depuis ; « Ce bras tient : lève l'épingle », son bouton lève la bonne épingle (`lever-1400.jpg`) ; console vide |
| 823 × 707 | Le détour : [D'abord] sortait à 0:50 (`avant-dabord-823.jpg`), plus rien ; [Lever] pareil (`lever-823.jpg`) ; console vide |
| 390 × 844 | les mêmes, le bouton fait 44 px de haut (`lever-390.jpg`) ; console vide |

À 390 px, une bulle de première rencontre peut occuper la place : [Lever] attend qu'elle parte.

## 7. Essais et mutations

- Essais vus échouer, seuls dans leur commit : 6b94a2ab, 56b2197d, 50d7b58c, puis cc60e5ba pour [Cœur] ; codes c04dd21c, 975eacde, 07589716, 1eb7681d. `tests/conseils-209.test.mjs` (15), `tests/sondes-t2b6.test.mjs` (6 fumées).
- `tools/sondes/mutations-t2b6.mjs` : **26 mutations, 26 prises** (`releves/t2b6-mutations.jsonl`). R12 survivait : un essai de plus (gardée exprès, la même épingle ne fait parler l'écran qu'une fois).
- Pour [Cœur] : cinq mutations d'avant ôtées, leur code n'est plus là (P16 et P17 de s2c3, R2 et R3 de s2f, C16 de t2b1a) ; B8, P24, C10 à C12 refaites et rejouées.
- Mutations d'avant : P6, P13 et P24 refaites, P4 suit son motif, les autres P rejouées. **P22 survit, et survivait déjà sur 7e789164** : sa garde (la bulle au portrait trapu) ne joue qu'à une taille absurde, 320 × 330 ; son relevé d'avant la disait prise à tort.
- Une ligne muette garde sa place dans la table (`texte: null`) : l'ordre des lignes porte le masque de bits que la page garde d'une partie à l'autre. [Lever] vient à la fin.
- CI : c04dd21c, 975eacde et 07589716 ont les six dettes connues, rien d'autre ; 391e8739, le commit de [Cœur], de même (run 52006773745). Dans la réunion (4caa1177), l'essai de 190-3 joue quatre secondes de plus : la bulle de [D'abord] tenait trente de ses images.

## 8. Ce qui reste

- **La borne vaut pour chaque lot qui touche le corps.** [D'abord] coûtait 2 parties sur 100 en ligne, et 13 avec l'Appel droit : un lot de règles peut rendre mauvais un conseil qu'il n'a pas touché.
- **Un joueur supposé parfait** : `ordres` obéit deux secondes après, sans jamais se tromper de place. C'est la borne haute de ce que l'écran peut apporter ou coûter.
- **[Cœur] se tait aussi au Dédale et à La lampe**, où la même règle vaut et où rien n'a été mesuré. Au Dédale, le carnet dit toujours une fois que ton cœur a faim et comment le mener.
- **[Route] n'est pas jugée** : elle ne sort dans aucun des deux lieux mesurés.
- Relier ne dit pas quand rendre son Appel (§ 5) : aucun moment sûr n'a été trouvé.
