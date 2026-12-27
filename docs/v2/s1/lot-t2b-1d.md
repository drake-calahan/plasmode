# Lot T2b-1d : ce que l'écran dit du geste (décision 211, cahier du J3, § 0.93)

Le lot T2b-1c disait « le trait se montre avant de cliquer ». C'était vrai du glisser, de la croix et d'un ordre armé. Ce n'était pas vrai du geste le plus courant : la souris sur le sol, puis un clic. Rien ne se dessinait, et la carte « Hors de ton corps, Stock 0 S » s'ouvrait à la place. La phrase fausse est corrigée dans [lot-t2b-1c.md](lot-t2b-1c.md), § 10, avec sa raison.

**Verdict du point 1 (211 a).** À la souris, sans rien d'armé ni d'ouvert, l'écran montre avant le clic ce que le clic fera.
- **211-1, tenu** : 2 000 points sur 2 000 sont justes.
- **211-2, tenu sur l'image entière** : + 7 % en médiane, borne 10. La part du calcul seul monte de 36 %, 0,17 ms par image ; elle reste sous celle de la page en ligne (§ 3).
- **211-3, tenu** : vu sur la vraie page aux trois tailles. Regarder les images a montré trois défauts que les essais ne voyaient pas ; les trois sont corrigés (§ 4 et § 11).

**Verdict de la suite.**
- **211-4, tenu** : [Remplacer] garde l'ordre de l'épingle, et l'écran dit avant le clic si la place peut le porter (§ 7).
- **211-5, tenu** : sur des graines jamais lues, la cause affichée est la vraie 96,2 % du temps chez ceux qui agissent, 92,9 % chez ceux qui attendent ; le temps de la plaie n'est jamais faux de plus d'une seconde. Le cas nommé est rare chez les automates : l'écran d'avant y faisait presque aussi bien (§ 8).
- **211-6, tenu** : sur des graines jamais lues, aucune fausse alerte ; toutes les boucles d'au moins dix cellules de creux sont dites (§ 9).
- **211-7, déjà vrai** depuis la décision 172 (b) : la croix d'une bulle partie ne pose rien pendant une seconde. Les deux clics du joueur neuf étaient d'une autre sorte (§ 10).
- **Le mot du ruban au doigt**, le troisième défaut du point 1 : corrigé (§ 11).

Reste à faire dans ce lot : 211 (d), la Poussée qui contourne Azur, sur sa branche à part.

## 1. La règle à l'écran

| la souris est sur | avant | maintenant |
|---|---|---|
| le sol, à portée, un Appel libre | rien, puis la carte « Hors de ton corps » | le trait en pointillé jaune du passage que l'Appel suivra, du bras qui servira. Aucun mot |
| le sol, entre 61 et 66 cases | la même chose | le trait gris, « À la limite de ta portée » |
| le sol, plus loin | la même chose | aucun trait, « Trop loin » |
| une tache | sa carte | le trait, et sa carte |
| le sol, sans Appel libre | la carte « Hors de ton corps » | « Remplacer quelle épingle ? », le mot que dirait le clic |
| le sol, un Appel qui revient dans la seconde | la carte | le trait : le clic est noté et part dès le retour |
| une épingle, un cœur, ton corps, Azur, un mur, le dehors, un mot de la carte | sa carte, s'il en a une | la même chose, et aucun trait : le clic y fait autre chose |
| la croix d'une rupture | rien | le passage que sa feuille offrira, avec son mot (« Relier · 3 cellules ») |
| une part détachée | sa carte | le trait de l'Appel qui la rattache, et sa carte |
| la barre, un panneau, hors de la page | | rien : l'aperçu s'efface, et revient avec la souris |

- La carte de lecture ne s'ouvre plus sur le sol nu.
- Un ordre armé, une feuille, la question, la Lame, Maj tenue (qui commence une Route) : l'écran d'avant.
- **Au doigt, rien ne change** (211 b) : aucun trait avant de toucher, le glisser montre le sien, un toucher pose.
- Le clavier et la souris : le dernier des deux qui a bougé montre son aperçu.
- Là où l'Appel ne va pas droit (Le dédale, Carmin), l'écran d'avant.

**Le clic et l'aperçu lisent la même chose.** Le clic était une suite de gestes qui agissaient en lisant. Il est refait en deux temps : `lireRien` dit ce que le clic ferait, `faire()` le fait. L'aperçu appelle le premier seul. Il ne peut donc pas promettre autre chose que le clic, et une règle ajoutée au clic l'est aussi à l'aperçu.

**Rien ne bouge sous la souris.** La bulle d'un glisser pousse les mots de la carte. Au survol, un mot poussé sous la souris changerait ce que fait le clic, donc l'aperçu, donc le mot, à chaque image. Les mots de la carte restent donc en place.

## 2. 211-1 : 2 000 points, la souris puis le clic

`tools/sondes/survol-211.mjs points` part du geste, pas du calcul : la souris survole le point, deux images se font, l'aperçu se lit, puis elle clique au même point et la commande partie se joue dans la partie. Quatre lieux, cinq graines, cinq instants, vingt points ; deux sur trois à dix cases au plus d'un corps, d'une épingle ou d'un flocon ; un sur deux, la souris attend là depuis trois trames. Relevé : [t2b1d-points.jsonl](releves/t2b1d-points.jsonl).

| lieu | justes | trait plein, l'Appel posé | trait gris « À la limite… », posé et refusé | « Trop loin », rien posé | « Remplacer quelle épingle ? » | aucun trait, le clic fait autre chose |
|---|---|---|---|---|---|---|
| Éveil | 500 sur 500 | 252 | 0 et 0 | 0 | 150 | 98 |
| Le détour | 500 sur 500 | 281 | 6 et 1 | 17 | 115 | 80 |
| Premier contact | 500 sur 500 | 251 | 2 et 0 | 6 | 122 | 119 |
| La lampe | 500 sur 500 | 282 | 7 et 5 | 17 | 113 | 76 |
| **les quatre** | 2000 sur 2000 | 1066 | 15 et 6 | 40 | 500 | 373 |

- Un trait plein : le clic a posé l'Appel à chaque fois, avec la même cible et le même passage.
- « À la limite de ta portée » : l'écran ne sait pas si la règle acceptera, le grain du sol en décide (lot-t2b-1c.md, § 10). Le trait est gris et ne promet rien : 15 fois sur 21 l'Appel est parti. **Au mot strict du critère (« si et seulement si le clic pose un Appel »), ces 6 points sur 2 000 ont donc un trait sans pose** ; la sonde les compte justes parce que le mot le dit.
- « Trop loin » : le clic n'a jamais rien posé.
- Dans la dernière colonne : un mur, une feuille, ton corps ; et 16 fois un flocon que ton corps tient déjà, où la règle ne pose rien.
- L'Appel noté, qui part au retour d'un jeton, ne s'est pas présenté dans ces 2 000 points : il n'est jugé que par un essai.
- La sonde a d'abord dit deux fautes, à La lampe et à Premier contact. Les deux étaient d'elle : elle ne remettait pas la caméra en place entre deux points.

## 3. 211-2 : l'image pendant que la souris court

Vraie page, Premier contact, graine 3, tic 600, 1 400 × 966. La souris court en cercles, un point neuf par image. « Sans » : la même page, Maj tenue, qui n'a pas d'aperçu. Tours alternés, un avec, un sans.

| | avec le trait | sans | rapport, par paires |
|---|---|---|---|
| **l'image entière, peinture comprise**, 24 paires de 32 images | 195 et 248 ms | 186 et 236 ms | **1,07** (deux passes, 1,067 et 1,072 ; de 0,75 à 1,28) |
| le calcul de l'image seul, 15 paires de 60 images | 0,668 ms | 0,494 ms | 1,36 (de 0,98 à 1,86) |
| le calcul seul, la page en ligne (T2b-1c), sans aucun trait | 0,747 ms | | la nouvelle y est à 0,89 |

- La machine de mesure peint sans carte graphique, d'où 190 ms par image. Sur une vraie machine, l'image dure 16,7 ms et le calcul en plus, 0,17 ms, en prend un centième.
- La première écriture traçait l'aperçu avec le reste de la carte : **+ 45 %**. Chaque pas de la souris refaisait toute la toile et les panneaux. C'était déjà le cas en ligne, pour rien : tout survol demandait une carte neuve.
- Maintenant l'aperçu a ses deux toiles (`src/interface/survol.js`) : le trait, juste sous celle des épingles et des cœurs ; le mot, une petite toile qui se déplace sans se réécrire. La souris qui court ne refait plus la carte. Ces toiles naissent au premier aperçu : un téléphone ne les a jamais.
- `viser` (visee.js) ne mesure plus l'écart d'une cellule quand aucune rivale n'est là. Mêmes réponses ; lire un point neuf et son trait passe de 66 µs au moins à 22, dans Node, une fois chaud.

## 4. 211-3 : vu sur la vraie page

Trois tailles, à la souris : 1 400 × 966, 823 × 707 et 390 × 844 ; Premier contact, graine 3, au départ et à une minute, puis Le détour et Éveil, graine 1. Gestes faits : le sol, une tache, près et derrière une épingle, sur elle, près du cœur, sur lui, la limite, trop loin, la barre, un panneau, le dehors, le retour, un clic, plus d'Appel libre, le clic qui ouvre la question, une croix de rupture et son clic. À 390, aussi le glisser et le toucher du doigt.

- Le trait passe sous les épingles, les cœurs et les flocons, jamais dessus.
- Le trait vu avant le clic et celui de l'épingle posée partent du même bras et vont au même point. Au détour, il contourne la pierre.
- Il s'efface sur la barre, sur un panneau et hors de la table.

Ce que les images ont montré, et qu'aucun essai ne voyait :
1. **À 390, « Trop loin » et « À la limite de ta portée » étaient cachés** par la ligne « Aucun Appel : ton corps attend… », écrite sur la table. La ligne donne maintenant sa place (ecran-j2.js) et les mots l'évitent, ceux de la carte aussi.
2. **À 390, « Remplacer quelle épingle ? » couvrait la tête d'une épingle.** Le mot évite maintenant les épingles et les cœurs s'il a une autre place. Un panneau passe avant : mieux vaut couvrir une épingle qu'être illisible.
3. Au doigt, le mot du glisser passait sous cette ligne : corrigé depuis, § 11.

## 5. Les essais et les mutations

- `tests/survol-211.test.mjs`, 19 essais, vus échouer avant le code : 1c9871ca (10 sur 12), 7f33859b (le fichier entier), 809432c7 et 7c69f71e (un chacun).
- Aucun essai d'avant n'a changé.
- `tools/sondes/mutations-t2b1d.mjs` : 61 sur 61 prises (S, C, M et T ; avec la suite du lot, 118 sur 118, § 12). Relevé : [t2b1d-mutations.jsonl](releves/t2b1d-mutations.jsonl).
- Quinze mutations d'avant ont perdu leur motif, le code ayant bougé : 157 T1 et T2 ; 163a A12 et C1 ; 164 A1 et F7 ; s1d G9 ; s2c2 A8 ; t2b1b C1, C2, C7, C8, G1, A3 et A4. Motif refondu, rejouées une par une : toutes prises.
- `tests/sondes-t2b1d.test.mjs` : la fumée de la sonde et des mutations, et les relevés relus.

Lignes touchées dans les fichiers où travaille T2b-4 :

| fichier | endroit | quoi |
|---|---|---|
| lentilles.js | `etiquettesScene`, la ligne de `s.ordres`, et un commentaire au-dessus | `&& !s.ordres.survol` : l'aperçu ne pousse aucun mot |
| lentilles.js | `evitesDuRessenti`, la ligne des jalons | les jalons « pose » et « vise » d'un survol ne comptent pas |
| hud.js, textes | | rien |

## 6. Choix et limites

- **Aucun mot quand l'Appel part.** Un mot qui suit la souris à chaque pas cacherait la table ; le trait suffit. Le glisser garde le sien (« Explorer jusqu'ici »).
- Après un clic, l'aperçu revient au premier mouvement de la souris.
- Un stylet qui survole compte comme une souris.

## 7. 211-4 : [Remplacer] garde l'ordre de l'épingle

La règle `remplacer` tire le type de la cible et ne change pas. C'est l'écran qui demande maintenant l'ordre que l'épingle porte.

| l'épingle | avant | maintenant |
|---|---|---|
| une Morsure | elle devenait un Appel, sans un mot | elle reste une Morsure. Avec un Appel libre, la neuve mord et l'ancienne se lève au même toucher ; sans Appel libre, l'ancienne se lève et la Morsure repart là un pouls après, l'écran l'annonce |
| un Tenir | un Appel ; ton corps était refusé | un Tenir, sur ton corps ou un flocon que tu tiens |
| une Route, un Relier | un Appel | le même ordre s'arme ; l'ancien reste jusqu'à ce que le neuf parte |
| un Appel | un Appel | la même chose, et son trait se montre avant le clic |

**Une place qui ne peut pas la porter.** À la souris et à la croix du clavier, le mot vient avant le clic : « Mordre ici », ou « Ton corps ne la touche pas ici », « Rien à mordre ici », « Ta Morsure est déjà ici ». Le clic refusé ne change rien : la phrase le dit (« … Ta Morsure reste où elle est. »), et la feuille attend encore. Au doigt, il n'y a pas d'avant : la phrase vient après le toucher, et rien n'a changé.

**Vu sur la vraie page** (Premier contact, graine 46, 1 400 × 966) : la feuille de la Morsure, [Remplacer], quatre survols, un clic refusé, un clic accepté. La Morsure est passée de (57, 58) à (54, 58), toujours une Morsure ; après le clic refusé, elle n'avait pas bougé.

**Limites.** Une épingle de soin prend encore son type de la cible. Un Appel remplacé sur sa propre cible apprend son refus après le clic. À l'acte II, où une Morsure peut rompre un Pacte, l'aperçu d'avant garde le dernier mot.

## 8. 211-5 : le bras arrêté devant une plaie

**La cause.** L'écran ne connaissait une plaie que si une pointe la visait (décision 185). Un bras qui ne pousse plus n'a pas de pointe : l'écran voyait des cellules libres devant lui et accusait le sucre. La trame porte maintenant le sol qu'une plaie ferme (champ 53, le bit PL_SOL_EN_PLAIE, écrit par la règle même) ; aucune conduite ne le lit. Si toutes les cellules libres devant le bras sont fermées, il dit la plaie, avec le temps de la première qui s'ouvre.

`tools/sondes/plaie-211.mjs` joue les parties et compare chaque mot au livre du monde, sans le code de l'écran. Ceux qui agissent et ceux qui attendent se comptent à part (décision 213 a). Relevé : [t2b1d-plaie.jsonl](releves/t2b1d-plaie.jsonl).

| graines jamais lues | parties | mots écrits, vrais | temps affiché, vrai | une plaie l'arrête, et l'écran le dit | son temps, faux de plus d'une seconde |
|---|---|---|---|---|---|
| ceux qui agissent | 135 | 825 sur 825 | 88 801 tics sur 92 268, **96,2 %** | 16 378 sur 16 527, 99,1 % | 0 sur 16 412 |
| ceux qui attendent | 20 | 52 sur 52 | 3 899 tics sur 4 199, **92,9 %** | 106 sur 111 | 0 sur 106 |
| l'écran d'avant, ceux qui agissent | les mêmes | 825 sur 825 | 88 800 sur 92 267, 96,2 % | 16 373 sur 16 526 | 4 sur 16 407 |

Ceux qui agissent : `breche` (il coupe un bras d'Azur devant le sien et appelle au-delà, le geste du joueur neuf), `trancher`, `assaut` et `vivres` à Premier contact ; Le détour, La lampe et Le dédale. Ceux qui attendent : `attendre` et `attendre3`.

- **Sur ces parties, l'écran d'avant fait presque aussi bien.** Le cas nommé, une plaie qu'aucune pointe ne vise, y est rare : 19 tics sur 16 527, et là les deux écrans disent la même chose. Ces graines jugent donc la phrase entière, pas ce que le changement apporte.
- Ce qu'il apporte se voit sur le tri (graines 521 à 530, ceux qui agissent) : dans ce cas, l'écran d'avant disait la plaie 29 tics, le sucre 18, l'usure 11 et rien 1 ; le nouveau dit la plaie, à chaque tic.
- Le cas du joueur neuf est rejoué à part, avec ses ordres (Premier contact, graine 41, de 3:20 à 3:35) : avant, « il attend du sucre » ; maintenant, « une plaie l'arrête encore 0:32 », puis le temps descend.
- Les tics faux qui restent sont surtout ceux d'un autre mot, la rivale qui barre le passage : vrai 78 % du temps à Premier contact (8 420 tics sur 10 844), juste à chaque fois au tic où il s'écrit. C'était déjà ainsi, et je n'y ai pas touché : le mot tarde sans doute à partir.

**Vu sur la vraie page** (Le détour, graine 7) : le scalpel coupe le bras de gauche, un Appel posé sur la coupe dit « une plaie l'arrête encore 0:27 », puis 0:23, 0:19.

## 9. 211-6 : une boucle perdue se dit

**D'abord, combien par partie** (tri, graines 1 à 10). Au détour, le corps ouvre et ferme une vingtaine de pores par partie, des trous d'une à cinq cellules ; il perd une ou deux vraies boucles, de six cellules de creux au moins. Premier contact n'en perd presque jamais. Ce n'est ni rare ni constant : **un signe discret, la croix d'une rupture et son étiquette**, pas de bannière.

**Ce que l'écran dit.** « Rompu ici : un chemin de moins », à la cellule qui a lâché. Au carnet, une fois par trente secondes au plus : « … Ton corps se tient encore, mais par un chemin plus long. Pose un Appel dessus : ton corps le recoud. » La cause s'y ajoute si la règle la donne. La croix se touche comme celle d'une rupture, et s'en va dès que la boucle est refaite.

**Comment il le sait** (`src/interface/boucle.js`, la trame seule). Des cellules meurent ; leurs voisines encore reliées à ton cœur ne se rejoignent plus que par un détour. Dix pas ou plus : c'était une boucle. Moins : un pore. Le seuil est choisi sur le tri. Un morceau de moins de cinq cellules se dit aussi s'il porte un organe, en construction, actif ou étiolé ; cela n'est jugé que par un essai, ces parties n'ont pas d'organe.

**Jugé contre le monde**, où une boucle est un trou du corps qui s'ouvre (`tools/sondes/boucles-211.mjs`, sans le code de l'écran). Relevé : [t2b1d-boucles.jsonl](releves/t2b1d-boucles.jsonl).

| graines jamais lues | parties | boucles perdues, dites | dont dix cellules de creux ou plus | croix « un chemin de moins » | vraies | pores | fausses |
|---|---|---|---|---|---|---|---|
| Le détour, l'automate | 20 | 20 sur 25 | 15 sur 15 | 21 | 20 | 1 | 0 |
| Le détour, il relie ses bras | 20 | 29 sur 34 | 21 sur 21 | 29 | 29 | 0 | 0 |
| Premier contact, quatre plans | 40 | 2 sur 2 | 2 sur 2 | 2 | 1 | 1 | 0 |
| **ceux qui agissent** | 80 | 51 sur 61 | 38 sur 38 | 52 | 50 | 2 | **0** |
| **ceux qui attendent** (Le détour, sans ordre après 3:00 ; `attendre3`) | 30 | 30 sur 50 | 20 sur 20 | 31 | 30 | 1 | **0** |

« Dites » : par cette croix, ou par celle d'une rupture au même endroit et au même tic.

- **Ce qui ne se dit pas** : 30 boucles sur 111. Toutes ont un creux de six à neuf cellules, et un détour juste sous dix pas pour la plupart. Aucune de dix cellules de creux ou plus ne manque.
- Les trois « pores » sont de vraies boucles de moins de six cellules : dites en trop si l'on veut, pas fausses.
- « Pose un Appel dessus : ton corps le recoud » : mesuré aussi, graines 641 à 650, au Détour. La même partie se rejoue depuis la croix, avec un Appel dessus puis sans : hors d'une plaie, 10 boucles sur 10 refaites avec lui, en une seconde le plus souvent ; sans lui, aucune en une minute. Relevé : [t2b1d-recoudre.jsonl](releves/t2b1d-recoudre.jsonl).
- **Sur une plaie fraîche, ce conseil ne tient plus.** Sur le tri, les trois croix qu'un Appel ne recousait pas étaient des coupes du scalpel. La phrase y dit maintenant « Une plaie fraîche est là : rien n'y repousse encore. » Sur les graines jamais lues, un Appel a refait la boucle deux fois sur trois quand même, en passant à côté de la plaie : la phrase est vraie de l'endroit, elle ne dit pas qu'un Appel serait perdu.
- Un toucher sur la croix d'une petite boucle ne dit pas « Un seul bras ici : rien à relier » : ses deux bouts se touchent presque, Relier n'a rien à y faire, l'Appel part.

**Vu sur la vraie page** (Le détour, graine 7, tic 2 985) : la croix et son étiquette sous le bras de gauche ; un toucher dessus pose l'Appel ; 1,7 s après, la boucle est refaite et la croix s'en va.

**Ce que ça coûte** : 0,03 ms par trame en moyenne, 0,8 au pire (Le détour, une partie entière).

## 10. 211-7 : la croix d'une bulle qui vient de s'éteindre

**C'était déjà vrai.** Depuis la décision 172 (b), un toucher à la place de la croix ne fait rien pendant une seconde, que la bulle se soit éteinte seule, qu'on l'ait fermée ou qu'une autre l'ait remplacée. Vérifié sur la vraie page : au doigt à 390 × 844, 133 ms après, aucun Appel ; à la souris à 1 400 × 966, de 323 à 620 ms après, aucun Appel ; le même point plus tard, un Appel part. Aucun code n'a changé. Un essai et deux mutations gardent la règle.

**Alors pourquoi le joueur neuf a-t-il perdu deux Appels ?** Ses deux clics sont venus 9 et 10,5 secondes après la dernière image qu'il avait regardée : la bulle s'était éteinte depuis plusieurs secondes. Le jeu était arrêté entre ses gestes, mais l'horloge des bulles, elle, courait. Ni 400 ms ni une seconde n'y auraient rien changé. Il jouait par images fixes, une toutes les quelques secondes : entre deux, il ne pouvait pas la voir partir.

## 11. Au doigt, le mot du ruban (décision 211, troisième défaut du § 4)

« Explorer jusqu'ici » et « Trop loin » passaient sous la ligne « Aucun Appel : ton corps attend… ». Le mot reste au-dessus du doigt. Si un panneau ou cette ligne y est déjà, il va à côté du doigt, dans le sens du geste, puis de l'autre côté, puis dessous. Sans place libre, il reste au-dessus. Vu à 390 × 844 : le glisser vers le haut de la table montre « Explorer jusqu'ici » sous le doigt, en entier.

**Limite** : dessous, la main peut le cacher en partie. C'est le dernier choix, et il n'arrive qu'en haut de la table.

## 12. Les essais, les mutations et les lignes touchées

- Quatre fichiers neufs, vus échouer avant leur code : `tests/remplacer-211.test.mjs` (10 essais), `tests/plaie-211.test.mjs` (5), `tests/boucle-211.test.mjs` (12), `tests/doigt-211.test.mjs` (4, dont celui de 211-7, vrai d'avance).
- **Essais changés, forme d'avant citée** : `lame-172` et `plaie-185` lisaient l'octet entier du champ 53, ils lisent maintenant leurs bits (décision 211-5).
- `tools/sondes/mutations-t2b1d.mjs` : **118 sur 118 prises** ; R, [Remplacer] ; P, la plaie ; B, la boucle ; D, le doigt et la croix d'une bulle. Une a d'abord survécu (B9) : la ligne qu'elle ôtait ne servait à rien. La ligne est partie, et la mutation vise celle qui sert.
- **Aucune règle ne change** : le bit neuf du champ 53 n'est lu que par l'écran. Cinq parties jouées ici et à 952ac4e8 (`vivres`, `trancher`, `assaut`, Le détour, La lampe) sont les mêmes, corps, trésor et ordres, au bit près. Les bornes de 191 (d) ne bougent donc pas.
- Sept mutations d'avant ont perdu leur motif : s1d C26, s2c1 O2, s2e H4, s2i E1, t2b1b C7 et C8, t2b1c U1. Refondues, rejouées : toutes prises.

Lignes touchées dans les fichiers où travaille T2b-4 :

| fichier | endroit | quoi |
|---|---|---|
| lentilles.js | l'import de trace-ordres.js ; `tracerRuban` et son appel | la place du mot du ruban (§ 11) |
| hud.js | l'import de textes/acte2.js ; la ligne de la feuille qui attend | `LIGNES_REMPLACER` (§ 7) |
| textes/acte2.js | après `LIGNE_REMPLACER` | `LIGNES_REMPLACER` |
| textes/ordres.js | `BULLES` | trois mots de la Morsure déplacée |
| textes/ressenti.js | les messages ; après `ligneRupture` | cinq phrases de [Remplacer], `morsureRestee` ; `BOUCLE_PERDUE`, `ligneBoucle` |

## 13. 211 (d) : la Poussée contourne Azur

### La condition, écrite avant de lire les graines qui jugent

Graines du jugement : 2601 à 2800, jouées une fois. Le tri s'est arrêté à la graine 40. « Aucun plan ne perd » veut dire, ici :

1. toutes les bornes de 191 (d) tiennent, et `ordres` ne gagne pas moins que `vivres` ;
2. trois joueurs qui poussent, `vivres+`, `trancher+` et `assaut`, 200 parties chacun, la règle neuve contre celle d'avant, graine par graine. Un plan perd si ses parties perdues par la règle dépassent celles qu'elle gagne de plus que la racine de leur somme. Les trois plans réunis se jugent de même ;
3. les deux témoins expliquent le résultat, ils ne le rachètent pas : la même Poussée un tic plus tard dit la taille du hasard ; la même Poussée vers un point sans intérêt dit ce que coûte une Poussée de plus.
