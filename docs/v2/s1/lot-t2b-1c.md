# Lot T2b-1c : l'Appel va droit (décision 199 b, cahier du J3, § 0.81)

Le joueur : « des bras qui partent sans contrôle de ma part ». Le septième joueur neuf l'a revu au premier ordre de sa partie : l'épingle est droit à l'est, le bras part à 45° vers le bas, la dépasse de onze cases et remonte.
Un Appel garde maintenant son passage, tendu à la pose, et son bras le suit.

**Verdict. 199-2 et 199-3 sont tenus, sur les graines de la mesure et sur quarante graines jamais lues. Toutes les bornes de 191 (d) sont tenues, que la règle serve le joueur seul ou le joueur et Azur.** La règle vaut donc pour les deux.
- Une cellule sur quatre naissait à plus de quatre cases du passage (23,9 %). Il en reste **une sur deux cents** (0,4 % et 0,5 %).
- Un Appel seul, à Premier contact, touche son flocon à **46,6 s** au lieu de 68,6.
- À surveiller : le plan « vivres », 151 parties gagnées sur 200 au lieu de 167 (p = 0,076). Contre la base d'avant T2b-1a (173), les deux lots ensemble coûtent + 21 − 43, p = 0,008.
- **La réunion avec T2b-1b et T2b-3 (§ 9)** : bornes toutes tenues contre `v2`, « vivres » 152, tic en mêlée 1,017. **L'aperçu (§ 10)** : le trait montré avant de cliquer est celui que la pose trace, 3 000 points sur 3 000 ; il ne promet plus rien que la règle refuse.
- **La réunion avec T2b-6 (§ 12)** : [Tenir] et [D'abord] ne se proposent plus.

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
- La troisième réunion et l'aperçu : `reunion-t2b1c` et `apercu-205`, un essai de plus dans `sondes-t2b1c`.
- `tools/sondes/mutations-t2b1c.mjs` : **97 mutations, 97 prises** (`releves/t2b1c-mutations.jsonl`). Onze survivaient d'abord, R8, R12, G6, S6, puis A6, A11, A18, A21, A22, A25 et A33 : dix essais ajoutés ou allongés. Une douzième, A44, montrait une condition qui ne pouvait pas arriver : ôtée du code, et A44 garde une règle qui arrive. A15 et A35 faisaient tourner les essais sans fin : réécrites. D7 et D8 de `mutations-s2i` et E14 de `mutations-t2b1a` suivent la phrase de la Poussée, qui a bougé : rejouées, prises. Dix d'avant, dont le code a bougé, rejouées et prises : 163b G7, s1d X1, s2e R9, s2i E1, s1a D2, s2a1 R10, R11, R13 et L2, s2c3 O13.
- **Essais d'avant changés : chacun cite sa forme d'avant et la décision.** Aucun n'est sauté ni affaibli. Trois raisons : la trame a un champ de plus ; la même graine donne une autre partie ; un essai qui rejoue une partie d'avant la règle la rejoue sans elle.
- Les quatre lieux de l'acte I sont relivrés (`docs/v2/j3/livraisons-acte1.json`, `recalages.md`).

## 9. La troisième réunion (décision 205 d)

`claude/t2b-1c` reçoit `v2` à 7e789164, qui porte T2b-1b et T2b-3. Base commune vérifiée avant : 0d81e87e. Aucun marqueur de conflit après. Le passage est au champ 59, la trame fait 79·N + 19 132 octets.

**Cinq heurts de sens**, là où les deux lots se rejoignent sans que le code se touche. Chacun a son essai, vu échouer d'abord (sauf le livre du gain, corrigé dans la fusion).

| où | ce qui se disait ou se faisait | maintenant |
|---|---|---|
| [Rétracter] | le bras qui sert un Appel n'est plus toujours le plus près de l'épingle : l'écran l'aurait dit « ne mène à rien », et la règle l'aurait pris | il sert, la règle le refuse et l'écran ne l'offre pas |
| un bras qui se rétracte | un Appel dont le passage en partait attendait qu'il soit fondu | le passage se refait en une seconde, d'une cellule qui reste |
| [D'abord] | « l'autre bras ralentira », même quand l'Appel servi, arrivé, ne prend presque rien : faux une fois sur trois (82 bras sur 259), une sur dix sinon | la bulle et la feuille se taisent si l'Appel a pris moins de vingt pointes au dernier pouls |
| la Poussée devant Azur | « Azur lui barre le passage », sous un trait qui en fait le tour | « Elle n'y poussera rien : son chemin bute sur Azur. Mords-la ou coupe-la. » |
| le livre du gain | ne comptait pas les cellules coupées du cœur qui s'usent | il les compte |

**La Poussée ne suit pas le trait de l'Appel.** Elle vise au plus court et se refuse quand ce chemin bute sur Azur : c'est 197 (b), et je n'y ai pas touché. **Le cas à ouvrir est au § 11.** Mesuré sur 32 parties de Premier contact (quatre plans, graines 1 à 8), une fois par pouls : 612 refus devant Azur, dont 88 (14 %) où un autre chemin de quinze cellules gagnerait trois cellules ou plus par le passage ouvert ; 71 sur 238 (30 %) pour « vivres » et « trancher ». La suivre serait une règle neuve, à décider.

**Les bornes, 200 graines par plan, contre 7e789164.**

| | v2 (7e789164) | cette tête | par paires | borne |
|---|---|---|---|---|
| vivres | 168 | **152** | + 26, − 42, p 0,07 | 120 au moins |
| trancher | 115 | **118** | + 52, − 49, p 0,84 | 100 au moins |
| assaut | 123 | **141** | + 54, − 36, p 0,07 | 100 au moins |
| attendre3 | 38 | **21** | + 17, − 34, p 0,02 | 50 au plus |
| attendre | 3 | **6** | + 6, − 3, p 0,51 | 20 au plus |
| automate à l'écran, 80 graines | 75 | **71** | + 4, − 8, p 0,39 | 68 au moins |
| le même, graines 1 à 20 | 19 | **19** | | 19 au moins |
| J2-38, dix graines | 10 | **10** | | 10 |

Toutes tenues ; aucun plan actif ne perd par paires. « Vivres » reste le plus près : c'est le prix, accepté, d'une Azur qui va droit elle aussi. Mesurées à `c78dd28d` ; après, seuls une phrase de l'écran, des essais et ce rapport ont changé.

**Le tic en mêlée**, cinq graines, neuf essais chacune, contre 7e789164 : **1,017 en médiane, 1,037 en moyenne** (borne 1,10). Graine par graine : 0,975, 1,040, 0,960, 1,017, 1,025 en médiane ; 1,016, 1,109, 1,021, 1,099, 1,037 en moyenne. À la graine 2, la moyenne passe seule la borne : le corps y finit moitié plus gros.

**Ce que l'écran dit, sur des parties jamais lues.** La ligne du gain nomme la perte la plus lourde 1 706 fois sur 1 733 (98,4 %, borne 90, critère 199-1 ; graines 521 à 560, trois plans), jamais en vert à une baisse. La carte de fin : 0 phrase fausse sur 160 parties (graines 321 à 360, quatre plans).

**Essais d'avant changés.** Les mêmes graines donnent d'autres parties : `verite-194`, `sondes-t2b3b` et `restes-194` prennent des graines où le cas voulu arrive, et le disent. `neuf-190` et `poussee-ecran` citent la phrase d'avant de la Poussée.

## 10. L'aperçu dit vrai (décision 205 c)

**Le trait montré avant de cliquer est le passage que la pose trace**, pierre et rivale contournées, et il part du bras qui servira. Il vaut pour l'Appel glissé depuis le corps, au doigt et à la souris, à la croix du clavier, pour [D'abord] et [Tenir] armés et visés sur le sol, et pour un Appel tiré sur la part d'un second cœur.

> **Corrigé au lot T2b-1d (décision 211 a).** Ce rapport disait : « Il vaut pour l'Appel au doigt, à la souris et au clavier ». C'était faux pour le geste le plus courant : la souris sur le sol, puis un clic, sans rien d'armé, n'avait aucun aperçu, et la carte « Hors de ton corps, Stock 0 S » s'ouvrait à la place. La raison : la sonde 205-1 jugeait le calcul (`apercuAppel` contre la pose, 100 % juste), pas les gestes qui le montrent, et `ordreVise` ne rend rien sans ordre armé ni ruban. Je n'avais pas fait ce geste sur la vraie page avant d'écrire la phrase. Le trait au survol, et la sonde qui part des gestes : [lot-t2b-1d.md](lot-t2b-1d.md).

`tools/sondes/apercu-205.mjs points` : des cellules visées au hasard, une sur deux près d'Azur quand elle se voit, dans des parties où des bras se rétractent et où des morceaux sont coupés. L'aperçu se lit de la trame seule, la pose se joue par la règle.

| 205-1 | Éveil | Le détour | Premier contact | La lampe | ensemble |
|---|---|---|---|---|---|
| graines 1 à 5, points identiques | 250 sur 250 | 250 sur 250 | 250 sur 250 | 250 sur 250 | **1 000 sur 1 000** |
| graines 6 à 15 | 500 sur 500 | 500 sur 500 | 500 sur 500 | 500 sur 500 | **2 000 sur 2 000** |

104 de ces passages tournent. Le bras qui sert part à deux cases au plus du début du trait, sauf un point sur 3 000 (trois cases).

**Quand il se calcule** : à la première image qui vise une cellule neuve, et une fois par tic si la souris ne bouge pas. Pas besoin d'attendre qu'elle s'arrête.
**Ce qu'il coûte** : sur la vraie page, à 1400 × 966, dans le pire cas (une cellule neuve à chaque image), neuf tours de 90 images avec et sans : **+ 7 % en médiane, + 8,8 % en moyenne**, borne 10. Une image passe de 1,4 à 1,5 ms. Le premier code coûtait 10 à 14 % : la recherche va maintenant vers le corps, au lieu de s'ouvrir en rond, et rend le même passage au bit près.

**« Trop loin » se dit avant le clic.** La règle refuse un Appel à plus de 60 cases de chemin ; l'écran le promettait, puis le refusait. Le trait devient gris, en tirets, avec « Trop loin ».
**« À la limite de ta portée ».** La portée de la règle compte le grain du sol, que la trame ne porte pas. Entre 61 et 66 cases, l'écran ne peut donc pas savoir : le trait garde le passage, mais devient gris et pointillé, et ne promet rien. Relâché, l'Appel part et la règle tranche.

| les mêmes points, par ce que dit l'aperçu | promis | « À la limite de ta portée » | « Trop loin » |
|---|---|---|---|
| les 1 024 que la règle refuse | **0** (123 avant) | 123 | 901 |
| les 3 000 qu'elle accepte | 2 887 | 113 | **0** |

La zone commence à 61 cases, un peu sous le plus court refus mesuré (61,6). Si un morceau coupé ou un bras qui se rétracte est près de la cible, le mot se dit aussi sous un trait plus long que 66 cases : la règle compte ce bras dans la portée, pas ce morceau, et la trame ne dit pas lequel des deux c'est. L'image ne coûte pas plus qu'avant (`apercu-205.mjs image`, trois tours : × 1,37 sans ce mot, × 1,40 avec ; dispersion 1,32 à 1,48).
**Vu sur la vraie page** (Le détour, graine 1) : (57, 80) et (74, 82) à la limite, (70, 76) promis, (57, 95) trop loin. **Un défaut vu là** : l'étiquette « Objectif · flocon riche » passe devant le mot du trait quand on vise juste sous elle, et le couvre tout entier ou à moitié. Le trait gris, lui, se voit. Pas touché. Les autres mots du trait se dessinent au même endroit ; je n'ai pas regardé s'ils y passent aussi.

**Le Relier dont l'aperçu ignore une Azur cachée** : laissé. Sur 10 080 paires de cellules (Premier contact et La lampe, six graines), 2 718 Reliers acceptés, l'aperçu et la règle donnent le même passage à chaque fois. Les 3 cas sur 800 du premier relevé sont des refus dont la longueur annoncée diffère. Le même principe ne le corrige pas sans rien coûter : sa règle, elle, lit le vrai monde.

**Vu sur la vraie page** : Premier contact, graine 1, à 1400 et à 390 de large (au doigt), graine 41 à 823 ; Le détour, graine 1, à 1400. Viser dans l'anneau de verre et autour d'Azur : le passage posé est le trait montré, sommet pour sommet. [Rétracter] sur un bras, puis viser à côté : le trait part du tronc. La croix d'une rupture : le doigt donne [Relier], sa feuille [Appel ici], et l'Appel posé recoud. La croix du clavier et [D'abord] armé montrent le même trait. Au Détour, il contourne la pierre.

## 11. Ce qui reste

- **Le Relier lit encore le vrai monde** (§ 10) : seule la longueur dite d'un Relier refusé peut différer. Pas touché.
- **La Poussée ne contourne pas Azur** (§ 9), l'Appel si : à décider. **14 % des refus devant Azur** (88 sur 612), **30 % pour « vivres » et « trancher »** (71 sur 238), recomptés à cette tête.
  **Un cas : Premier contact, graine 3, tic 1470** (2:27, le panneau dit « Temps restant 7:33 »). Trois Appels : (49, 55) et (34, 35) d'entrée, (76, 55) à 0:54. Azur a coupé le bras ; l'Appel vers (76, 55) repart du tronc, passe au-dessus d'elle et redescend : (49, 55), (49, 52), (73, 53), (75, 55), (76, 55). La Poussée vers la même épingle partirait de la même cellule ; elle se refuse, son chemin bute sur Azur. Quinze cellules le long du trait la mèneraient en (64, 53), seize cases plus près. `tests/sondes-t2b1c.test.mjs` rejoue ce cas.
  Pour l'ouvrir : `index.html?banc&lieu=contact&graine=3&vitesse=0&journal=docs/v2/s1/releves/t2b1c-poussee-cas.json`, puis `__v2.avancer(147)` dans la console. Les trois ordres y sont rejoués ; cette page-là ne prend pas de geste.
- **« Ce bras s'amincit : tiens-le » sortait trop tôt** (décision 209 ; T2b-6 l'a fait taire, § 12). La mesure d'avant : avec trois Appels posés d'entrée, il sort avant 100 s dans 140 parties sur 200 pour « vivres » et 129 pour « attendre3 », contre 10 et 10 avant ; avec deux Appels, dans une partie sur 200. **Les bras ne sont pas plus minces** : à 60, 90 et 120 s, vingt graines, ils font 1,2 cellule de large, comme avant (1,2 à 1,3), et une seule cellule les coupe, comme avant. Ce qui change : trois bras droits font plus tôt de petits troncs près du cœur, de 16 cellules au plus (17 à 60 s, contre 7), que la mesure perd ensuite de vue. 13 des 16 alertes d'avant 100 s portent sur l'un d'eux. **Ils ne se coupent pas plus** : 3,65 coupes d'Azur par partie contre 3,58 pour « vivres », 1,12 contre 1,97 pour « attendre3 » ; « assaut » monte de 4,50 à 5,04. Au Détour, vingt graines, le scalpel prive le corps du flocon riche 17 fois sur 40, contre 21.
- « Ce bras s'use contre Azur » s'écrit deux fois et demie plus souvent qu'avant l'Appel droit (925 dizaines de tics contre 367, 18 parties des trois plans actifs). La cause n'est pas mesurée. À T2b-4.
- L'étiquette « Objectif » couvre le mot du trait (§ 10).
- « Passage fermé ici » peut encore se dire quand une part déjà séparée grandit d'une cellule. Vu, pas touché.
- Un passage garde huit points au plus ; au-delà, son dernier tronçon va tout droit. Du corps de départ, un point sur sept visé dans les quatre lieux : cinq au plus.
- Le dédale et Carmin : l'ancienne règle, donc l'ancien défaut.

## 12. La réunion avec T2b-6 (décision 209)

`claude/t2b-1c` reçoit `claude/t2b-6` en deux fois : c04dd21c ([Tenir] ne se propose plus), puis 07589716 ([D'abord] non plus ; un Appel pris se dit, et se rend, 209-3). Bases communes vérifiées avant : 7e789164, puis c04dd21c. Aucun marqueur après.
- **Un conflit**, dans `tests/sondes-s2c3.test.mjs` : le bloc de T2b-6 (la fumée lit Le dédale, la Route au tic 65), le reste d'ici.
- **Un essai d'avant changé** : 190-3 (`neuf-190`) comptait 327 images de bulle, dont trente de la bulle [D'abord], du tic 465 au tic 494. Il en reste 297 pour plus de 300 : la partie dure quatre secondes de plus, les bornes ne bougent pas.
- **Les bornes du § 9 ne changent pas** : rien de `src/logique` n'a bougé. Quinze parties rejouées ici et à c6ae8d1a (l'automate à l'écran dans trois lieux, quatre plans) finissent au même tic, avec les mêmes ordres et le même corps, au bit près.
- `t2b1c-propositions.jsonl` reste comme trace : 209 a changé l'essai qui le relisait.

Relevés : `releves/t2b1c-droit.jsonl`, `t2b1c-plans.jsonl`, `t2b1c-ecran.jsonl`, `t2b1c-j2-38.jsonl`, `t2b1c-j2-38-joueur.jsonl`, `t2b1c-propositions.jsonl`, `t2b1c-melee.jsonl`, `t2b1c-mutations.jsonl` ; `t2b1c-reunion-bornes.jsonl`, `t2b1c-reunion-melee.jsonl`, `t2b1c-reunion-juger.jsonl`, `t2b1c-dabord.jsonl`, `t2b1c-apercu.jsonl`, `t2b1c-troncs.jsonl` et `t2b1c-poussee-cas.json`. `tests/sondes-t2b1c.test.mjs` les relit et compare ces nombres, sauf `t2b1c-propositions.jsonl`.
