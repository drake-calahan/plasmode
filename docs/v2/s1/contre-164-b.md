# Seconde contre-épreuve de la réunion 163 (décision 164), après ses corrections

Agent des contre-épreuves, qui n'a écrit aucun commit du lot. Tête éprouvée : `claude/ordre-juste` = 6cbef507 ; base : 685e546f, le commit de `contre-164.md`. Copies propres et jetables. Tout est joué **sous charge**
(`nice -n 19`, 4 cœurs partagés). La suite complète est lue dans la CI.

**Verdict : tenu.** Les deux défauts majeurs sont corrigés, chacun reproduit avec mes propres tirages ; les trois mineurs aussi. 168 (a), (b) et (h) sont faites. Chaque essai a échoué sur le code d'avant, et chaque correction ôtée fait échouer
un essai. L'auteur n'a rien refusé ; son seul écart à la lettre (168 b) est fondé. Restent quatre mineurs neufs, rares, dont un né de ces corrections. Aucun ne retient la publication.

## 1. Les défauts de la première contre-épreuve

| Défaut | Ce que j'ai rejoué | Résultat | Verdict |
|---|---|---|---|
| **D1, 165 (a)**, critère 165-1 | la vraie page, 390 × 844, `CRAN=0`, 200 glissers par scène, **mon tirage** (graine 5165), rien mis à part sinon les épingles du joueur et les flocons libres | fil mince **200 sur 200** (41 sur 41 sous une épingle d'Azur) ; front **195 sur 200** (59 sur 64), pour 190. Les 5 manqués : ton corps est plus près du doigt qu'elle | tenu |
| **D1, 165 (b)** | `cartes-163.mjs`, vivres, trancher, assaut, graines 1 à 10 ; les mêmes plans, graines 21 à 30, avec mon script ; la carte sur la vraie page, relue aux deux tailles | 23 victoires par la faim puis 18 : **0 sans ligne**, jamais deux. Sur 32 lignes qui comptent les flocons, 30 disent les nombres de la logique ; les deux autres sont n2 | tenu |
| **D1, 165 (d)** | `EXCEPTIONS_TACHES`, et une entrée de plus par mutation | 4ab3d8f y est, seule sous cette décision ; une seconde fait échouer deux essais | tenu |
| **D2**, le bout délié (168 b) | graine 5, tic 2120, Morsure en (64, 61) ; la page à 2:37 ; toutes les cellules d'Azur près du corps, avant et après | il prend toujours **2,64 S**, 0 sans la Morsure ; la page écrit « Ce bout est délié. Recouds-le d'abord. », avec [Appel jusqu'ici] et [Mordre quand même]. Le rapport et l'en-tête du module disent maintenant qu'il mord | tenu |
| **168 (a)** | les essais de `delais-168.test.mjs`, le code, trois mutations à moi | « Azur mordra ici dans 6 s », lu dans la donnée ; un délai arrondi au-dessous ou figé est pris | tenu |
| **168 (h)** | c9ec3e72 rejoué sur le code d'avant ; la CI | l'essai de `coeurIrait` échoue avant (1 sur 11), passe après ; J2-43 b vert dans la CI | tenu |
| **m1**, sept gardes sans essai | F1 à F7 de `mutations-164.mjs` | **7 sur 7 prises** ; elles passaient toutes | tenu |
| **m2**, un compte tu | `lot-164.md`, « Écarts » | dit (30 sur 97) | tenu |
| **m3**, un commentaire inexact | `portee-morsure.js`, en-tête | corrigé : « à la fin de chaque pouls, une fois par 60 tics » | tenu |

**L'écart déclaré est justifié.** 168 (b) demandait « Ce bout est délié : il ne mord pas. Recouds-le d'abord. ». La moitié du milieu est fausse (D2) et la décision a pour titre « l'écran ne ment pas ». Sans elle, la phrase est vraie. C'était l'une des deux voies que
je proposais.

## 2. Rien d'autre n'a bougé

| Critère | Résultat sur 6cbef507 |
|---|---|
| **163-1**, 1400 × 966, 100 points par scène, mon tirage (5163) | Morsures et feuilles **100, 99 et 100** ; sol nu : 0 et 0 |
| **163-2** | **7 sur 7** ; 2:37 dit « délié », 4:00, 4:07 et 4:20 « Trop loin » |
| **164-1**, 390 × 844, 100 points douteux, mon tirage (5164) | **0 Appel, 100 feuilles, 100 offrent les deux**, 97 [Appel au flocon] en tête |
| **164-2** | les six : 2 mordent, 4 dites avant, identiques au relevé ; 100 Morsures au contact, graines 11 à 20 : **0 fausse alerte**, 66 mordent |
| **162-1**, graines 1 à 10 | attendre 1, attendre3 3, vivres 10, trancher 8, assaut 6 ; **50 parties sur 50 identiques** au relevé du lot : 168 (f) ne se déclenche pas |
| Politique d'écran, graines 1 à 20 | **20 sur 20** |
| `npm run verifier` | code 0, 250 fichiers |
| **CI de 6cbef507**, run 51748838684, tâche 159976763877, journal relu | **3 257 essais, 3 251 verts, 6 échecs** (668, 669, 854, 856, 857, 2982), exactement la dette nommée ; ni intermittent, ni sauté |

Le diff (42 fichiers, lus ligne à ligne) ne touche ni aux données, ni aux lieux, ni à `src/v2`. Aucun essai sauté ou retiré ; un titre allongé (la fumée de `mutations-164.mjs`, famille F). Les refontes citent leur forme d'avant. Les 26 messages portent les deux lignes de fin.

## 3. L'ordre des essais, et les mutations

Rejoué dans une copie, chaque commit d'essais sur le code d'avant, puis son code : ecd0b4ff **2 échecs sur 3**, f3472b00 3 sur 3 ; 93b01514 **1 sur 1**, 15e9b405 1 sur 1 ; cc33a8b9 **9 sur 13**, a33b3ad2 ses essais verts ; ab30f8c9 **2 sur 27**, dd04c998 27 sur 27 ;
286646d4 **1 sur 8**, d74c7f72 8 sur 8 ; d48af96b **3 sur 25**, b2424d64 25 sur 25 ; a42753d3 **1 sur 11** (la fumée ; les essais de m1 gardent un code déjà juste), eabc9756 11 sur 11 ; 411aa618 **2 sur 8**, aa591b0f 8 sur 8 ; c9ec3e72 **1 sur 11**. À la tête, les douze fichiers : 98 sur 98.
Une refonte tardive, déclarée : a33b3ad2 rompt 160 (j) et 159 (b), qui attendaient une ligne seule ; 7dc0f8df les refait après le code. Les deux restent aussi exigeants : ils demandent la seconde ligne après une faim, et une seule autrement.

- **De l'auteur** : B2 à B5 et F1 à F22, les seules dont le code a bougé, **26 sur 26 prises**.
- **À moi, 26** sur le code neuf : 15 prises (dont le filtre arrêté à la première épingle, le compte ajouté de trame en trame, les flocons d'une partie d'avant, la phrase « il ne mord pas », le bout délié hors du couloir). Onze survivent, rejouées contre un cercle d'essais plus large
  (22 à 225) sauf quand rien d'autre ne lit la ligne : trois sont équivalentes ou presque (une faim inachevée, une ligne vide, le mot « délié » au contact, que `touche` arrête déjà), une est n2, une est n3, six sont des gardes sans essai (n4).

## 4. Quatre mineurs neufs

**n1. Un coin fermé par une seule pierre passe pour un contact** (`src/interface/portee-morsure.js`, `approche`). Né de aa591b0f. Azur est en diagonale de ta cellule, et une des deux cellules du coin est une pierre : la règle refuse ce pas (`etrangere`, `contact.js`), la Morsure
ne prend rien. L'écran cherche d'abord un pas direct, puis deux pas ; par le côté resté libre, deux pas arrivent à elle, à une distance de 2 au carré, qui est celle d'un contact. Il se tait. À 685e546f il disait « Trop loin ». C'est 164 (b) à l'envers, en petit.

| Carte (le cœur à gauche, `1` toi, `2` Azur, `#` pierre), Morsure sur la première cellule d'Azur | 685e546f | 6cbef507 | la règle |
|---|---|---|---|
| `111.` puis `..#2222` : une pierre dessous | Trop loin | **rien** | ne mord pas |
| `111#` puis `...2222` : une pierre à côté | Trop loin | **rien** | ne mord pas |
| `111#` puis `..#2222` : deux pierres | Trop loin | Trop loin | ne mord pas |

Rare : 24 cellules d'Azur sur 114 996 (assaut, graines 1 à 20 ; une seule partie, graine 1, tics 3100 et 3120, Morsure en (78, 57) : 0 S en 15 s), 5 sur 53 968 pour la politique d'écran (une trame ; la Morsure y prend 1,96 S, une fois le corps venu), 0 sur 49 513 en tranchant, 0 sur 20 772 chez Carmin. Toujours à la brèche de l'anneau de pierre, là où l'on
assiège. Hors de ce cas, « elle la touche » se lit comme à 685e546f : 26 799 cellules sur 26 803 comparées, et les quatre autres sont celles-là. Remède, une ligne, les 225 essais voisins verts : dans la boucle à deux pas, `if (loin > VOISINE && loin <= A_L_IMAGE && …`.
L'essai existe à une pierre près (`portee-164.test.mjs`, « un contact par le coin que la pierre ferme »).

**n2. « Azur aucun » n'est pas toujours vrai à la fin** (`src/interface/ce-qui-a-compte.js`, `suivreTenus`). 165 (b) demande « ce que la trame montre à la fin », « les vrais nombres ». Le compte s'arrête à la dernière trame de sa merci, et la carte parle au présent. Sur 32 cartes qui
comptent les flocons (vivres, trancher, assaut, graines 1 à 30), **2 sont démenties par la carte finale** : vivres, graine 10, elle reprend un flocon de 324 S au tic 4501 et le tient encore à la fin, au tic 4560 (« tu tiens 3 flocons, Azur aucun ») ; assaut, graine 24, elle en tient deux au
dernier tic, contre un à toi. Le rapport (« Au directeur », n° 3) le dit du premier cas, mais « à ce tic même » ; c'est 6 s avant la fin. La cause écrite reste vraie : elle a bien passé 6 s sans flocon. Remède : le passé, comme la ligne voisine (« tu tenais un flocon qu'elle
visait ») : « Ce qui a compté : tu tenais 3 flocons, Azur aucun. Elle n'avait plus de quoi manger. »

**n3. Au glisser, ton cœur passe encore devant elle** (`src/interface/visee.js`, `rivaleGlissee`). 165 (a) : « Seule une épingle **du joueur** passe devant. » Le code n'ôte que l'épingle d'Azur ; un cœur, un site, un organe passent toujours, alors que son commentaire dit le contraire. Au
portrait, au palier de départ, l'aimant du doigt couvre quatre cellules autour de ton cœur. Quand elle le presse, **50 glissers sur 231** posés sur sa peau, plus près d'elle que de toi, partent en Appel (assaut, graines 1 à 10 : deux parties, 13 instants sur 719) ; 0 sur 235 à la souris, en
paysage. Exemple : graine 4, tic 2580, le doigt à 1,1 cellule d'elle et à 3,3 de toi : « Appel ». Le ruban le dit avant qu'on relâche, et 165-1 est tenu. 163 (a) faisait passer un cœur avant elle ; 165, plus récente, ne garde que l'épingle. Remède, une ligne :
`candidats.filter(c => c.genre === 'epingle')`. Les 225 essais voisins restent verts : aucun ne garde l'un ou l'autre sens.

**n4. Six gardes sans essai**, au code juste : l'anneau de son cœur au glisser (`visee.js`) ; le disque d'un flocon, pas son carré, et la pierre qui ne compte pas pour elle (`ce-qui-a-compte.js`, deux) ; une autre annonce d'Azur prise pour une Morsure
(`carnet.js`) ; une cellule à deux diagonales, qui n'est plus « à l'image », et de tes deux cœurs le plus proche, non le dernier (`portee-morsure.js`, deux).

## 5. Ce que je n'ai pas vérifié

Un vrai téléphone, un vrai rendu, un joueur neuf (163-6). La page est Chromium sans tête ; trois captures du lot regardées (la carte de fin aux deux tailles, le bout délié de 2:37), conformes.
Je n'ai pas rejoué J2-38, 163-3, 163-5 ni les cinq lieux à l'octet : dans `src/logique`, seuls `coeurIrait` (une condition ôtée) et l'adresse de `TENU_MIN` ont changé ; je cite l'auteur, qui les a rejoués. Le conseil du télégraphe n'a pas été vu dans une vraie partie, par moi non plus.

## 6. Au directeur

1. **Publier.** Rien de bloquant, rien de majeur. n1 à n4 peuvent aller à S1-2c2, qui rejoue déjà 163-1 à 165-1. n1 et n3 d'abord : une ligne et un essai chacun, sur ce dont le joueur s'est plaint.
2. **168 (b), la voie.** Garder la phrase d'aujourd'hui : vraie, courte, et recoudre est le bon conseil (une Morsure de bout délié prend 26 fois sur 73, puis le bout meurt). Une chose à savoir : elle se dit pour tout le couloir. Sur les cellules d'Azur près du corps, elle remplace « Trop loin » 169 fois sur
   4 714 pour la politique, 1 413 sur 7 591 en tranchant, 881 sur 5 643 à l'assaut.
3. **n3 demande ta décision** : 163 (a) et 165 (a) ne disent pas la même chose de ton cœur. Je lis 165, la plus récente. Au toucher, rien ne change : ton cœur ouvre sa feuille.
4. **7dc0f8df** (refonte tardive) : l'inscrire à `EXCEPTIONS_TACHES` au prochain registre. Elle est déclarée, et rend les deux essais plus exigeants.
5. **attendre3 et assaut** : rien de neuf, 169 (d) et T2b.
