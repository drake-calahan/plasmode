# Lot T2b-1c : l'Appel va droit (décision 199 b, cahier du J3, § 0.81)

Le joueur : « des bras qui partent sans contrôle de ma part ». Le septième joueur neuf l'a revu au premier ordre de sa partie : l'épingle est droit à l'est, le bras part à 45° vers le bas, la dépasse de onze cases et remonte.
Un Appel garde maintenant son passage, tendu à la pose, et son bras le suit.

**Verdict. 199-2 et 199-3 sont tenus, sur les graines de la mesure et sur quarante graines jamais lues. Toutes les bornes de 191 (d) sont tenues, que la règle serve le joueur seul ou le joueur et Azur.** La règle vaut donc pour les deux.
- Une cellule sur quatre naissait à plus de quatre cases du passage (23,9 %). Il en reste **une sur deux cents** (0,4 % et 0,5 %).
- Un Appel seul, à Premier contact, touche son flocon à **46,6 s** au lieu de 68,6.
- À surveiller : le plan « vivres », 151 parties gagnées sur 200 au lieu de 167 (p = 0,076). Contre la base d'avant T2b-1a (173), les deux lots ensemble coûtent + 21 − 43, p = 0,008.

## 1. Pourquoi le bras partait à 45°

La pointe ne lisait que la distance à l'épingle, une voisine après l'autre. Un pas en diagonale approche de 7, un pas droit de 5 : elle prenait donc toutes ses diagonales d'abord. L'élan de sa naissance lui faisait ensuite manquer son tournant.
Chaque volet ôté à son tour, sur les parties de la mesure (part des cellules nées à plus de quatre cases du passage ; 23,9 % sans rien ôter) :

| volet ôté | loin | | volet ôté | loin |
|---|---|---|---|---|
| l'élan et la diagonale | **11,5** | | la prime du gisement | 22,7 |
| l'élan de naissance | 15,2 | | l'odeur des autres flocons | 23,7 |
| la diagonale | 21,6 | | le mucus | 24,0 |
| le terrain | 21,3 | | le bruit | 27,2 |
| | | | l'étalement du front | 34,8 |

L'odeur n'y est pour rien. Ôter les deux causes ne suffisait pas (11,5 % pour 10) et changeait tout le corps, pas seulement les bras commandés. La règle rendue ne touche ni à l'un ni à l'autre.

## 2. La règle

| point | avant | maintenant |
|---|---|---|
| le chemin d'un Appel | aucun : la distance à l'épingle, case par case | à la pose, le plus court passage ouvert, du corps à l'épingle, tendu comme un fil : une ligne droite tant que rien ne la ferme |
| hors de lui | une case vaut une case | une case en coûte deux. Le bruit, l'élan, l'odeur et le grain du sol jouent comme avant : le bras ondule à une ou deux cases de la ligne et y revient |
| à quatre cases de l'épingle | | l'Appel est arrivé : une case y vaut une case, le bras s'étale et prend le flocon comme avant |
| le bras qui sert | le plus proche à cet instant | celui du passage, et il le reste. Un autre le prend s'il coupe le passage plus loin que lui |
| quand il se refait | | l'épingle bouge ; une autre se montre dessus ; plus aucune de ses cellules n'est au corps. Au plus une fois par seconde |
| ce qui le ferme | | les murs, et les corps d'une autre **que le joueur a vus**. Une rivale dans l'ombre ne ferme rien : le bras va droit dessus, et le passage se refait dans la seconde où elle se montre. Les murs se voient partout à l'écran |
| tout est fermé | | le plus court par les murs seuls |
| une Route | son couloir | le même prix, le long du chemin que l'écran montre |
| Azur | la même que le joueur | la même que le joueur |

La règle est une donnée du lieu, `appelDroit`, à 1 dans Éveil, Le détour, Premier contact et La lampe. **Le dédale et Carmin gardent l'ancienne règle** : ils n'ont pas le service relatif, dont elle dépend.
Le passage et le bras sont dans l'instantané et dans la sauvegarde. Une vieille sauvegarde de ces quatre lieux les prend au chargement, tracés du corps de cet instant. Une partie d'avant S1 garde sa règle.

Pourquoi quatre cases : sans cette fin, le bras étroit touchait le flocon sans le prendre, et l'écran tombait à 13 sur 20. Le nombre est choisi sur les graines 401 à 480, qui n'ont rien jugé.

## 3. Le bras, avant et après (199-2, 199-3)

`tools/sondes/droit-199.mjs` : à Premier contact, un Appel seul, deux Appels, un Appel lointain après une minute ; et les flocons d'Éveil et du Détour.

| | ordres | arrivés | bras sur passage, médiane (1,15 au plus) | 95 % (1,4 au plus) | loin du passage (10 % au plus) | contact, médiane |
|---|---|---|---|---|---|---|
| graines 1 à 40, avant | 920 | 779 | 1,04 | 1,27 | 23,9 % | 75,7 s |
| graines 1 à 40, **après** | 921 | **835** | **1,02** | **1,12** | **0,4 %** | **68,1 s** |
| graines 341 à 380, jamais lues, avant | 920 | 772 | 1,05 | 1,31 | 23,9 % | 75,3 s |
| graines 341 à 380, **après** | 921 | **828** | **1,02** | **1,12** | **0,5 %** | **68,4 s** |

| graines 1 à 40, par cas | loin, avant | après | contact, avant | après |
|---|---|---|---|---|
| Premier contact, un Appel seul | 33,4 % | 0,3 % | 68,6 s | 46,6 s |
| Premier contact, deux Appels | 40,9 % | 0,5 % | 79,2 s | 71,6 s |
| Premier contact, un Appel lointain | 33,1 % | 2,3 % | 73,7 s | 62,8 s |
| Éveil | 9,5 % | 0,2 % | 56,4 s | 39,5 s |
| Le détour | 11,3 % | 0 % | 97,3 s | 83,3 s |

- **199-2 était déjà tenu avant** : il ne compte que les bras arrivés, et ne voit pas un bras qui part à 45° puis se rattrape. C'est 199-3 qui voit la plainte.
- La partie du joueur neuf (graine 41, deux Appels au tic 10) : le bras du milieu, 19 cellules sur 41 loin du passage, devient 0 sur 29 ; le contact passe de 87 à 74 s. Le gain y est plus petit que pour un Appel seul : deux bras se partagent le sucre.
- Sur les 1 266 ordres arrivés dans les deux versions, 57 arrivent plus tard, 15 de plus de dix secondes. 120 arrivent qui n'arrivaient pas ; 21 n'arrivent plus.

## 4. Les bornes (191 d), au banc distant

| 200 graines, 1 à 200 | borne | base (0d81e87e) | le joueur seul | **le joueur et Azur, rendu** | rendu, par paires contre la base |
|---|---|---|---|---|---|
| vivres | 120 au moins | 167 | 166 | **151** | + 28 − 44, p = 0,076 |
| trancher | 100 au moins | 112 | 123 | **116** | + 53 − 49, p = 0,77 |
| assaut | 100 au moins | 124 | 145 | **138** | + 53 − 39, p = 0,18 |
| attendre3 | 50 au plus | 38 | 16 | **21** | + 17 − 34, p = 0,024 : il en gagne moins, c'est le but |
| attendre | 20 au plus | 3 | 2 | **6** | + 6 − 3, p = 0,51 |
| écran, 1 à 80 | 68 au moins | 75 | 73 | **73** | + 5 − 7, p = 0,77 |
| écran, 1 à 20 | 19 au moins | 19 | 20 | **19** | |
| J2-38, Premier contact, 1 à 10 | 10 | 10 | 10 | **10** | |

J2-38 des trois autres lieux : 10 sur 10 à Éveil (tics 940 à 1 100), au Détour (tic 6 290) et à La lampe.

**« Vivres » est le plan le plus près de perdre.** Avec le joueur seul il rend 166. Les 15 parties d'écart viennent donc d'Azur : ses bras aussi vont droit. Rien ne tombe, la règle reste la même pour les deux ; si un lot suivant touche au sucre d'Azur, c'est ce nombre qu'il faut relire.

**« Attendre », de près.** Six parties gagnées sur 200. Cinq finissent entre les tics 2 210 et 2 760, la sixième au tic 5 700. Regardé à la graine 23 : Azur vise les deux flocons que le joueur tient déjà, le sien s'épuise vers le tic 2 480, elle n'en a pas d'autre et meurt de faim.
**« Attendre3 », de près.** 21 gagnées, au tic médian 5 580 ; les 179 autres perdent : 161 à la fin du temps, 10 sans cœur, 8 sans cellule. Aller plus vite à trois flocons ne suffit pas à gagner ; la première minute n'a pas ouvert de partie facile.

## 5. Le coût (192 a)

Un tracé à la pose, 0,3 ms, puis un par seconde au plus, seulement si le passage est à refaire. Rien ne s'alloue par tic.
Tic en mêlée, `cout-melee.mjs`, graines 1 à 5, neuf essais chacune, contre 0d81e87e :

| graine | médiane | moyenne | cellules du joueur à la fin, avant et après |
|---|---|---|---|
| 1 | 0,965 | 1,008 | 134, 143 |
| 2 | 1,043 | 1,106 | 131, 196 |
| 3 | 0,986 | 1,057 | 164, 162 |
| 4 | 1,026 | 1,055 | 128, 134 |
| 5 | 1,053 | 1,052 | 140, 147 |
| **ensemble** | **1,026** | **1,055** | |

Borne 1,10, tenue sur la médiane de chaque graine. La moyenne la touche à la graine 2, où le corps finit moitié plus gros. La sonde reprenait la scène avec le lieu de la copie d'avant : la règle neuve n'y aurait pas été mesurée. Chaque copie lit maintenant son propre lieu.
La trame a un champ de plus, le 59 : le bout du bras et les sommets du passage, par épingle.

## 6. Ce que l'écran dit

- **Le trait part du bras qui sert, et montre ce que ce bras fera.** Il est droit tant que le passage l'est à deux cases près ; au-delà, il le suit autour de la pierre ou de la rivale.
- **« Ton Appel repart de ce bras : il est plus près. »** La règle ne supprime pas le cas : un bras coupé recule, un autre devient le plus proche. La phrase se dit une fois par Appel. Dans sept parties regardées de Premier contact, 0 à 5 fois par partie, 75 Appels en tout, 18 phrases, la première à 1:19.
- **Un défaut d'avant, corrigé (190 e et S1-03).** Une petite rupture tue faisait taire, pendant une seconde, la grande part qui se séparait après elle : 46 cellules coupées sans un mot, Premier contact, graine 14. Elle se dit maintenant à sa place, ou « Passage fermé ici ».

## 7. Vu sur la vraie page

Premier contact, graine 41, l'ouverture du joueur neuf, aux tics 250, 410 et 860, à 1400 et à 823 de large, avant et après ; à 390 × 844, après. Le détour, graine 2, à 1400, avant et après.
- Avant : à 823, le bras part à 45° ; à 1400, une branche se perd ; au Détour, le trait passe droit par-dessus la pierre.
- Après : les deux bras vont droit à leur flocon. **Le corps reste vivant : ce n'est pas un trait de règle.** Le bras ondule, son épaisseur change, il s'étale autour du flocon. Au Détour, le trait contourne la pierre et le bras le suit.
- Les captures ne sont pas au dépôt.

## 8. Essais et mutations

- Neufs : `droit-199` (19 essais) et `sondes-t2b1c`, vus échouer avant leur code ; un essai de plus dans `neuf-190` pour la rupture tue.
- `tools/sondes/mutations-t2b1c.mjs` : **44 mutations, 44 prises** (`releves/t2b1c-mutations.jsonl`). R8, R12, G6 et S6 survivaient d'abord : quatre essais ajoutés. Dix d'avant, dont le code a bougé, rejouées et prises : 163b G7, s1d X1, s2e R9, s2i E1, s1a D2, s2a1 R10, R11, R13 et L2, s2c3 O13.
- **Essais d'avant changés : chacun cite sa forme d'avant et la décision.** Aucun n'est sauté ni affaibli. Trois raisons : la trame a un champ de plus ; la même graine donne une autre partie ; un essai qui rejoue une partie d'avant la règle la rejoue sans elle.
- Les quatre lieux de l'acte I sont relivrés (`docs/v2/j3/livraisons-acte1.json`, `recalages.md`).

## 9. Ce qui reste

- **Le Relier lit encore le vrai monde.** Sa règle évite une Azur cachée dans l'ombre, son aperçu ne le peut pas : 3 aperçus faux sur 800 essais, 0 sur 600 avant ce lot. Le principe « le passage est celui de ce que le joueur a vu » pourrait s'y étendre. Pas touché ici.
- « Passage fermé ici » peut encore se dire quand une part déjà séparée grandit d'une cellule. Vu, pas touché.
- L'aperçu avant le clic reste un trait droit : le passage se trace à la pose.
- Un passage garde huit points au plus ; au-delà, son dernier tronçon va tout droit. Du corps de départ, un point sur sept visé dans les quatre lieux : cinq au plus.
- Le dédale et Carmin : l'ancienne règle, donc l'ancien défaut.

Relevés : `releves/t2b1c-droit.jsonl`, `t2b1c-plans.jsonl`, `t2b1c-ecran.jsonl`, `t2b1c-j2-38.jsonl`, `t2b1c-j2-38-joueur.jsonl`, `t2b1c-propositions.jsonl`, `t2b1c-melee.jsonl`, `t2b1c-mutations.jsonl`. `tests/sondes-t2b1c.test.mjs` les relit et compare ces nombres.
