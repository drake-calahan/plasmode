# Lot T2b-20 : les fiches au doigt (décisions 254 b, 257 et 260 e, cahier du J3, § 0.136, § 0.139 et § 0.142)

Trois joueurs neufs ont joué au doigt, à 390 × 844. Ce lot corrige ce qui leur a résisté : des boutons coupés, un bras qui répond trois choses, un ordre qui ment à l'arrêt, une flèche qui quitte sa place.
Une règle change : **un bras vivant se rétracte** (257). Tout le reste est à l'écran.

**Verdict.**
- **Un Appel visé près de ton corps ne se perd plus.** Sur 29 390 touchers tirés au sol, à moins de 24 px du corps, le jeu en refusait **7 547**, un sur quatre : « Ton corps y est déjà ». **Maintenant, 0 sur 29 388.** C'est le reproche du joueur : « les Appels ne marchent plus sans explication » (T2b-27, § 18).
- **Ce que valent ces nombres.** Un joueur simulé joue 54 parties dans les six lieux, dont 30 à Premier contact. Toutes les vingt secondes, le doigt essaie des cases de sol libres autour du corps, à trois tailles de téléphone, au centre de la case. C'est la part des touchers près du corps, pas de tous ceux d'une partie. Un doigt qui se trompe de 4 px a encore 187 refus : il est alors tombé sur le flocon ou sur ton corps, et la réponse est vraie.
- **Une fiche montre tous ses boutons**, aux trois tailles de téléphone : 853 fiches et 2 833 boutons sur la vraie page, 100 %. Avant, un bouton sur dix se voyait mal à 390, un sur quatre à 360.
- **Aucun bras touché ne reste muet, et aucun toucher sur ton corps n'envoie un Appel** hors d'un flocon montré : 0 sur 13 824 touchers, dans cinq lieux.
- **Ce n'était pas toujours la fiche du bon bras.** Une fois sur onze, au centre de la cellule, elle était celle d'une forme voisine. T2b-24 le corrige : [Rétracter] ne propose plus jamais une partie qui n'a pas la cellule touchée, 0 sur 3 172 au centre, contre 140 sur 3 076 (§ 15).
- **Un Appel visé sur le sol ne se perd plus dans une fiche.** À côté d'une forme de ton corps, à 390, 902 Appels se perdaient sur 935, sans un mot. T2b-25 le corrige : la fiche s'ouvre toujours, et son premier bouton est [Appel ici] (§ 16). T2b-26 l'étend à l'Éveil, et sans Appel libre il demande quelle épingle remplacer (§ 17).
- **Au téléphone, le nom d'une forme neuve se pose à côté du corps**, plus jamais dessus (T2b-29, § 19).
- **Fermer une fiche n'envoie rien** que tu n'aies visé : 0 sur 20 728 touchers, contre 704.
- **Rétracter ne rapporte pas de sucre** : `vivres` gagne 32 parties sur 100 ; en rentrant tout à chaque pouls, aucune.
- **Un prix, au téléphone, près du fil d'Azur** : viser ce fil à 8 px près ouvre sa feuille du premier coup 50 fois sur cent, contre 63 avant ; en deux touchers, le compte est le même (§ 7).
- **Une borne d'avant reste manquée, comme sur v2** : une partie sur 80 a deux longs silences (§ 10).
- **Un joueur neuf reste à juger ces gestes.**
- Graines du lot : 4461 à 4600, et celles d'avant pour les bornes.

## 1. Une fiche montre ses boutons (254 b, 1)

À gauche avant, à droite maintenant ; la même partie, au même instant.

![La fiche d'une épingle au Dédale, à 390 : « Vu » et trois boutons coupés ; maintenant, tous ses boutons entiers, et la pause reste libre](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t2b-20/fiche-390.jpg)

- **Les boutons d'abord, le texte après.** Une fiche s'ouvre toujours par le haut.
- **Elle prend la hauteur qu'il lui faut, pas plus.** Elle couvre d'abord la rangée Lentille, Pouls, zoom ; jamais la pause : elle en fait le tour.
- **Le doigt qui l'ouvre ne presse rien.** Un bouton qui arrive sous lui ne prend pas ce toucher-là.

| la table des fiches, sur la vraie page | avant (78603683) | maintenant |
|---|---|---|
| 390 × 844 : fiches montrées en entier | 168 sur 209 | **279 sur 279** |
| boutons vus et pris par le doigt | 612 sur 686 | **931 sur 931** |
| 360 × 740 : fiches | 131 sur 206 | **280 sur 280** |
| boutons | 510 sur 666 | **946 sur 946** |
| 412 × 915 : fiches | 201 sur 230 | **294 sur 294** |
| boutons | 696 sur 750 | **956 sur 956** |
| la pause se touche, une fiche ouverte | 629 sur 645 | **853 sur 853** |

À droite, la table est celle de l'état réuni avec T3-5 (§ 14), une partie du Dédale de plus. Elle touche tout ce qui s'ouvre, dans les six lieux, et presse chaque bouton qui ouvre un aperçu ou une question (`tools/banc/fiches-254.mjs`, relevé `releves/t2b20-fiches.jsonl`). Un bouton compte s'il est entier, haut de 44 px au moins, et sous le doigt à ses cinq points. À l'acte II, que la campagne n'ouvre pas encore : 28 boutons sur 28 aux trois tailles (25 sur 29 à 360 × 740 avant).

**La table du lot seul a trouvé trois défauts que les essais ne voyaient pas**, corrigés, chacun avec son essai :
- [Lever et rétracter] passait sous la pause à 360 × 740, dans un navigateur récent ;
- un refus s'écrivait sur les boutons du panneau Pouls, une menace présente ;
- à l'Éveil, qui n'a pas de panneau Pouls, un refus au téléphone cassait l'écran.

## 2. Fermer une fiche n'envoie rien (254 b, 2)

- Le toucher qui ferme n'appelle que sur **un flocon montré**, comme le voulait 157 (b).
- Sur une tache floue ou sur le sol, il ferme et dit : « Feuille fermée : touche de nouveau pour appeler ».
- Mesuré : une fiche ouverte dans douze vraies parties, puis un toucher n'importe où, aux trois tailles. **0 Appel non visé sur 20 728 touchers** ; 704 avant, un sur trente (`tools/sondes/fermer-254.mjs`, relevé `releves/t2b20-fermer.jsonl`). Un flocon montré appelle toujours.
- Sur le sol à côté d'une autre épingle, la fiche se ferme et la loupe s'ouvre, comme au repos. Sur cette épingle même, sa fiche s'ouvre.

## 3. Un bras à toi s'ouvre du premier toucher (254 b, 3 et 257)

![La lampe, à 390 : « C'est ton corps » ; maintenant, la fiche du bras et [Rétracter]](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t2b-20/bras-390.jpg)

**La règle.** `rendre` accepte un bras vivant. Il rend tout ce qui tient à ton corps par l'endroit touché, du côté opposé au cœur. Rien ne change pour les formes, pour un bras mort, ni pour les rivales.

**La fiche** dit combien de cellules partent d'ici au bout, et ce qu'elles mangent. Elle offre [Rétracter], ou dit pourquoi elle ne le peut pas :
- c'est une boucle : la couper ici n'y détache rien ;
- il a moins de cinq cellules ;
- il est contre ton cœur ;
- il se rétracte déjà.

**L'aperçu dit le prix** : « Rétracter : 26 cellules à gauche de ton cœur, 11 S reviennent dans ton corps en 18 s », le Revenu perdu, l'Appel qui le renverrait. [Lever et rétracter] fait les deux d'un bouton. Si le retrait emporte le tronc, il le dit en premier : « Tout ton corps, sauf le cœur ».

**Un toucher sur ton corps n'appelle jamais**, sauf sur un flocon montré. Tout contre un bras, ou au bord d'un trou étroit, la fiche garde [Appel ici].

| ce que répond un toucher sur ton corps relié | avant, 2 322 touchers | maintenant, 6 912 touchers |
|---|---|---|
| rien d'utile, au centre de la cellule (« C'est ton corps », un Appel non visé) | 235 | **0** |
| à 4 px près | 223 | **0** |

Cinq lieux, trois tailles (`tools/sondes/bras-254.mjs`, relevé `releves/t2b20-bras.jsonl`). Les ciseaux d'une coupe annoncée gardent leur geste : les toucher tranche (215 d).

**Cette table est trop faible** : elle compte qu'une fiche utile s'ouvre, pas que c'est celle du bras touché. Le bon compte est au § 15.

**Les preuves de 257 (d).**

| | résultat |
|---|---|
| parties des plans qui ne rétractent pas, avant et après | 104 sur 104 identiques à l'octet |
| `vivres` | 32 gagnées sur 100 |
| le même, qui rentre tout son corps à chaque pouls | 0 |
| le même, qui rentre le plus long bras sans flocon | 1 |
| matière | conservée (`tests/bras-vivant-257.test.mjs`) |
| tic médian d'un grand corps, au banc, deux fois | + 0,57 % et − 0,38 % : rien de mesurable |

**Ce qui ne passe pas par cette fiche.**
- Une part détachée se recoud toujours du premier toucher (157 d).
- Là où [Rétracter] n'est pas encore ouvert, à l'Éveil : « C'est ton corps ».

## 4. Un ordre donné à l'arrêt a la réponse qu'il aurait en marche (254 b, 4)

![Le Dédale en pause, à 390 : avant, une épingle dessinée hors de portée ; maintenant, « Trop loin »](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t2b-20/arret-390.jpg)

- La page demande à la logique, sans rien changer à la partie, si l'ordre passerait. Refusé : la phrase est là tout de suite, et rien n'est noté.
- Pris : il se dessine comme un ordre donné en marche.
- Un second ordre sur la même épingle remplace le premier : il est jugé sans lui.
- Ton cœur arrêté à la main, le temps suspendu, le dit : « Ton cœur s'arrête dès que le temps avance. »
- La question coûte 1 à 3,5 ms, une fois par toucher.

## 5. Un aperçu se refuse (254 b, 5)

[Annuler] est à côté de [Confirmer], à tous les aperçus. Aucune phrase ne s'écrit plus sur un aperçu.

## 6. « Sortie » ne quitte pas sa place (254 b, 6)

- La flèche est à l'ouverture, ou dehors le long du mur. Jamais dans le dédale.
- Seul ce qui reste à l'écran la déplace. Une bulle, une fiche, un refus passent : elle ne bouge pas.
- La bulle et la ligne du carnet s'écartent de l'ouverture. Sans autre place, la bulle attend, et son temps avec elle.
- Carte grossie, l'ouverture hors de la vue : la flèche est au bord de l'écran, tournée vers elle.

Vérifié tous les cinq degrés du mur, à cinq tailles d'écran (`tests/sortie-t2b20.test.mjs`).

## 7. Le doigt près d'Azur, les boutons, l'aide (260 e)

![Le sol près d'Azur, à 390 : avant, sa feuille s'ouvre ; maintenant, la loupe laisse choisir](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t2b-20/sol-390.jpg)

**Le sol disputé ouvre la loupe.** Un doigt posé sur le sol, à côté d'une épingle ou du fil d'Azur, ouvrait la feuille de l'autre chose. Le même dessin touché en plein garde sa feuille du premier coup.

| le sol à côté de | Appel perdu, avant | maintenant |
|---|---|---|
| une épingle à toi, au centre | 30 % | 15 % |
| la même, à 8 px près | 38 % | 28 % |
| une épingle d'Azur, au centre | 13 % | 11 % |
| la même, à 8 px près | 17 % | 17 % |
| une case d'Azur, au centre | 5 % | 4 % |
| la même, à 8 px près | 15 % | 16 % |

Quatre parties, les mêmes des deux côtés. Ce qui reste perdu à côté d'une épingle à toi est son propre flocon, déjà appelé.

**Le prix.** À 390, viser le fil d'Azur avec 8 px d'erreur ouvre sa feuille du premier coup 50 fois sur cent, contre 63 : la loupe s'ouvre à la place, et demande.

**De bout en bout, presque rien ne bouge.** 60 parties, trois plans, les mêmes images des deux côtés (`releves/t2b20-deux.jsonl`) :

| viser le fil d'Azur, à 8 px près | avant | maintenant |
|---|---|---|
| 390 : sa feuille en un ou deux touchers | 16 008 sur 17 238 (92,9 %) | 16 004 (92,8 %) |
| 390 : toucher perdu | 813 | 812 |
| 823 : sa feuille en un ou deux touchers | 16 628 sur 17 354 (95,8 %) | 16 630 (95,8 %) |
| 823 : toucher perdu | 474 | 472 |

Il baisse donc de **quatre touchers sur 17 238** à 390 : ces quatre-là en demandent trois. Les têtes d'épingle et les cœurs répondent comme avant, au toucher près. Dans la loupe, le fil d'Azur passe devant une de ses structures toute proche ; sans cela, le compte baissait davantage.

**Une zone neutre autour des boutons.** De vrais touchers l'ont montré : le navigateur rapproche le doigt d'un bouton. Avant, un bouton agissait jusqu'à 8 px de son bord pour un doigt fin, 14 px pour un gros. Maintenant, jamais au-delà de 4 px (`tools/banc/marge-260.mjs`).

**L'aide dit comment bouger la vue** : « au doigt, glisse depuis le sol vide ; à la souris, glisse avec le bouton du milieu ; au clavier, les flèches. La grossir : deux doigts, ou la molette. »

## 8. Le titre d'une bulle (254 b, 7)

![Les bulles, à 390](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t2b-20/titres-390.jpg)

Il nomme ce qui arrive, et à qui. La légende garde le nom du dessin.

| avant | maintenant |
|---|---|
| Flèche jaune ; Flèche bleue, queue fendue | Tu avances ici ; Tu recules ici |
| Croix orange | Azur t'a coupé ; « Bras coupé » si ce n'est pas elle |
| Ciseaux ; Gueule dans un losange | Azur va couper ; Azur mord ici |
| Gueule dans un rond | Ta Morsure s'éteint |
| Cœur dans un losange, pour ses deux cœurs | Cœur d'Azur ; Second cœur d'Azur |
| Cœur creux dans un losange | Cœur d'Azur, hors de vue |
| Parts dorées | Tu presses le cœur d'Azur |
| Épingle bleue ; Filet bleu | Ordre d'Azur ; Azur mange ici |
| Tache jaune floue ; Pierre grise ; Chair sombre | Un flocon caché ; Un mur ; Bras coupé d'Azur |

- La phrase dessous ne redit pas son titre : « Un mur », puis « Aucun bras n'y passe. »
- Une autre rivale en face, le titre porte son nom.

## 9. Le téléphone couché

![À 823 × 412 : avant, le panneau couvre le cœur d'Azur ; maintenant, il garde sa largeur](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t2b-20/couche-823.jpg)

Une longue phrase élargissait le panneau de droite jusqu'au cœur d'Azur. Au-dessous de 480 px de haut, il garde ses 246 px : la phrase va à la ligne, et ses rangées se serrent. Aux autres tailles, rien ne change, aucune ligne de plus.

| 823 × 412, une partie de quatre minutes vingt | avant | maintenant |
|---|---|---|
| largeur du panneau | 246 à 325 px | **246 px** |
| cœur d'Azur connu, mais couvert | 18 images sur 113 | **0** |
| hauteur du panneau, la plus grande (le zoom commence à 292 px de lui) | 288 px | 286 px |

## 10. Les bornes d'avant

**Au doigt (T2b-17).** Premier contact, graines 501 à 520, 40 parties, 8 px d'erreur, du premier coup :

| | borne | v2 (c2914b36) à 390 | ce lot à 390 | v2 à 823 | ce lot à 823 |
|---|---|---|---|---|---|
| Poussée, par la tête de l'épingle | 80 % | 284 sur 333 (85 %) | **272 sur 334 (81 %)** | 295 sur 323 (91 %) | 292 sur 325 (90 %) |
| reprise d'une épingle | 80 % | 488 sur 537 (91 %) | 478 sur 540 (89 %) | 509 sur 537 (95 %) | 507 sur 540 (94 %) |
| coupe proposée | 100 % | 222 sur 222 | 146 sur 146 | 222 sur 222 | 146 sur 146 |
| parade | 100 % | 526 sur 526 | 520 sur 520 | 526 sur 526 | 520 sur 520 |

La Poussée est plus près de sa borne qu'avant. Le lot change le cours de 15 parties sur 40 ; dans les 25 autres, chaque compte est le même. Sur les mêmes images, la tête d'une épingle répond exactement comme avant (§ 7).

**À la souris (S1-18), à 1400 × 966** : les gestes de chaque ordre n'ont pas bougé (Appel 1, D'abord 2, Tenir 2, Lame 3, Route de 3 en 5, de 4 en 6).

**Le combat (237 et 247 c).** 80 parties, graines 1 à 10 et 541 à 580, quatre plans, trois tailles :

| à 1400, 823 et 390 | v2 (c2914b36) | ce lot | borne |
|---|---|---|---|
| silences que rien n'explique | 20, 20, 20 | 18, 18, 18 | 26 par quarante |
| de plus de dix secondes | 4 | 4 | 3 par quarante |
| **parties qui en ont deux** | **1** | **1** | **0 : manquée** |
| compte d'un combat écrit | 95,4, 95,3 et 95,3 % | 95,5 % | |
| quatre textes ou plus en mêlée | 1,3 % | 1,5 % | 12 % |
| le mot le plus démenti, « L'Appel 2 d'abord » | 8,3 % | 7,8 % | 10 % |

**La borne manquée l'est déjà sur v2**, dans la même partie et aux mêmes instants : `vivres`, graine 564, à 5:11 et 8:18, onze secondes chaque fois. Ce lot ne la crée pas et ne la corrige pas.

## 11. Essais et mutations

- **Essais neufs**, quatre-vingt-quatre ; ceux du jeu, vus échouer puis commis seuls : `fiches-t2b20` (12), `fermer-t2b20` (7), `bras-vivant-257` (7), `bras-ecran-257` (11), `arret-t2b20` (11), `sortie-t2b20` (7), `doigt-260` (7), `titres-t2b20` (5), `panneau-couche-t2b20` (2), trois dans `refus-260` ; un dans `verif-j3` ; `sondes-t2b20` (11) relit les relevés et les bornes.
- **Essais d'avant changés**, forme d'avant et décision citées : trente. `verite-194` lit quatre parties rechoisies : le doigt des automates passe par le contrôle, donc leurs parties changent. 640 parties relues, **aucune phrase fausse** à la carte de fin.
- **Mutations** : `tools/sondes/mutations-t2b20.mjs`, une par règle, **117 sur 117 prises** (`releves/t2b20-mutations.jsonl`), sur le code réuni avec T3-5. Les tables d'avant dont un motif a bougé sont remises et rejouées ; H7 de T2b-12 n'a plus de règle à muter, et le dit.
- **La suite entière du lot seul** (la réunion : § 14) : au banc distant, sur f3050b37, 5 466 essais verts sur 5 489. Les 23 rouges : les six dettes connues, quinze essais que le banc ne peut pas jouer (il n'a pas l'histoire du dépôt), et deux de `sondes-t2b20` qui attendaient les relevés commis juste après ; à la tête du lot, ils sont verts.

## 12. La relecture de T2b-19 (27/12)

Quatre lecteurs neufs ont relu quinze signes des panneaux et des bulles. Quatorze sont compris par les quatre. Trois mots restaient obscurs ; ils sont corrigés sur claude/t2b-19, en ligne depuis (99ac4177, 0a1320d0, b14fdf13, ce5d46b7, c1f6eadb).

| avant | maintenant |
|---|---|
| « Retour à 0 : sa cellule est morte, avance » | « Retour à 0 : la cellule d'Azur que tu pressais est morte, avance vers son cœur » |
| « Cœur creux dans un anneau », « Cœur creux dans un rond » | « Second cœur d'Azur », « Ton second cœur » |
| « Mords-la » | « Touche-la, puis [Morsure] » |

Deux écarts au téléphone, acceptés par le directeur : « À 0 » au lieu de « Retour à 0 », et « Il baisse » au lieu d'« Il redescend ». Les formes entières prenaient trois lignes. La table du lot passe à 125 mutations (112, et P1 à P13).

## 13. Ce qui est laissé

- **À 740 × 360, le panneau de droite peut encore descendre sur le zoom**, quand toutes ses phrases tombent à la fois. C'était déjà le cas.
- **Le sol à moins de 14 px d'une forme de ton corps ne s'appelle pas du premier coup au doigt**, à 390 : la fiche de la forme s'ouvre. Depuis T2b-25, son premier bouton est [Appel ici] : deux touchers suffisent (§ 16).
- **Deux ordres du même bras à l'arrêt** : une seconde Poussée ou un second [Rétracter] n'est refusé qu'à la reprise.
- **Une bulle peut encore couvrir ton propre cœur.**
- **L'image du dédale** où « Sortie » s'écrit au milieu vient du joueur neuf ; je n'ai pas refait sa scène sur la vraie page. Les essais la refont sur le modèle.

## 14. La réunion avec T3-5 (7b767847)

Vraie fusion : dc7bbfae. Dix fichiers en conflit, relus à la main. Aucun nom non défini ; les 91 tables de mutations se lisent encore contre le code.

![Au Dédale et à La lampe, sur l'état réuni : l'aperçu de [Rétracter] à 390 ; la feuille du cœur et son conseil à 390, 823 et 1400](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t2b-20/reunion.jpg)

**Ce qu'elle a demandé de changer.**
- **[Rétracter] dit en une phrase** le côté du cœur (257 b) et où va le sucre (254 c, 4). Chaque lot avait refait cette phrase ; six essais lisent la phrase réunie.
- **À l'arrêt, un cœur que l'on arrête mentait.** T3-5 efface son ordre quand tu touches sa propre case. T2b-20 disait alors « Ton cœur part dès que le temps avance. » Il dit : « Ton cœur s'arrête dès que le temps avance. » Sans ordre à effacer, il ne dit rien. Essai vu échouer (c8da90d2), code (7a67fd4f), mutations A11 à A13.
- **L'état de l'écran et la sortie du dédale** portent les champs des deux lots.

**Ce qu'elle règle.** « Rompu ici » ne se dit plus d'un bras vivant que tu viens de rétracter : la règle de T3-5 pour les bras rendus vaut pour lui (cinq vraies parties, aucune fois).

**Trois défauts trouvés en la relisant**, corrigés, chacun avec son essai vu échouer :
- pendant la demi-seconde qui suit un bouton, **la pause ne répondait pas sous une fiche haute** (20e1ddac, 0bee2e38, mutation H26) ;
- écarté d'une menace, **un refus pouvait s'écrire sur les puces d'une fiche**, [Épingle] ou [Cœur] ; c'est en ligne depuis T2b-2 (155d69e9, 8c32a0e0, mutation H27) ;
- **`verif-j3` ne lisait plus le journal du dépôt**, qui vient de passer un mébioctet : huit essais rouges à la CI de dc39f13a (fda1f4f5, c8131a7d).

La règle de 257 manquait aussi à `docs/v2/modele.md` : elle y est (674928fc).

**Les parties ne changent pas.** 80 parties, six lieux ou plans : 73 identiques à l'octet à T3-5 seul. Les sept autres (quatre de La lampe, trois de `trancher`) sont identiques à T2b-20 seul : le doigt de l'automate y passe par l'écran.

**Les bornes non plus.** Rejoués sur l'état réuni : les 80 parties de combat, les 40 au doigt, les 60 de la feuille d'Azur (du premier coup et en deux touchers), les 13 824 touchers sur un bras, tous identiques à ceux du lot seul. La fermeture d'une fiche, au doigt centré : 10 364 touchers, les mêmes réponses, 0 Appel non visé. Les chiffres des § 2, 3, 7 et 10 valent donc pour les deux, **la borne manquée comprise**.

**Essais et mutations.**
- La suite entière, au banc distant, sur 7a67fd4f : 5 514 essais verts sur 5 536. Les 22 rouges : les six dettes connues, quinze essais que le banc ne peut pas jouer, et un qui attendait le relevé des mutations ; à la tête, il est vert. Les trois défauts corrigés ensuite : leurs essais et ceux des fichiers touchés, rejoués ici.
- 117 mutations du lot, 117 prises. 706 autres, de trente tables dont un fichier a bougé, rejouées sur le code réuni : **706 prises** (`releves/t2b20-mutations-reunion.jsonl`).
- Quatre avaient cessé de l'être, et leurs essais sont renforcés (bfab6c00). Deux à cause de ce lot : depuis 257, un bras vivant se rend aussi, et l'essai ne comparait que des comptes (T2b-1b, E26 et E27). Deux depuis T2b-17, en ligne : plus aucun essai n'ouvrait la loupe sur un cœur fixe (H2 et H3 de 190 h). Le jeu, lui, n'avait pas de défaut.


## 15. Le bon bras (T2b-24)

![À 390, le même toucher sur le bras de droite (le rond rouge). À gauche, avant : la fiche du Tronc du haut, et [Rétracter] hachure le Tronc. À droite, maintenant : ce bras, ses cinq cellules, et le Tronc en puce](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t2b-20/bon-bras-390.jpg)

**La table du § 3 disait une chose trop faible.** « 0 sur 13 824 » compte qu'une fiche utile s'ouvre. Elle ne dit pas que c'est la bonne. Relu, le même relevé donne ceci, au centre de la cellule : une fois sur onze, la fiche d'une forme voisine, jusqu'à cinq cellules plus loin. Et 140 aperçus de [Rétracter] sur 3 076 rendaient une autre partie du corps que celle touchée. Sur v2 aussi : 140 sur 2 423.

**Pourquoi.** Une forme de ton corps se prend à 14 px du doigt. À 390, une cellule fait moins de 4 px. Cet aimant passait avant la cellule que le doigt touche en plein.

**La règle.**
- **La cellule de ton corps que le doigt touche passe avant une forme voisine.** Tout contre un bras, sur le sol, aussi.
- **Deux choses sous le doigt**, une forme à 4 px ou à la cellule d'à côté : si cette forme emporte la cellule touchée, sa fiche est la bonne. Sinon la loupe demande, et dedans la cellule touchée répond.
- À la souris, quand la carte est assez grande pour viser, la cellule sous le pointeur répond, sans loupe.
- **La fiche du bras garde en puces** ce que l'aimant tient d'autre, comme celle d'une forme : un second toucher ouvre la forme, ou la rivale, que le doigt visait peut-être.
- **L'appui long reste le geste des formes** (91 a) : il ouvre celle qui est à l'aimant.
- Le cœur, un site, une épingle gardent leur priorité.

| 6 912 touchers à chaque ligne, cinq lieux, trois téléphones | avant (b28e2ff4) | maintenant | borne |
|---|---|---|---|
| au centre : aperçus de [Rétracter] sans la cellule touchée | 140 sur 3 076 | **0 sur 3 172** | 0 |
| au centre : la fiche d'une forme qui n'a pas la cellule | 608, jusqu'à cinq cellules et plus | 272, toutes à une cellule : la forme l'emporte avec elle | |
| au centre : la loupe s'ouvre | 762 | **618** | pas plus de 5 % en plus |
| à 4 px : aperçus à deux cellules ou plus de celle visée | 106 sur 3 210, jusqu'à six | **5 sur 3 283**, à deux cellules | **0 : manquée de 5** |
| à 4 px : la loupe s'ouvre | 684 | 544 | |

(`tools/sondes/bon-bras-254.mjs`, relevé `releves/t2b24-bras.jsonl` ; ce que [Rétracter] rend est relu dans la règle du jeu, pas à l'écran.)

**La borne à 4 px est manquée de cinq, et reste ainsi** (acceptée). Le doigt est alors sur le sol, et une autre cellule de ton corps est plus proche de lui que celle visée. Les corriger ouvrirait plus de loupes que ces cinq-là n'en valent. À une cellule de distance, 279 aperçus (224 avant) : c'est l'erreur du doigt.

**Ton cœur prend plus large que lui, et c'est voulu.** 490 touchers au centre d'une cellule de ton corps ouvrent la fiche du cœur alors que la cellule est à plus de deux pas de lui. À combien de cellules :

| | 2 | 3 | 4 | 5 | au-delà |
|---|---|---|---|---|---|
| 390 × 844 | 3 | 114 | 34 | 11 | 0 |
| 360 × 740 | 3 | 111 | 38 | 22 | 0 |
| 412 × 915 | 3 | 114 | 36 | 1 | 0 |
| **les trois, au centre** | **9** | **339** | **108** | **34** | **0** |
| les trois, à 4 px | 9 | 333 | 101 | 48 | 8, à six cellules |

Jusqu'à trois ou quatre cellules, le doigt est sur le dessin du cœur lui-même.

**Et pour le sol ? Ce lot n'y change presque rien.** À 390, un doigt exact, sur une case de sol à côté de ton corps, trente parties (`sol-260.mjs --corps`, relevé `releves/t2b24-sol.jsonl`) :

| la case est à | l'Appel voulu part du premier coup | en deux touchers | il est perdu |
|---|---|---|---|
| 4 à 12 px d'une forme | 5 sur 935 | 28 | **902 : la fiche de la forme s'ouvre** |
| 12 à 16 px d'une forme | 414 sur 475 | 1 | 60 |
| 4 à 12 px d'un bras sans forme | 390 sur 965 | 15 | 560 : une forme un peu plus loin (314), ou un Appel qui part ailleurs (246) |
| 16 px et plus, forme ou bras | 1 999 sur 2 007 | 0 | 8 |

Les mêmes comptes sur v2. **Une forme de ton corps prend donc toujours le sol à moins de 14 px d'elle, et sa fiche n'offre pas [Appel ici]** ; celle d'un bras l'offre. Pour appeler là, il fallait grossir la carte. T2b-25 le corrige (§ 16).

**Les bornes au doigt tiennent.** Mêmes parties, mêmes touchers que l'état d'avant (b28e2ff4) ; relevés `t2b24-deux.jsonl` et `t2b24-loupe.jsonl` :

| | avant | maintenant |
|---|---|---|
| Poussée par la tête de l'épingle, reprise, coupe proposée, parade (§ 10) | tenues | identiques à l'octet, 40 parties |
| feuille d'Azur en un ou deux touchers, à 390, 8 px d'erreur | 16 004 sur 17 238, 812 perdus | **les mêmes** |
| la même, à 823 | 16 630 sur 17 354, 472 perdus | **les mêmes** |
| têtes d'épingle et cœurs, aux trois tailles, en un, deux ou trois touchers | | au toucher près |
| **une forme de ton corps, à 390**, doigt exact : du premier coup | 5 306 sur 8 653 | **5 683** |
| la même, à 8 px près : du premier coup, puis en deux | 5 794, puis 2 160 | 5 876, puis 2 192 |
| la même, à 8 px près : la fiche d'une autre forme d'abord, la bonne en puce | 355 | 491 : la loupe s'ouvre moins |
| le sol à côté d'une épingle ou d'Azur (§ 7) ; un Appel parti en fermant une fiche | 0 Appel | identiques à l'octet |
| J2-55, parties du Scripté, 1 000 touchers à 12 px près, paysage puis portrait ; la borne est 950 | 978 et 968 du premier coup | 975 et 965 ; 1 000 atteints des deux côtés, par la puce ou la loupe |

**Une fiche montre toujours ses boutons**, sur la vraie page, aux trois téléphones : 856 fiches, 2 897 boutons sur 2 898 (`releves/t2b24-fiches.jsonl`). Le dernier, à 360 × 740, a un coin pris pendant une seconde par la place de la croix d'une bulle tout juste partie (172 b, 3).

**Trois défauts trouvés en vérifiant**, chacun avec son essai vu échouer :
- **Une bulle étroite couvrait le haut des puces d'une fiche**, à 360 × 740 (« L'épingle 1 passe d'abord : ce bras pousse lentement. »). C'était déjà en ligne : la bulle se croyait haute de deux lignes, elle en fait trois. Elle compte maintenant ses mots entiers et la place de sa croix (c30a4c8f, fe6e294f). Sur 615 phrases du jeu mesurées sur la page, à 270 px, cinq se croyaient trop basses ; une reste, d'une ligne : « Le cœur d'Azur mange de nouveau ».
- **Un toucher pouvait s'arrêter sur une erreur**, sans rien ouvrir : quand toutes les cellules d'une forme sont données à une autre. Le défaut venait de ce lot, jamais en ligne (eafcbbc0, b35143b3). Ma sonde perdait ces parties sans le dire, deux sur vingt au plan `vivres` ; je les ai vues au compte.
- **Dans la loupe, toucher un bras sur un flocon ouvrait la fiche d'une épingle**, sans puce pour revenir : huit touchers vers ton cœur se perdaient à 390. De ce lot aussi (3de5739e, fe6e294f).

**Essais et mutations.**
- Essais neufs, dix-huit : `bon-bras-t2b24` (11), `bulle-lignes-t2b24` (2), `sondes-t2b24` (5), qui relit les relevés et les bornes. Aucun essai d'avant n'est changé.
- `tools/sondes/mutations-t2b24.mjs`, une par règle : **37 sur 37 prises** (`releves/t2b24-mutations.jsonl`). Trois motifs d'avant ont bougé et sont remis : G4 et G12 de T2b-1b, A12 de 163 (a) ; rejoués, pris.
- La suite entière, au banc distant : sur b35143b3, 5 531 essais verts sur 5 552. Les 21 rouges : les six dettes connues et les quinze essais que le banc ne peut pas jouer.
- 821 mutations d'avant, des tables dont un fichier a bougé, rejouées sur le même code : 819 prises. K3 et K6 d'i1 ne se jouent pas au banc, qui n'a pas les images des cartes ; c'était déjà le cas.

## 16. Un Appel ne se perd plus dans une fiche (T2b-25)

![À 390, le doigt (le rond rouge) sur le sol, à 10 px d'un bras. Avant : la fiche du Tronc, avec [Rétracter] et [Trancher] seuls. Maintenant : [Appel ici] d'abord, et une goutte en tirets là où l'Appel ira. Un toucher de plus, il est parti. À droite, sans Appel libre](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t2b-20/appel-ici-390.jpg)

Un joueur : « les Appels ne marchent plus sans explication ». Il touchait le sol à côté de son corps. La fiche d'à côté s'ouvrait, et rien n'y parlait d'Appel.

**Compté d'abord.** À 390, un doigt exact sur le sol, à 4 à 12 px d'une forme : 902 Appels perdus sur 935. **Aucune des 902 fiches ouvertes ne portait [Appel ici].** Seule celle d'un bras sans forme l'avait.

**La règle.**
- **Une fiche ouverte par un doigt posé sur le sol porte [Appel ici].** C'est son premier bouton, à gauche, devant [Rétracter], [Trancher] ou [Déplacer le cœur].
- **La carte montre où il ira** : une goutte en tirets, un « + » dedans, la pointe sur la case. La fiche ne la couvre pas.
- **Un toucher de plus l'envoie.** Rien ne part tout seul : un doigt qui rate son bras enverrait un bras.
- **Un doigt posé sur ton corps** ouvre la même fiche qu'avant, sans ce bouton.
- **Un flocon à l'aimant prend l'Appel**, comme sur le sol nu. Le bouton le dit : « Appel au flocon ».
- **Ton cœur, un site, une colonie** suivent la même règle.
- **À côté d'une colonie, [Appel ici] part du doigt.** Avant, son [Appel] partait vers la colonie : 103 fois sur 144, à plus de trois cases du doigt. Ce bouton reste, en dernier, et la nomme : « Appel au flocon ».
- **Ton corps prend la case entre-temps** : l'Appel et sa goutte vont à la case libre la plus proche.
- **Sans Appel libre, le bouton est grisé**, et la fiche commence par : « Appel ici : aucun Appel libre, lève une épingle, son Appel revient en 6 s. » **T2b-26 l'a changé** (décision 271 c, § 17) : le bouton y ouvre « Remplacer quelle épingle ? », comme le sol nu.

À 390, un doigt exact sur le sol, trente parties pour ton corps, à Premier contact, et vingt pour le cœur, les sites et les colonies, dans trois lieux (`sol-260.mjs --corps` et `--lieux`, relevé `releves/t2b25-sol.jsonl`) :

| le sol, à côté de | touchers | parti du premier coup | en deux touchers, avant | maintenant | fiches sans bouton, avant | maintenant |
|---|---|---|---|---|---|---|
| une forme, de 4 à 12 px | 935 | 5, comme avant | 28 | **761** | 902 | **0** |
| une forme, à moins de 4 px | 455 | 1, comme avant | 1 | **321** | 453 | **0** |
| un bras sans forme, à moins de 12 px | 1 423 | 565, comme avant | 109 | **482** | 503 | **0** |
| ton cœur, à moins de 12 px | 921 | 0 | 20 | **821** | 900 | **0** |
| un site, à moins de 12 px | 372 | 0 | 5 | **316** | 366 | **0** |
| une colonie, à moins de 12 px | 174 | 0 | 42 | **164** | 29, et 103 partaient ailleurs | **0** |

**Des 935, 169 ne partent pas là en deux touchers.** 56 fois, aucun Appel n'est libre : le bouton était grisé et disait pourquoi, T2b-26 le rend actif. 113 fois, un flocon est à l'aimant : le bouton le nomme, comme le sol nu.

**Ces 113 cachent un défaut du sol nu lui-même, trouvé en vérifiant.** 110 fois, ton corps tient déjà ce flocon : le jeu refuse l'Appel, « Ton corps y est déjà : vise un endroit qu'il n'a pas atteint. », alors que le doigt visait une case libre. Le sol nu fait pareil : à côté d'un bras sans forme, les 246 Appels « partis ailleurs » du § 15 visaient un flocon, tenu 245 fois. Relu dans la règle du jeu, trente parties, à 390, doigt exact. **T2b-27 le corrige** (décision 272, § 18) : un flocon que tu tiens déjà n'attire plus l'Appel.

**Aux trois tailles, 26 850 touchers exacts** : aucune fiche sans son Appel, aucun Appel envoyé ailleurs sans le dire. À 4 px d'erreur, le doigt tombe parfois sur ton corps, et la fiche n'a alors pas ce bouton : c'est voulu. **Au premier toucher, il part autant d'Appels qu'avant, partout, au toucher près.**

**Là où la fiche garde ses boutons et leur ordre** : le doigt sur la peau d'Azur, sur une épingle (4 px), sur une croix (9 px), sur le disque d'une colonie. Et à côté d'une épingle posée sur un flocon, si l'aimant ne trouve que ce flocon : il est déjà appelé.

**Une fiche montre toujours ses boutons**, sur la vraie page (`releves/t2b25-fiches.jsonl`) :

| | fiches | dont ouvertes par le sol | boutons vus | l'endroit marqué reste visible |
|---|---|---|---|---|
| 390 × 844 | 439 | 163 | **1 508 sur 1 508** | 160 sur 160 |
| 360 × 740 | 443 | 172 | **1 523 sur 1 523** | 160 sur 160 |
| 412 × 915 | 442 | 169 | **1 517 sur 1 517** | 152 sur 152 |

La pause reste libre à chaque fois. Neuf fois, au Dédale, la tête de la goutte passe sous le panneau du haut ; sa pointe se voit toujours. Hors de l'Éveil, sept fiches de ton corps ou de ton cœur, à 360 × 740, n'ont pas [Appel ici]. C'est ma sonde : la carte glissait encore quand elle touchait, et à chaque passage ce ne sont plus les mêmes. Une seule revient toujours : le second toucher, dans la loupe, tombe sur ton corps (relu à la case près).

**Les gestes d'avant.** Mêmes parties, mêmes touchers que T2b-24 : Poussée, reprise, coupe, parade, feuille d'Azur, loupe, bras, fermer une fiche (0 Appel non visé), tous identiques. Le sol près d'une épingle ou d'Azur (§ 7) répond la même chose au premier toucher ; en deux, il s'appelle plus souvent : 1 808 fois sur 4 403 à côté d'Azur, contre 1 681.

**Essais et mutations.**
- Essais neufs : `appel-ici-t2b25` (16), `sondes-t2b25` (5), qui relit les relevés et les bornes. `bras-ecran-257` suit la nouvelle place du bouton et cite sa forme d'avant.
- `tools/sondes/mutations-t2b25.mjs`, une par règle : **50 sur 50 prises** (`releves/t2b25-mutations.jsonl`). Cinq motifs d'avant ont bougé et sont remis.
- La suite entière, au banc distant : 5 552 essais verts sur 5 573. Les 21 rouges sont ceux de T2b-24 : les six dettes connues et les quinze essais que le banc ne peut pas jouer.
- 1 057 mutations d'avant, des tables dont un fichier a bougé, rejouées sur le même code : 1 047 prises. Neuf survivent, et survivaient déjà sur v2 sans ce lot, rejouées là aussi : 157 T2, s1d E5 et E11, s2c2 E9, s2c3 C5, T2b-14 P6, T2b-1b A2, T2b-3a I6 et I8, à reprendre. La dernière, i1 K3, ne se joue pas au banc.

**Laissé par T2b-25, fait par T2b-26** : à l'Éveil, le premier lieu, les fiches n'avaient pas ce bouton, et 51 Appels se perdaient sur 51 à moins de 4 px de ton corps (§ 17). Un joueur neuf reste à juger ce geste.

## 17. [Appel ici] fait ce qu'aurait fait le doigt sur le sol nu (T2b-26, décision 271)

![À l'Éveil, 390 × 844, au bout d'une minute, sans Appel libre. Le doigt (le rond rouge) est sur le sol, à côté d'un bras. Avant : la fiche de l'Artère, sans bouton. Maintenant : [Appel ici], et sa goutte. Pressé, il demande « Remplacer quelle épingle ? », comme le sol nu](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t2b-20/minute-eveil-390.jpg)

**Une seule règle, dans les six lieux.** Le bouton fait ce qu'aurait fait le doigt sur le sol nu, au même endroit, au même instant.

- **À l'Éveil aussi.** C'est le premier lieu, et 51 Appels s'y perdaient sur 51, à moins de 4 px du corps. Le § 5.6 du cahier du J1 dit « Aucun bouton » à la fiche du cœur et à celle d'une structure. Il reçoit cette exception : « sauf ouverte par un doigt posé sur le sol : [Appel ici] ». Une fiche ouverte sur ton corps reste celle du J1.
- **Sans Appel libre, le bouton reste actif** et ouvre « Remplacer quelle épingle ? ». T2b-25 le grisait.
- **Il n'est gris que là où le sol nu refuse** : tous tes Appels sont en train de partir, ou la règle refuse cette case. La fiche dit alors pourquoi, avec les mots du sol nu.
- **[Appel au flocon] d'un flocon qu'une épingle appelle déjà** ouvre cette épingle, comme le sol nu.

**Un essai compare les deux chemins, lieu par lieu** : même commande, ou même refus. Il joue de vraies parties des six lieux et touche le sol à côté du corps.

**Une phrase change.** Sans Appel libre et sans épingle à remplacer, un Appel disait « …, puis mords ». C'était la phrase de la Morsure. Il dit maintenant : « Aucun Appel libre : attends qu'un Appel se libère. » La Morsure garde la sienne.

**Le coût.** Pour savoir si le bouton doit être gris, la page demande à la règle du jeu. Elle le fait une fois par seconde de jeu et à chaque Appel qui se libère, pas à chaque image.

**J1-19, les vrais événements de l'Éveil**, à la souris, à 823 × 707 et à 390 × 844 : les gestes donnent leurs commandes, 1, 1, 1, 1, 0, 0, et aucune erreur. La sonde attend maintenant 20 s une page lente, au lieu de 6 : sans carte graphique, [+], [−] et la vitesse répondaient trop tard, avant ce lot aussi. Sur une page très lente, un toucher bref compte parfois comme un appui long, et le bouton ne répond pas : au téléphone, [−] et la vitesse sont donc vérifiés à la main, sur la vraie page, 9 fois sur 9.

**Une limite.** Un nom de forme sous le doigt ouvre sa forme, sans [Appel ici] : c'est le nom que le doigt touche.


## 18. Un flocon que ton corps tient n'attire plus l'Appel (T2b-27, décisions 272 et 274 c)

**Le défaut.** Le doigt vise une case libre, près d'un flocon que ton corps tient déjà. L'aimant y menait l'Appel, et le jeu répondait : « Ton corps y est déjà : vise un endroit qu'il n'a pas atteint. » Avec [Appel au flocon], T2b-25 mettait même ce refus sous le doigt.

**La règle.**
- **L'Appel part de la case visée** quand le flocon voisin est tenu. Même règle pour le toucher, le glisser, la Route, [D'abord], [Appel ici] et l'aperçu.
- **Le compte des cases est celui de la règle du jeu**, pas un compte à part : ce que l'aimant ignore est exactement ce que le jeu refuserait.
- **Un flocon tenu en partie seulement** attire encore, vers sa case libre la plus proche.
- **Une part détachée de ton cœur ne tient pas un flocon** : il attire comme avant. Un flocon libre, vide ou tenu par une rivale aussi.
- **[Tenir] garde son aimant** : un flocon tenu est justement sa cible.
- **Le doigt sur le flocon même**, c'est-à-dire sur ses cases, garde sa réponse, qui est vraie.

**[Appel] d'une colonie, à Carmin.** Il partait toujours vers son centre (82 f), même quand ton corps y était, et le jeu le refusait. Il va maintenant à la case libre de la colonie la plus proche de ce centre. Quand la règle le refuserait encore, il est gris et dit pourquoi. **C'est un changement à 82 (f).**

**La borne : aucun bouton offert en clair que le jeu refuserait à cet instant.** Chaque Appel est demandé à la vraie règle, dans la partie elle-même (`sol-260.mjs`, relevé `releves/t2b27-sol.jsonl`) :

| où vise le doigt | touchers, avant puis maintenant | refusés avant | refusés maintenant |
|---|---|---|---|
| le sol, à moins de 24 px de ton corps, exact | 29 390, 29 388 | **7 547** | **0** |
| le même, à 4 px | 29 390, 29 388 | 7 404 | 187, tous vrais |
| près de ton cœur, d'un site ou d'une colonie, exact | 13 249, 13 281 | 5 311 | 0 |
| le même, à 4 px | 13 249, 13 281 | 4 528 | 6, tous vrais |
| le sol près d'Azur, exact et à 8 px | 28 098, 28 098 | 914 | 38, les mêmes qu'avant |
| le bouton [Appel] d'une colonie, dans les deux premières familles | tous | 1 263 | 0 |

**Comment ces touchers sont tirés.** Ce sont de vraies parties, jouées par un joueur simulé dans les six lieux (54 pour le sol, 30 à Premier contact, 8 à l'Éveil, 4 dans chaque autre lieu ; 36 pour le cœur, les sites et les colonies), et arrêtées toutes les vingt secondes, toutes les dix à l'Éveil. À chaque arrêt, le doigt essaie des cases de sol libres et vues, à moins de 24 px de ton corps : une par tranche de 4 px. « Exact » : au centre de la case. « À 4 px » : il se trompe de 4 px, dans une direction qui tourne. La carte est entière à l'écran. Le toucher passe par le code de la page, sans navigateur.

**Ce que ça vaut pour un vrai doigt.** Ces nombres disent ce qui arrive quand on vise le sol près de son corps, pas la part de tous les touchers d'une partie. Un vrai doigt se trompe plutôt de 4 à 8 px. À 4 px, il reste 193 refus sur 42 669 : à chaque fois, le doigt est tombé sur le flocon ou sur ton corps, où la réponse est vraie.

**Ce que le doigt obtient maintenant** : près de ton corps, l'Appel voulu part en un ou deux touchers 99 fois sur 100 au centre d'une case, et 95 fois sur 100 à 4 px. Avant, 73 et 70.

**Les flocons libres sont touchés aussi souvent qu'avant.** J2-55 : 980 fois sur 1 000 en paysage et 970 en portrait, contre 975 et 965 ; par la puce ou la loupe, 1 000 sur 1 000 des deux côtés.

**Les gestes d'avant.** Mêmes parties, mêmes touchers : l'aperçu de [Rétracter] sur le bon bras, dans six lieux, et les gestes des bras, dans cinq, répondent comme avant la réunion avec v2, à l'octet. Les autres gestes d'avant (Poussée, coupe, loupe, fermer) ne sont pas rejoués sur la tête réunie.

**Les dix-huit joueurs simulés, graines 501 à 600, par paires.** 1 800 paires : 673 parties gagnées avant, 668 après. Deux sont gagnées en plus et sept perdues en plus : -0,28 point, marge à 95 % : 0,33. **C'est dans la marge, de peu, et ça penche du côté des pertes.** 97 parties changent. Les pertes : `centreDabord` 2, `vivres` 2, `complet4SansLame`, `ordres4Pare` et `ordresEtat` 1 chacun ; les gains : `centreDabord` et `prendreUn`, 1 chacun. Mesuré sur da6f0c22 contre 74423928, avant la réunion avec v2.

**Laissé.** Deux flocons à une case l'un de l'autre, le doigt sur le cercle du libre : la fiche s'ouvre sans [Appel ici]. Près d'Azur, 38 touchers sur 28 098 sont encore refusés, comme avant, pour une autre raison : le doigt est tombé sur des ciseaux qu'on ne peut pas parer, faute d'Appel libre (24) ou trop loin de ton corps (14), et le jeu le dit.


## 19. Au téléphone, un nom se pose à côté du corps (T2b-29, décision 274 d)

![Le détour, 390 × 844, trois instants, avant puis maintenant. « Artère » couvrait la forme qu'il nomme et l'épingle 1 ; il se pose à côté](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t2b-20/noms-390.jpg)

À 390, une case fait 4 px et le nom d'une forme neuve 48 px de haut. Il se posait à 6 px de la forme, donc sur elle, sur le flocon et sur le bout du bras.

**La règle, au téléphone.**
- **Le nom prend la place libre la plus proche**, hors de ton corps. Un fil le relie à sa forme quand il ne la touche pas.
- **Un flocon ou une épingle à toi**, il ne les couvre que s'il n'y a pas d'autre place.
- **Il garde sa place** tant qu'elle est libre : un corps qui pousse ne le fait pas danser.
- **Sans place, il n'est pas dessiné.** La forme garde son contour.
- **Un grand écran garde la règle d'avant.**

**Compté** sur trois lieux, graine 1, trois tailles de téléphone (`noms-corps-274.mjs`) : 156 noms passaient sur ton corps avant ; maintenant 0 sur 192. La mesure plus large, six lieux et huit graines, n'est pas lue.

**Un défaut trouvé par un essai d'avant.** Le bouton du nom faisait allouer 32 octets à chaque image. Corrigé avant de sortir : le compte est celui de v2.

## 20. Essais, mutations et ce qui reste (T2b-26, T2b-27, T2b-29)

- **Essais neufs** : `appel-ici-t2b26`, `flocon-tenu-t2b27`, `nom-a-cote-t2b29`, et `sondes-t2b27`, qui relit les relevés et les bornes.
- **Mutations**, sur la tête réunie : T2b-26, 25 sur 25 prises ; T2b-27, 20 sur 20 ; T2b-29, 19 sur 19 (`releves/t2b26-`, `t2b27-` et `t2b29-mutations.jsonl`). À ba5fedca, cinq survivaient : § 21.
- **Des parties rechoisies**, forme d'avant citée. Le doigt des joueurs simulés passe par le contrôle, donc leurs parties changent : `sondes-t2b3b` (graine 305, puis 313), `verite-194`, `automate-ecran-lieux-j2`.
- **Une partie perdue** : le joueur scripté, joué par le doigt, perd au temps la graine 1 de Premier contact ; sur v2, il la gagne à 6:24. Des graines 2 à 10, les neuf sont gagnées des deux côtés, huit au même tic, et la graine 8 plus tôt (5:30 au lieu de 6:42). Ce n'est pas réglé, c'est dit : l'essai I7 joue maintenant les graines 1 à 5, en veut quatre gagnées, et garde ses autres conditions sur les cinq.
- **Allocations**, machine calme, ordre A B B A, trois fois contre v2 : 90,6 octets par image sur v2, 90,8 sur la tête ; avec une lecture ouverte, 32 de moins (`releves/t2b27-allocations.jsonl`).
- **Le combat (237 et 247 c)**, tête réunie contre v2, les 80 parties du § 10, aux trois tailles : 19 silences que rien n'explique (18 sur v2), 4 de plus de dix secondes (4). **La borne « aucune partie avec deux longs silences » reste manquée** : 1 partie, comme sur v2.
- **Pas mesuré sur la tête qui sort** : les noms dans les six lieux.
- **La suite** : T2b-31, mesuré et pas codé, est dans [t2b-31-sous-un-panneau.md](../reprise/t2b-31-sous-un-panneau.md).

## 21. Cinq règles sans essai, reprises

Rejouées à ba5fedca, cinq mutations survivaient. **Aucune ne touche du code mort** : chaque règle compte encore, mais plus aucun essai ne passait par elle. Rien n'est changé dans le jeu.

**La cause.** Pour D1, D2 et D3, les essais de T2b-26 jouaient de vraies parties, où la colonie était tenue en entier. Depuis T2b-27, un flocon tenu n'attire plus l'Appel : la question ne s'y pose plus. Elle reste pour une colonie en partie à toi, ou qu'une part détachée de ton corps occupe. Pour A5 et E2, l'essai ne posait pas la scène qui les distingue.

| mutation | la règle | la scène où elle compte encore |
|---|---|---|
| T2b-26 D1, D3 | [Appel ici] part du doigt, pas de la colonie ; il se sert de l'aimant du doigt | entre ton cœur et une colonie en partie à toi |
| T2b-26 D2 | là où le sol nu enverrait l'Appel à la colonie, [Appel ici] aussi | à côté d'une forme, près d'une telle colonie |
| T2b-27 A5 | l'Appel vise la part détachée, pour la recoudre | le doigt juste au-dessus d'elle, le flocon encore libre au-dessous |
| T2b-27 E2 | l'[Appel] d'une colonie va à son centre | ton corps la tient sans avoir ce centre |

`tests/regles-t2b27.test.mjs`, quatre essais, prend les cinq. Les scènes sont posées à la main ; je n'ai pas compté combien de parties y passent.
