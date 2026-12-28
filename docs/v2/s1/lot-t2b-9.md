# Lot T2b-9 : une coupe annoncée se pare (décisions 215 d, 219 f et 222, cahier du J3, § 0.97, § 0.101 et § 0.104)

Azur annonce sa coupe six secondes avant. Avant ce lot, la Lame n'y pouvait presque rien : elle faisait tomber l'annonce, et Azur la refaisait dans la seconde.
Maintenant la coupe a une porteuse, la cellule que montrent les ciseaux. Tranchée, la coupe tombe, et Azur a payé son essai.

**En bref.** Sur 200 graines jamais lues, les 506 Lames données aux ciseaux ont fait tomber les 506 coupes. La parade rend 0,55 de ce que la coupe coûtait au joueur (0,70 quand il a un Appel libre) ; la même Lame ailleurs ne rend rien. Tous les critères sont tenus. Chaque coupe annoncée a maintenant une fin écrite. Le lot est réuni avec la carte dessinée de T2b-4 et la sortie 22, et les bornes tiennent encore.

## 1. Ce qui change

| où | avant | maintenant |
|---|---|---|
| une coupe annoncée | elle part si une cellule d'Azur, n'importe laquelle, ou son territoire, est à portée du trait à l'échéance | une cellule d'Azur la porte. Morte, ou coupée de son cœur avant l'échéance, la coupe tombe à l'instant |
| ce que paie Azur pour une coupe parée | rien : elle réannonçait dans la seconde | ce que coûte une coupe qui part : un Appel pris 3 pouls, et sa coupe du pouls |
| le passage qu'elle visait | il se réannonce aussitôt | il est fermé 3 pouls, à deux cases près. Un autre bras reste coupable |
| toucher les ciseaux | la feuille de l'annonce | ta Lame tranche la cellule qui les porte. Si elle ne le peut pas, la ligne du bas dit pourquoi. Un appui long ouvre la feuille, et [Trancher] y fait le même geste |
| dès l'annonce, en bas ; et au doigt ou à la souris sur les ciseaux | rien | « Touche les ciseaux : ta Lame la pare. », ou ce qui l'empêche : « Aucun Appel libre pour parer. », « Coupe d'Azur : trop loin pour ta Lame. », « Coupe d'Azur : son cœur arrête ta Lame. » |
| l'issue | « Coupe d'Azur parée », et parfois Azur recommençait | « Coupe d'Azur parée » si ta Lame, pendant l'annonce, a tranché la porteuse ; « Pas de coupe : Azur a perdu ce bout de bras » si elle l'a perdue autrement ; « Azur n'a pas coupé » si elle n'a rien tranché ; « Rompu ici : coupe d'une rivale » si un morceau s'est détaché ; « Azur a coupé : tu perds 5 cellules. » sinon |

- **Ta Lame, elle, part au doigt : elle n'a pas d'échéance.** La règle n'a donc pas d'objet de ton côté (215 d).
- Un trait passe en travers du bras quand c'est possible. Sinon il penche, ou part de ton corps. Sur 466 réponses relues : droit 402, penché 57, depuis ton corps 7.
- La règle ne vaut que sous la donnée `conduite: 1`, comme les règles d'Azur depuis la décision 162. Les journaux de la campagne et les autres lieux jouent à l'identique.
- Une coupe refusée par la règle à son échéance n'est ni parée ni payée. C'était ainsi avant.

## 2. Pourquoi la coupe tombait malgré la Lame

147 minutes jouables du lot T2b-7, relues avant de coder ; 110 coupes tombées sur le joueur qui parait.

| cause | coupes | ce que le lot y fait |
|---|---|---|
| Azur recommence aussitôt, ton Appel encore pris par la Lame | 53 | elle a payé, et ce passage est fermé |
| autre chose porte la coupe : une cellule d'Azur déjà là (19), née depuis (9), son territoire seul (3) | 31 | une seule porteuse |
| la Lame est refusée : hors de portée (12), sur son cœur (1) | 13 | le trait des ciseaux se choisit seul ; sinon l'écran le dit |
| aucun Appel libre, sans parade avant | 13 | rien ; l'écran le dit |
| la Lame arrive trop tard | 0 | |

Une phrase du lot T2b-7 se corrige : « la Lame n'arrête qu'une coupe sur trois ». Quand elle partait, elle faisait tomber l'annonce 150 fois sur 181. C'est la réannonce qui reprenait le gain.

## 3. Les critères

Graines 2201 à 2400, assaut et trancher, lues une seule fois, au code c90a7854 : 1 090 minutes rejouées, dont 406 où le joueur est coupé si l'on ne fait rien. On rejoue la même minute quatre fois : sans rien faire, avec la Lame aux ciseaux deux secondes après chaque annonce, avec la même Lame sur une autre cellule d'Azur du même contact (le témoin), et sans jamais être coupé. On compte les minutes où Azur finit à ta merci.

| critère | borne | mesuré | |
|---|---|---|---|
| 215-1, la parade fait tomber la coupe | 90 sur 100 | 506 sur 506 Lames données ; 13 autres refusées, un cœur d'Azur sur le trait (506 sur 519) | tenu |
| 215-1, ce que l'écran dit de l'issue | vrai 100 fois sur 100 | « parée » : 1 569 sur 1 569 ; toutes phrases, voir § 5 | tenu |
| 215-2, la part de l'écart rendue | la moitié, p < 0,05 | 0,55 (à merci 146 contre 67, jamais coupé 211 ; + 93 − 14, p < 0,0001) | tenu |
| 215-2, avec un Appel libre (299 minutes) | la moitié | 0,70 (+ 87 − 14) | tenu |
| 215-3, le témoin | un quart au plus | 0,04 (+ 21 − 16, p = 0,51) ; avec un Appel libre 0,04 | tenu |
| 215-4, `vivres` à merci | pas de recul (159 avant) | 168, p = 0,049 | tenu |
| 215-4, `trancher` | id. (116) | 113, p = 0,72 | tenu |
| 215-4, `assaut` | id. (153) | 155, p = 0,86 | tenu |
| 215-4, `ordres` contre `vivres` | pas de différence | 170 et 168, p = 0,77 | tenu |
| 215-4, `attendre3` | 50 au plus | 20 (18 avant) | tenu |
| 215-4, J2-38 ; tic médian | tenu ; + 10 % au plus | 10 sur 10 ; + 6 % au pire de trois lieux | tenu |

- **La parade ne vaut que ce que vaut ton Appel.** Sans Appel libre (87 minutes), elle rend 0,10 : rien de sûr (+ 3 − 0). La Lame n'est pas partie 164 fois faute d'Appel.
- **Elle aide deux fois plus celui qui tranche (0,74) que celui qui assaille (0,30).** L'assaillant a ses Appels pris ailleurs.
- Le jugement porte sur la Lame d'avant la décision 224. La Lame raccourcie à la portée vient avec T2b-10.
- Les mêmes minutes rejouées après les corrections d'écran du § 5 donnent les mêmes nombres (507 Lames, 507 coupes tombées ; 146 et 211). C'est une relecture, pas un second jugement.

Relevés : `releves/t2b9-juge.jsonl`, `releves/t2b9-bornes.jsonl`, `releves/t2b9-melee.jsonl`.

## 4. Ce qui a été essayé et n'entre pas

Graines d'essai, 137 ou 138 minutes coupées si l'on ne fait rien ; le geste part deux secondes après chaque annonce.

| le geste | Azur à merci | contre rien, par paires | annonces où il est parti | coupes quand même |
|---|---|---|---|---|
| rien | 16 | | | |
| **ta Lame aux ciseaux** | **37** | + 24 − 3, p = 0,00005 | 176 | **0** |
| un Appel au point visé | 13 | + 3 − 6, p = 0,51 | 182 | 154 |
| un Appel de l'autre côté de la coupe | 13 | + 3 − 6, p = 0,51 | 161 | 142 |

- **L'Appel ne pare pas (219 f, 222 a).** Le bras grossit bien, de 4 à 7 cellules sous le trait, et la coupe en tranche 7 au lieu de 4. La règle qui protège un bras épais (une veine à la moitié du maximum) ne joue jamais ici : la veine est à 0,14 du maximum, avec ou sans Appel, la plus grosse vue à 0,40.
- **« Un bras de 7 cellules n'est qu'entaillé » : refusée (222 a).** Comptée après coup, elle tiendrait 58 fois sur 100 avec l'Appel, 19 sans rien.
- **« Avec quelle épingle ? » : refusée par son seuil (222 b).** Sans Appel libre, une épingle levée payait la Lame. Les 45 Lames ainsi payées ont fait tomber 45 coupes. Mais sur les 34 minutes sans Appel libre, la part rendue ne passe que de 0,06 à 0,12, pour un seuil de 0,30 : l'épingle levée est presque toujours celle qui presse son cœur (la Morsure 33 fois sur 45), et la merci s'éloigne avec elle. Code gardé sur la branche `essais/t2b9-payer`.
- Une parade gratuite rendrait presque tout (64 mercis sur les 66 de « jamais coupé »). Ce qui manque est donc le prix, pas la parade.

Relevé : `releves/t2b9-essai.jsonl`.

## 5. Les phrases

- **Sur la carte, l'alerte seule** : « Coupe d'Azur dans 6 s », aux ciseaux. C'est la règle de la carte dessinée (206) : le geste ne s'y écrit pas une seconde fois.
- **En bas, dès l'annonce** : « Touche les ciseaux : ta Lame la pare. », ou ce qui l'empêche : « Aucun Appel libre pour parer. », « Coupe d'Azur : trop loin pour ta Lame. », « Coupe d'Azur : son cœur arrête ta Lame. » La ligne change à l'instant où l'empêchement change.
- **À la souris, sur les ciseaux** : la même phrase, avec le compte. **La première fois**, la bulle du signe la dit aussi.
- **Sur la feuille**, à l'appui long : « Pour la parer : touche les ciseaux, ta Lame tranche la cellule qui la porte. Elle ne recommence pas ici avant 18 s. »
- L'écran et le geste lisent la même réponse (`src/interface/parer.js`) : une phrase ne promet jamais un geste que le doigt n'a pas.

**Une coupe annoncée a toujours une fin dite.** Quand la coupe te prenait des cellules sans détacher de gros morceau, l'écran ne disait rien (7 fois sur 28 aux premières parties lues). C'est une décision du directeur, prise le 27/12 à 5 h 20 sur ce constat ; elle complète la décision 215 (écran) et n'a pas de numéro à elle. Il y a quatre fins, une seule par coupe, à la même place, tout de suite, six secondes :

| ce qui est arrivé | la phrase |
|---|---|
| ta Lame a tranché la cellule qui la portait | « Coupe d'Azur parée : elle n'a rien tranché. » |
| elle est tombée sans toi, ou n'a rien trouvé | « Pas de coupe : Azur a perdu ce bout de bras. », « Azur n'a pas coupé : elle n'a rien tranché. » |
| un morceau de cinq cellules ou plus s'est détaché | « Rompu ici : coupe d'une rivale. … » |
| elle t'a pris des cellules, rien de plus | « Azur a coupé : tu perds 5 cellules. » (« 1 cellule ») |

La trame dit pour cela qui a coupé (événement `coupe`, a3 ; `docs/v2/trame.md`).

**Chaque phrase est relue dans le monde**, par un code qui n'est pas celui de l'écran (`verite-215`) : le geste est joué sur une copie de la partie, l'empêchement est cherché trait par trait, l'issue et le nombre sont lus dans la règle.

| lecture | parties | phrases relues | fausses |
|---|---|---|---|
| au jugement, 2201 à 2400, code c90a7854 | 1 800 | 14 655 | 35 (joueurs qui attendent 2 sur 1 325, joueurs qui agissent 33 sur 13 330) |
| après correction, 2201 à 2400 et 1 à 200, code 46378273 | 3 600 | 29 487 | 0 (0 sur 2 443, 0 sur 27 044) |
| sur la réunion, mêmes graines, avec la fin de chaque coupe, code 035ec21e | 3 600 | 41 121 | 0 (0 sur 3 285, 0 sur 37 836) |

Sur la réunion, 11 477 coupes annoncées : 3 135 parées, 2 231 tombées seules, 3 785 « Rompu ici », 2 270 « Azur a coupé : tu perds N cellules. » Chacune a une fin et une seule, le nombre juste ; les 56 autres sont arrêtées par la fin de la partie. Une coupe sur cinq finissait donc sans un mot.

Les 35 avaient trois causes, corrigées :
- « Azur n'a pas coupé » après une coupe arrêtée par ton cœur, mais qui avait déjà coupé. La règle n'annonce plus la chute d'une coupe qui a pris une cellule.
- « Azur a perdu ce bout de bras » pour un reste gris qui l'était déjà à l'annonce.
- « Touche les ciseaux » alors qu'un second cœur d'Azur arrêtait le trait.

Relevés : `releves/t2b9-verite.jsonl`, `releves/t2b9-verite-relue.jsonl`, `releves/t2b23-verite.jsonl`.

## 6. Les essais

Neufs, chacun vu rouge avant son code :

| essai | ce qu'il garde | combien |
|---|---|---|
| `coupe-paree-215` | la règle : la porteuse, ce que paie Azur, le passage fermé | 16 |
| `parer-ecran-215` | les phrases, le geste, la feuille, le refus | 10 |
| `parer-signes-215` | les ciseaux de la carte dessinée se touchent, loupe ouverte ou non | 9 |
| `ligne-presse-215` | rien ne passe devant la ligne d'une coupe | 4 |
| `fin-coupe-215` | une fin, une seule, sur cinq parties ; le nom de celle qui a coupé | 2 |

`boucle-211` en a un de plus : la boucle que coupe Azur se dit à chaque coup.
Changés, leur forme d'avant et la décision citées sur place. La plupart jouent une vraie partie à une graine donnée, et la partie n'est plus la même ; chacun a une autre partie de la même sorte :
- `captures-s2c2`, `restes-194`, `comptes-194`, `sondes-s2c3` : la partie où ton cœur est à la merci d'Azur, refaite ;
- `verite-194` (quatre parties), `sondes-163b`, `ecran-s1`, `plans-contact-s1`, `reunion-t2b1b`, `gain-194`, `sondes-s1` ;
- `signes-204` : l'essai des flèches lit deux parties, 15 et 2 ; la graine 15 seule n'est plus la même partie ;
- `sondes-t2b4` : la partie qui finit avant l'instant demandé est la graine 23, la 15 dure plus longtemps ;
- `barre-s2c1`, `premiere-206`, `propositions-s2c3` : une bulle laisse la place à la ligne d'une coupe ; `trame` : a3 de l'événement `coupe` ;
- `etiquettes-163` : un genre d'étiquette de plus ; `ressenti-s1` : « le cœur d'une autre » portait la cible « toi » dans une trame que la règle n'écrit pas.
Aucun sauté ni affaibli.
Mutations : 101 sur 101 prises, plus les six motifs d'avant que le lot a déplacés (`mutations-164`, `-r3`, `-t2b3b`), rejoués et pris (`releves/t2b9-mutations.jsonl`). Sur la réunion de la sortie 23, celles de T2b-9, T2b-4 (386), T2b-11 (58) et T2b-1d (140) rejouées ensemble : 685 sur 685 (`releves/t2b23-mutations.jsonl`).
Suite complète sur `claude/t2b-sortie-23` (b73477b8) : 4 693 essais verts sur 4 699. Les six rouges sont ceux de v2, avant ce lot : tronc contourné, vraie boucle, exploration clairsemée, deux famines du tiers lointain, trésor à deux nutriments.
Sondes neuves : `parades-215` (les minutes rejouées), `coupes-215` (les causes), `verite-215` (ce que l'écran dit, relu dans le monde).

**Un défaut ancien, corrigé.** Une partie reprise ne montrait plus la Menace si ton cœur avait quitté la case où Azur l'avait visé. La trame dit pourtant que c'est le tien : l'écran la croit maintenant.

## 7. Vu sur la vraie page

![L'annonce, 823 × 707](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t2b9/annonce-823.jpg) ![Parée](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t2b9/paree-823.jpg) ![Elle te prend des cellules, 390 × 844](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t2b9/prise-390.jpg)

Sur `claude/t2b-sortie-23`, partie jouée au doigt, aux trois tailles (1400 × 966, 823 × 707, 390 × 844). Console vide partout, rien ne se couvre.

| le moment | ce que le joueur voit |
|---|---|
| **parée** (trancher, graine 2) | tic 1202 : les ciseaux, « Coupe d'Azur dans 6 s » ; en bas, « Touche les ciseaux : ta Lame la pare. » ; la souris dessus dit la même chose. Le doigt à 1222 : la coupe tombe à l'instant, « Coupe d'Azur parée : elle n'a rien tranché. », six secondes |
| **sans Appel libre** (même partie) | « Aucun Appel libre pour parer. » dès l'annonce, et la même phrase au toucher. À 1263 la coupe tombe : « Rompu ici : coupe d'une rivale. », et le refus s'en va |
| **elle te prend des cellules** (trancher, graine 1) | tic 1473 : « Azur a coupé : tu perds 5 cellules. » ; trois secondes après, une nouvelle annonce prend la ligne |
| **une Poussée au même endroit** (sortie 22) | le trait de la Poussée va du bout de ton bras à l'épingle, le long d'Azur ; la coupe annoncée trois secondes après, le mot du combat et l'épingle tiennent ensemble |
| **les gestes de T2b-11** (823 × 707) | l'épingle en pointillés ouvre sa feuille et se lève ; la Lentille s'éteint au premier appui |

**Quatre défauts, vus seulement là, et corrigés.**
1. **Une bulle passait devant.** « Cœur repu », puis « Flèche bleue », tenaient la ligne du bas. « Touche les ciseaux » n'a paru que deux secondes avant la coupe, et la phrase d'après 25 à 36 secondes trop tard. La ligne d'une coupe annoncée prend maintenant la place tout de suite ; la bulle attend, et son temps ne court pas.
2. **« Rompu ici : coupe d'une rivale » se taisait trente secondes** après s'être dit. Azur recoupe souvent avant (5 fois sur 14, quatre parties relues) : cette coupe-là n'avait pas de fin.
3. **Loupe ouverte, le toucher des ciseaux ne faisait que fermer la loupe.** Il pare.
4. **Le refus restait neuf secondes.** La coupe était tombée, un Appel était revenu, et l'écran disait encore « Aucun Appel libre pour parer. » Il s'en va maintenant avec la coupe, ou dès qu'il n'est plus vrai.

## 8. Les réunions

**Avec T2b-4** (`claude/t2b-4`, b9ee2e57 : la carte dessinée, et le mot du combat de la décision 225).
- Les deux sortent ensemble (219 c) : « Touche les ciseaux » n'est vrai que si l'écran montre des ciseaux, et leur dessin est à T2b-4.
- Ce lot n'y ajoute que le geste, la ligne du bas, la carte de lecture et la phrase de la première fois. Son étiquette à côté des ciseaux n'est pas reprise : la carte n'écrit que l'alerte.
- L'alerte et le mot du combat tiennent ensemble : pendant une coupe annoncée, « Coupe d'Azur dans 4 s » s'est écrite à toutes les images lues (huit parties, 1400 et 390).
- La Lame raccourcie à la portée (224) vient avec T2b-10, après cette sortie.

**Avec la sortie 22** (3212c2e6 : la Poussée qui contourne Azur, les gestes de T2b-11), sur `claude/t2b-sortie-23`.
- Les ciseaux passent avant une épingle encore en pointillés, comme avant une épingle posée.
- « Route finie : 3 cellules trop courte » ne s'écrit plus au bout du bras : depuis la décision 206, la carte n'écrit que l'alerte. La ligne du bas le dit en entier.
- Mesurée contre 3212c2e6, au code 035ec21e (depuis, l'écran seul a changé), par paires :

| | 3212c2e6 | réunie | |
|---|---|---|---|
| `vivres`, 2201 à 2400 | 159 | 168 | + 13 − 4, p = 0,049 |
| `trancher` | 116 | 113 | + 14 − 17, p = 0,72 |
| `assaut` | 158 | 158 | + 16 − 16 |
| `attendre3` ; `attendre` | 18 ; 1 | 20 ; 0 | |
| écran, 1 à 80 (1 à 20) | 71 (19) | 73 (19) | + 4 − 2 |
| J2-38 | 10 sur 10 | 10 sur 10 | |
| tic en mêlée, A B B A, graines 1, 2 et 3 | | 1,00 ; 1,00 ; 0,995 | borne 1,10 |

- `ordres` a les mêmes parties que `vivres`, une à une. Ce n'est pas une preuve de plus : depuis la décision 209, l'écran ne propose plus rien à Premier contact, et suivre l'écran y revient à jouer `vivres`.
- Relevés : `releves/t2b23-bornes.jsonl`, `releves/t2b23-verite.jsonl`.

## 9. À savoir

- La mesure « jamais coupé » ôte la coupe à l'échéance : Azur réannonce alors à chaque décision, et ne fait rien d'autre. Le plafond est donc un peu haut.
- Azur peut annoncer une coupe depuis un bras déjà tranché, si la connexion n'a pas encore été relue (une fois par seconde). L'annonce tombe alors seule, et l'écran dit « Azur a perdu ce bout de bras », pas « parée » : ta Lame était passée avant. Vu une fois sur 73 annonces tombées sans parade.
- `gain.js` cherche encore la rivale qui t'a coupé sans la trouver : il lit la mauvaise case, et prend la seule présente. Vrai tant qu'il n'y a qu'Azur. L'événement dit maintenant qui a coupé (`coupeurDe`) : à reprendre avant la première partie à deux rivales.
- « Trésor plein : dépense-le » se lit une fois par pouls, la jauge à chaque tic : après une Poussée, l'écran dit quelques secondes « Trésor plein » à côté de « Trésor baisse à 9 / 15 S ». C'était ainsi avant ce lot, et c'est faux pendant ce temps.
- D'autres phrases de la ligne du bas font la queue longtemps, jusqu'à trente secondes pour « Ton Appel vers la droite… ». Ce lot ne presse que les coupes.
- Azur paie quelle que soit la raison : porteuse tranchée, usée ou mordue.
- La carte de fin, rejugée sur 1 680 parties, les mêmes avant et après (graines 201 à 440 et 1601 à 1960) : 12 cartes accusées, 11 avant, des mêmes sortes. La plupart datent un repas coupé plus de six secondes ; les autres comptent un pas de faim où le juge voit une pression, ou l'inverse. Ce lot n'y touche pas.
- Un joueur qui touche Azur là où une forme à lui passe sous son doigt pose un Appel au lieu d'ouvrir la feuille d'Azur (automate naïf, graine 1, tic 3539). C'était ainsi avant : graines 8, 13 et 23.
