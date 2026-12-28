# Lot T2b-19 : les panneaux en mots, et le cercle avec le sien (décisions 249 c et 251, cahier du J3, § 0.131 et § 0.133)

Quatre lecteurs neufs ont lu nos écrans. Ce lot change les mots qu'ils n'ont pas compris : huit des neuf points de 249 (c), puis (b) et (c) de 251.
Aucune règle du jeu ne change. Aucune ligne ne s'ajoute à un panneau.

**Verdict.**
- **Les bornes de 247 (c) tiennent sur cette tête**, avec les deux mots qui s'allongent sur la carte (§ 3) : 16 silences que rien n'explique à chaque taille, aucune partie n'en a deux de plus de dix secondes, 2 sauts par minute de combat.
- **Le cercle ne paraît plus jamais sans son mot**, et il est du même bleu.
- **Un point est laissé** : la durée des vivres d'Azur (249 c, 1 ; 250 f).
- **Un écart à la décision**, vu avec le directeur : « la cellule pressée est tombée » disait le contraire de ce qu'il faut faire. C'est la cellule d'Azur qui meurt : avance (§ 2).
- **Quatre lecteurs neufs restent à juger ces mots.**

## 1. Les panneaux (249 c)

| point | avant | maintenant |
|---|---|---|
| 1. ce qu'Azur a à manger | « encore 445 S » | **laissé** : aucun temps n'est vrai (plus bas) ; le mot « sucre » vient de 251 (§ 2) |
| 2. le Trésor au téléphone | « monte à 0 / 15 S » | « Trésor 0 / 15 S » |
| 3. la Lame sans Appel libre | une case en tirets | la même case, avec « 5 s » ou « 0 Appel ». En bas : « Sans Appel libre, la Lame ne coupe que ton corps. Prochain Appel dans 5 s. » |
| 4. « Échanges − 2 » | | « Pris par Azur − 2 », « Pris à Azur + 1 ». Rien n'est pris : rien n'est écrit |
| 5. « Cœur repu » | au panneau | parti : « Trésor 15 / 15 S » le dit. Dans les phrases : « ton cœur n'en prend plus » |
| 6. l'enceinte, la chair sombre, l'épingle bleue | muettes la première fois, sauf l'épingle | chacune a sa bulle : **Pierre grise**, « Un mur : aucun bras n'y passe. » ; **Chair sombre**, « Bras coupé d'Azur : plus rien ne le relie à son cœur. », ou « il use encore ce qui le touche » si une de tes cellules s'y use ; puis au toucher |
| 7. « Trésor plein : dépense-le (Poussée) » | | « Trésor plein : touche une épingle, puis [Poussée] ». Sans épingle : « déplace ton cœur, 2 S par pas » |
| 8. « Flocon de départ vide : − 3 S » | | « Flocon de gauche vide : vises-en un autre » ; sous toi, « Flocon sous ton cœur vide ». Les 3 S sont au Détail |
| 9. les deux traits bleus ; « × 0 » en pause | aucun mot | « Azur te coupe dans 6 s, le long des deux traits bleus. » ; « arrêt » |

**Ce que ces mots ne disent pas de travers.**
- **La Lame ne promet que ce qui est sûr.** Une coupe retient un Appel : ses secondes courent. Tous à des épingles : « 0 Appel », sans compte.
- **« Pris par Azur »** réunit ce qu'elle a mordu et ce qu'elle a usé. À l'acte II, où un Troc en est un, « Échanges » reste.
- **Un flocon vide se nomme d'où il est, vu de ton cœur.** « Flocon de départ » ne reste que si aucun côté ne le montre. Au téléphone, un nom trop long pour deux lignes tombe : « Flocon vide : vises-en un autre ». Toucher la rangée dit lequel.

**Pourquoi le point 1 est laissé.** Un temps devait être vrai à 15 % près quand rien ne change. Calculé sur les 6, 12 ou 30 dernières secondes, il l'est sur 66,2, 67,9 et 63,0 % des secondes : faux une fois sur trois (`temps-vivres-249.mjs`). Il annonce trop peu, parce qu'Azur mange de moins en moins vite. La règle qui dira quand aller à son cœur le remplace (250 f).

**Les premières phrases attendent leur tour, et de quoi montrer.** Sur 24 parties, chacune la première d'une campagne (`premieres-249.mjs`) :

| la bulle | se dit | lue quatre secondes ou plus |
|---|---|---|
| Pierre grise | 24 fois, dès 21 s | 24 |
| Épingle bleue | 24 fois | 24 |
| Chair sombre | 14 fois, sur les 19 parties où elle se voit | 13 |

- **La chair sombre attend six cellules d'un seul tenant.** Vu à l'image : elle se disait d'une à cinq cellules, dix fois sur douze parties. Le joueur ne voyait rien, et la phrase ne revient jamais.
- Dans cinq parties, d'autres bulles passent devant ; elle se dira à la suivante.
- **La bulle encadre la chair sombre elle-même.** Vu à l'image : les coins étaient sur la cellule qui te touche, et montraient ton corps et la chair bleue. Ils sont maintenant dans le gros de la part, et n'en changent pas tant que la cellule y est (`chair-vue.js`).
- **« Aucun bras n'y passe » ne se dit jamais au bord d'une brèche.** Vu à l'image : le mur le plus proche de ton cœur était le bord de l'ouverture, et les coins l'encadraient. Ils sont maintenant au milieu d'un pan.
- La pierre se dit la dernière, et jamais pendant que le carnet parle.

## 2. Les mots de 251

| point | avant | maintenant |
|---|---|---|
| (b) le cercle | vert pâle, et seul quand son mot n'avait pas de place | bleu comme son mot, plein, et **jamais sans lui** |
| (c) 1. dans l'Objectif | « Son cœur mange : encore 216 S » | « Son cœur mange : 216 de sucre » |
| 2. un combat | « Azur perd ici : 1 s » | « Azur perd ici dans 1 s », « Tu perds ici dans 3 s » |
| 3. le compte du siège qui redescend | « Il redescend : la cellule pressée est tombée » | « Il redescend : sa cellule que tu pressais est morte, avance » |
| 4. ce qui t'use | « Usé contre un reste d'Azur : − 7 S » | « Usé contre un bras coupé d'Azur : − 7 S › » ; la ligne se touche |
| 5. une tache jaune | « Tache moyenne : l'odeur d'un flocon que tu ne vois pas encore. » | « Un flocon caché. Pose un Appel ici pour le voir. » |

**Deux propositions de la décision étaient fausses dans la règle ; elles sont corrigées avec le directeur.**
- **3.** La cellule qui tombe est celle d'Azur, collée à son cœur : le joueur a réussi. « Tombée » se lisait comme sa perte, et le faisait reculer.
- **4.** Ce qui t'use n'est pas mort. C'est un bras coupé de son cœur : il use encore ce qui le touche, et un second cœur peut y naître.

**« Reste » a disparu partout où il disait la même chose** : le panneau, le Détail, les causes, la feuille de ces cellules, la légende, la souris.

**Toucher « Usé contre… » y mène.** La vue y va si l'endroit est hors de l'écran, et la feuille de ce qui t'use s'ouvre là. Aucun ordre ne part. « › » le montre, et seulement sur cette ligne.

**À l'étroit, les formes courtes :**
- **un combat** : « Azur perd ici : 1 s » quand la phrase ne tient pas au bout de sa flèche. Elle reste alors jusqu'à la fin de ce combat : le mot ne clignote pas entre deux formes ;
- **la barre du téléphone** : « Il redescend : sa cellule est morte, avance ».

**« Encore » est parti de l'Objectif.** Avec « de sucre », il ajoutait une ligne au panneau à 823, une à 1400 quand son cœur n'est pas en vue, et une à la barre du téléphone : mesuré dans la vraie page. La phrase est la même partout : « Son cœur mange : 216 de sucre », « Cœur hors de vue, il mange : 216 de sucre ». Les trois alertes aussi : « Son cœur a un flocon de plus : 216 de sucre », « Son cœur mange de nouveau : 216 de sucre », « Azur s'étend où elle mange : 445 de sucre ». La relecture dira si « encore » manque.

La feuille d'Azur garde « S » : le reste de l'écran attend T6.

### Avant et maintenant

À gauche avant, à droite maintenant ; la même partie, au même instant.

![À 1400 : le cercle prend le bleu de son mot ; « 274 de sucre » ; « Trésor plein : touche une épingle, puis [Poussée] » ; « Cœur repu » n'est plus là](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t2b-19/cercle-1400.jpg)

![À 823, le même instant : l'Objectif garde ses lignes, et l'autre panneau en rend deux](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t2b-19/cercle-823.jpg)

![À 390, le même instant](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t2b-19/cercle-390.jpg)

![« Usé contre un bras coupé d'Azur : − 3 S › », et « Tu perds ici dans 1 s »](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t2b-19/usure-1400.jpg)

![Au téléphone : « Trésor 15 / 15 S », et « sa cellule est morte, avance » ; à droite, un flocon vide sur deux lignes](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t2b-19/telephone-390.jpg)

![La Lame dit quand un Appel se libère](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t2b-19/lame-1400.jpg)

![Les deux bulles neuves, une fois par campagne](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t2b-19/premieres-823.jpg)

![La première tache jaune : une phrase au lieu de deux lignes](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t2b-19/tache-823.jpg)

## 3. Les bornes

80 parties de Premier contact, les mêmes que T2b-18 : graines 1 à 10 et 541 à 580, quatre plans, trois tailles. Mesuré sur la dernière tête du code.

| à 1400, 823 et 390 | T2b-18 (82a568de) | ce lot (743d6833) | borne |
|---|---|---|---|
| silences que rien n'explique | 16, 16, 17 | 16, 16, 16 | 26 par quarante |
| dont : faute de place | 0, 0, 1 | 0, 0, 0 | |
| de plus de dix secondes, neuves et anciennes | 1 et 2 | 1 et 2 | 3 par quarante |
| parties qui en ont deux | 0 | 0 | 0 |
| compte d'un combat écrit | 96,0, 95,9 et 96,0 % | 96,0, 95,9 et 96,0 % | |
| quatre textes ou plus en mêlée | 1,8, 1,7 et 1,8 % | 1,8, 1,7 et 1,8 % | 12 % |
| textes par image de mêlée | 2,55 | 2,55, 2,55 et 2,54 | |
| sauts par minute de combat, en médiane | 2, 2 et 2 | 2, 2 et 2 | 2 |
| « Bras affamé » démenti | 8,3 % | 8,3 % | 10 % |

**Pourquoi rien ne bouge.** Le mot du combat ne s'écrit long que s'il tient, ou si le court ne tient pas non plus : il ne perd jamais une place que l'ancien avait. Sur douze parties, la phrase entière est à l'écran 96 fois sur cent à 1400, 94 à 823 et 91 à 390 ; le reste du temps, la forme courte.

**Le cercle** : 7 314 images avec lui sur ces douze parties, aux trois tailles ; aucune sans son mot.

Les silences, un par un : `releves/t2b19-silences.jsonl`. Sur 392, combats compris, un seul est parti et un seul est venu depuis T2b-18.

## 4. Essais et mutations

- **Essais neufs** : `panneaux-249` (quinze) et `mots-251` (douze). Vus échouer, puis commis seuls.
- **Essais d'avant changés**, forme d'avant et décision citées : cinquante fichiers, presque tous pour un mot. Trois changent davantage : `usures-172` juge l'étroit à 300 px au lieu de 260, parce que « Usé contre un bras coupé d'Azur » est plus long ; `pression-203` juge la longueur sur la forme de la barre ; `fleche-208` accepte les deux formes du compte.
- **Mutations** : `tools/sondes/mutations-t2b19.mjs`, une par règle, **112 sur 112 prises**. Deux survivaient au premier passage (H2 et H5, le nom d'un flocon vide) : l'essai a deux cas de plus. Les trente et une des lots d'avant dont le motif touche ces textes : toutes prises. Relevé : `releves/t2b19-mutations.jsonl`.
- **La suite entière** : au banc distant, sur 743d6833, 5 218 essais verts sur 5 239. Les vingt et un autres sont les six dettes connues, et quinze qui ne passent jamais au banc, faute de l'histoire du dépôt. Un passage d'avant avait trouvé un rouge du lot, `ecran-allocations` : le choix du mur écrivait 8 543 octets à une trame de mêlée, pour un plafond de 7 200. Il en écrit 4 411 (80da9141).

## 5. Ce qui est laissé

- **« Échanges » reste dans l'aperçu d'un acte et au Détail**, et « repu » à la lentille Revenu.
- **Les secondes de la Lame n'ont paru dans aucune partie de banc** : aucun plan ne coupe avec ses trois Appels pris. L'image est celle d'un plan écrit pour elle.
- **« 6 s de suite » se coupe parfois entre « 6 » et « s »** dans l'Objectif, à 1400. C'était déjà le cas.
- **190-1** n'est pas remesurée : la dette de 11,3 % pour une borne de 10 reste entière.
