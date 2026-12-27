# Lot T2b-1d : l'aperçu du clic (décision 211, cahier du J3, § 0.93)

Le lot T2b-1c disait « le trait se montre avant de cliquer ». C'était vrai du glisser, de la croix et d'un ordre armé. Ce n'était pas vrai du geste le plus courant : la souris sur le sol, puis un clic. Rien ne se dessinait, et la carte « Hors de ton corps, Stock 0 S » s'ouvrait à la place. La phrase fausse est corrigée dans [lot-t2b-1c.md](lot-t2b-1c.md), § 10, avec sa raison.

**Verdict du point 1 (211 a).** À la souris, sans rien d'armé ni d'ouvert, l'écran montre avant le clic ce que le clic fera.
- **211-1, tenu** : 2 000 points sur 2 000 sont justes.
- **211-2, tenu sur l'image entière** : + 7 % en médiane, borne 10. La part du calcul seul monte de 36 %, 0,17 ms par image ; elle reste sous celle de la page en ligne (§ 3).
- **211-3, tenu** : vu sur la vraie page aux trois tailles. Regarder les images a montré trois défauts que les essais ne voyaient pas ; deux sont corrigés, le troisième est au doigt et attend une décision (§ 4 et § 6).

Restent à faire dans ce lot : 211-4 à 211-7, puis 211 (d) sur sa branche à part.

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
3. Au doigt, le mot du glisser passe encore sous cette ligne : voir § 6.

## 5. Les essais et les mutations

- `tests/survol-211.test.mjs`, 19 essais, vus échouer avant le code : 1c9871ca (10 sur 12), 7f33859b (le fichier entier), 809432c7 et 7c69f71e (un chacun).
- Aucun essai d'avant n'a changé.
- `tools/sondes/mutations-t2b1d.mjs` : 61 sur 61 prises. Relevé : [t2b1d-mutations.jsonl](releves/t2b1d-mutations.jsonl).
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
- **Reste, au doigt et au portrait** : pendant un glisser vers le haut de la table, avant le premier Appel, le mot du ruban (« Explorer jusqu'ici », « Trop loin ») passe sous la ligne « Aucun Appel : … ». C'était déjà ainsi. Je n'y ai pas touché : 211 (b) dit qu'au doigt rien ne change, et ce mot se place dans lentilles.js.
