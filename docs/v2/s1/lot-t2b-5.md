# Lot T2b-5 : Azur se lit (décision 203 d, cahier du J3, § 0.85)

Le joueur neuf avait coupé Azur et croyait avoir gagné : dix-huit secondes plus tard, un second cœur battait dans la part coupée, sans un mot (défaut 1).
« Presse son cœur » était une des trois façons de gagner, et rien ne disait comment (défaut 5).

**Verdict. Aucune règle ne change, l'écran dit maintenant ce qu'Azur fait, et il ne dit rien de faux sur 440 parties relues dans le monde.**
Deux choses ne sont pas tenues, et la mesure dit pourquoi :
- **203-2 : l'écran ne conseille aucune parade.** Aucun geste n'empêche un second cœur deux fois sur trois (§ 5). Il montre le compte à rebours et ce qu'il reste de cellules, sans conseil, comme le demande la décision.
- **203-3 : le geste conseillé pour presser son cœur est le meilleur des sept mesurés, pas un geste sûr.** Il met Azur à merci en 90 s une fois sur quatre, contre une sur treize sans rien faire (§ 6).

## 1. Ce qui change

| où | avant | maintenant |
|---|---|---|
| une part d'Azur détachée, à qui la règle promet un cœur | « Reste d'Azur : coupé de son cœur » | un cercle qui se vide, le nombre de secondes dedans. Si c'est ta Lame qui l'a tranchée, « Un second cœur d'Azur naît ici dans 17 s », à la place de l'ancien mot ; et si tu la vois entière, « 18 cellules, il en faut 15 » |
| la même part, à toi | rien avant la naissance | le même cercle, dans ta couleur : « Un second cœur naît ici dans 18 s » |
| la fin du compte | rien | trois fins, une seule marque : recousue (une couture), second cœur (un anneau bleu), perdue (la marque s'efface). Une phrase seulement si ta Lame l'a tranchée, ou si la part est à toi : « Aucun flocon ici : pas de second cœur d'Azur », « Ta part est recousue » |
| un second cœur d'Azur | invisible | un anneau à sa place, et « Second cœur d'Azur : il ne nourrit que cette part ». Sa feuille ajoute : « Le presser ne met pas Azur à ta merci. » Son vrai cœur mort, il compte : la marque reste, la phrase s'en va, la feuille dit comment presser |
| une coupe arrêtée au cœur | « arrêtée au cœur » | le cœur qui l'a arrêtée s'entoure |
| la carte, quand Azur a faim | « … ou presse son cœur. » | « … ou presse son cœur 6 s : un Appel contre lui, 2 ou 3 cellules, une Morsure. » Son cœur s'entoure sur la carte, au téléphone aussi |
| l'étiquette du cœur d'Azur | son Humeur, toujours | à sa place, une chose à la fois : « ta force 12, sa tenue 16 », puis « pressé : 4/6 » et un anneau de six parts, puis, trois secondes, pourquoi le compte retombe : « Retour à 0 : 2 cellules à toi sont tombées » |
| la feuille d'Azur, touchée sur son cœur | la cellule la plus pressée du front, même à l'autre bout | tes cellules contre lui, leur force et sa tenue, le compte, et le geste |
| la feuille d'une part grise, d'un second cœur | « coupé de son cœur » | son compte à rebours ; ce que ce cœur nourrit |
| une annonce d'Azur qui n'a pas lieu | « Coupe d'Azur parée », toujours | « parée » seulement si ta Lame l'a parée ; sinon « Pas de coupe : Azur n'est plus assez près », ou « Azur n'a pas coupé » |
| une Morsure qui a pris | elle disparaît | « Ta Morsure a pris : ton Appel est rendu », une seule phrase pour toutes celles qui finissent ensemble |
| le sucre d'Azur remonte | un nombre qui saute | six secondes, à la même place : « Azur couvre plus de sucre : encore 672 S », « Un flocon retrouvé : encore 316 S » |

La trame gagne le champ 58, 280 octets : `seconds` (les parts promises, les seconds cœurs vus d'une rivale) et `presse` (la cellule contre son cœur que tu es le plus près de faire céder).
Rien n'y est mis de ce que le joueur ne voit pas. L'événement d'une coupe arrêtée porte la cellule du cœur.

## 2. Les critères

Banc distant, tête 7e3e24f5, Premier contact, 40 graines, quatre plans, plus trois qui tranchent Azur à la Lame et quatre qui parent ses coupes : 440 parties. Chaque phrase est relue dans le monde par une sonde qui n'emploie pas le code de l'écran.

| critère | résultat | tenu |
|---|---|---|
| **203-1**, le second cœur, huit secondes avant | joueur : 60 naissances sur 61 annoncées dix-huit secondes avant ; Azur : 46 sur 47. Les deux autres ne peuvent pas l'être (§ 11). 27 667 comptes relus, 0 faux ; tout cœur né et vu a sa marque ; coupe « arrêtée au cœur » : 3 sur 3 montrent le bon | oui, sauf ces deux |
| 203-1, s'il ne naît pas, l'écran dit pourquoi | 133 fins : 124 recousues, 8 sans flocon, 1 trop petite ; chacune a sa marque, 0 fausse. La phrase, seulement pour une part tranchée par toi ou à toi | oui |
| **203-2**, la parade | aucun geste n'empêche deux fois sur trois (§ 5) : l'écran ne conseille rien | mesuré, sans conseil |
| **203-3**, presser son cœur | carte, étiquette et anneau : 160 parties lues à chaque tic, 0 faux, 29 chutes, aucune muette ; feuille : 250 000 cellules touchées, 0 fausse | vrai, mais le geste marche une fois sur quatre |
| **203-4**, « parée » | 320 parties, 302 annonces tombées, 0 mot faux. « Parée » se dit 0 fois dans les quatre plans ordinaires ; 119 fois quand le joueur pare exprès, et chaque fois sa Lame venait d'ôter l'endroit de la portée d'Azur | oui ; dans 17 des 119, la coupe serait tombée aussi sans lui |
| 203-4, la Morsure, le sucre | 92 Morsures, 39 finies faute de cible : toutes dites, 0 fausse ; le sucre qui remonte : 160 parties, 0 fausse, aucune remontée sans un mot | oui |
| **203-5**, pas une phrase de plus | 1400 : médiane 2, 95 % 5, avant comme après, moyenne 2,16 puis 2,11 ; 390 : 1 et 4, moyenne 1,14 puis 1,09 ; aucun des quatre plans au-dessus | oui |
| **203-6**, le même monde | 160 parties sur 160 pareilles, 752 833 tics | oui |
| 203-6, le coût en mêlée | tic médian : 1,006 (de 0,997 à 1,024 selon la graine) ; lire la trame : 1,126, soit 0,02 ms ; les deux : 1,024 | oui |

Relevés : `releves/t2b5-verite.jsonl`, `-naissances`, `-phrases`, `-empreintes`, `-cout`.

## 3. Combien de seconds cœurs, et ce qu'ils changent

| 40 graines par ligne | Azur : naissances | parties | le joueur : naissances | parties |
|---|---|---|---|---|
| vivres | 5 | 4 | 5 | 4 |
| trancher | 9 | 8 | 10 | 7 |
| assaut | 11 | 11 | 26 | 15 |
| attendre3 | 1 | 1 | 6 | 6 |
| La lampe | 0 | 0 | 0 | 0 |
| Le détour | sans rivale | | 43 | 27 |

- **Rares, mais presque toujours visibles à temps.** Le joueur voyait une cellule de la part d'Azur dix-huit secondes avant dans 25 cas sur 26.
- **Ils viennent surtout de l'usure** : 22 des 26 parts d'Azur s'étaient détachées au contact, 4 par la Lame du joueur. Les parts du joueur sont coupées par Azur à Premier contact (43 sur 47), jamais au Détour.
- **Un second cœur d'Azur coûte cher.** Les 24 mêmes parties, sans qu'il puisse naître : 5 défaites deviennent des victoires, 1 victoire devient une défaite, 18 ne changent pas (p = 0,22). C'est un signe, pas une preuve.
- Celui du joueur ne change rien de sûr : 59 paires, 6 défaites deviennent des victoires, 4 victoires des défaites.

Relevé : `releves/t2b5-seconds.jsonl`.

## 4. « Ma coupe a-t-elle tenu ? »

**Oui : aucune n'est recousue.** 160 parties où le joueur tranche Azur à la Lame dès qu'il le peut : 224 coupes, dont 204 détachent cinq cellules ou plus.

| ce que devient la part tranchée | sur 204 |
|---|---|
| recousue par Azur, par la même brèche ou un autre bras | **0** |
| morte jusqu'à la dernière cellule, de 22 à 446 s plus tard | 21 |
| encore détachée quand la partie finit, 108 s plus tard en médiane | 183 |

Ce qui annule une coupe est le second cœur, et lui seul : 20 des 51 parts de trente cellules ou plus en reçoivent un. La part vit alors à part, elle ne rejoint pas le corps et ne le nourrit pas.
Les parts qu'Azur recoud sont celles que le contact a usées : en 23 s (médiane). Relevé : `releves/t2b5-recousues.jsonl`.

## 5. La parade : aucun geste ne marche deux fois sur trois

Chaque part vue est rejouée depuis l'instantané, avec chaque geste, 2 s puis 8 s après la coupure. « Empêche » : le second cœur ne naît pas.

| le geste | parts usées, 2 s | 8 s | parts tranchées, 2 s | 8 s | prix |
|---|---|---|---|---|---|
| rien | 0 sur 28 | | 0 sur 11 | | |
| un trait de Lame | 15 sur 24 | 14 sur 23 | 2 sur 9 | 2 sur 8 | 0 à − 3 S |
| une Morsure | 1 sur 25 | 1 sur 22 | 1 sur 10 | 1 sur 9 | + 1 S |
| un Appel sur son flocon | 9 sur 25 | 3 sur 27 | 0 sur 9 | 0 sur 10 | + 5 à + 19 S |
| un Appel sur la part | 10 sur 25 | 8 sur 27 | 0 sur 10 | 0 sur 10 | + 5 à + 13 S |
| un Appel dans la brèche | 5 sur 25 | 1 sur 25 | 0 sur 9 | 0 sur 9 | + 5 à + 10 S |

(Prix : S du joueur à la fin des dix-huit secondes, médiane, contre la même partie sans geste ; il ne perd rien, l'ordre l'occupe.)

- Un trait de Lame marche à coup sûr quand il ne laisse aucun bloc de quinze cellules sur le flocon. L'écran donne donc le fait qui permet d'en juger, quand il est vrai et que le joueur voit la part entière : « 18 cellules, il en faut 15 ».
- **Empêcher Azur de recoudre** une part usée (73 parts), demandé en cours de lot : Morsure 47 sur 68 à 2 s et 44 sur 69 à 8 s, Lame 41 sur 64 et 47 sur 62, Appel dans la brèche 38 sur 66 et 32 sur 67. La Morsure passe les deux tiers à 2 s et plus à 8 s : trop juste pour un conseil. L'écran n'en donne pas.

Relevés : `releves/t2b5-parade.jsonl`, `releves/t2b5-recoudre.jsonl`.

## 6. Presser son cœur

Sans aide, quatre plans, 160 parties : son cœur est pressé dans 18, six pas de suite dans 7, et le compte retombe 14 fois.
Sept gestes, et rien, rejoués 90 s depuis les mêmes 429 minutes :

| le geste | Azur à merci en 90 s |
|---|---|
| rien | 32, soit 7 % |
| une Morsure seule | 48 |
| un Appel contre son cœur | 66 |
| l'Appel, puis la Morsure au contact d'une cellule, de trois | 77, 68 |
| deux Appels | 81 |
| **un Appel et une Morsure, ensemble** | **114, soit 27 %** |
| le bouton [Morsure] de la feuille de son cœur, avec l'Appel | 116 |

Contre la même cellule d'Azur, une cellule à toi presse 28 fois sur 67, deux 41 sur 48, trois ou plus 42 sur 45. D'où « 2 ou 3 cellules ».

Deux choses de la règle que l'écran ne peut pas adoucir :
- **Presser très fort fait retomber le compte.** La cellule d'Azur que tu presses meurt, et c'est elle qui comptait. L'écran le dit : « la cellule pressée est tombée ».
- **On peut toucher son cœur sans que cela compte.** Une cellule à toi au coin de son cœur ferme la diagonale par où la règle le voit pressé. La feuille dit alors « Rien ne presse son cœur. », ce qui est vrai et surprend (assaut, graine 11, tic 4 441 : force 25 contre une tenue de 8, trois cellules à toi, compte à 0).

Relevés : `releves/t2b5-presser.jsonl`, `releves/t2b5-geste.jsonl`.

## 7. Ce que la mesure a contredit, et les fautes trouvées en route

- **« Coupe d'Azur parée » était faux 145 fois sur 153** (280 parties) : Azur s'était éloignée seule. Le joueur n'en pare presque jamais sans le vouloir ; avec un joueur qui pare exprès, le mot se dit 119 fois, chaque fois parce que sa Lame a ôté l'endroit de la portée d'Azur. Rejouées sans son trait, 17 de ces coupes tombent aussi : Azur se serait éloignée seule. L'écran ne peut pas le savoir. À l'inverse, 27 vraies parades se disent seulement « Azur n'est plus assez près » ou « Azur n'a pas coupé »
- **La fin la plus fréquente n'était pas dans la décision** : Azur recoud 140 de ses parts pour 26 qui font un second cœur. Cette fin a sa marque, sans phrase.
- **« Presse son cœur » ne se résume pas à une phrase juste** : le geste conseillé marche une fois sur quatre.
- Fautes de l'écran neuf, vues par les sondes ou à l'œil, et corrigées, chacune par un essai rouge :
  - un second cœur né hors de vue se fermait « recousu » ;
  - le bras « s'use contre un reste d'Azur » alors que la part avait repris vie (264 trames sur 676 dans une partie, 0 maintenant) ;
  - « plus assez près » d'une coupe d'Azur que le cœur du joueur avait arrêtée (4 fois sur 302) ;
  - « Second cœur d'Azur » de son dernier cœur, celui qui compte pour la merci ;
  - son vrai cœur mort, deux cœurs nés de ses parts : presser l'un ou l'autre la met à merci, et l'écran n'en montrait qu'un (une naissance sur 47). Chacun a maintenant sa marque, et sa feuille dit le geste ;
  - « Aucun flocon ici » d'une part grise collée à une autre qui en avait un (7 cellules sur 36 109) ;
  - le compte de son cœur sans flocon retombait sans un mot quand il avait mangé entre deux pas ;
  - trois Morsures finies ensemble disaient trois fois la même phrase au même endroit ;
  - l'étiquette « Azur · Humeur » couvrait la marque d'une part ou d'un second cœur.
- Une faute de vitesse : la première part promise d'une partie faisait perdre au moteur une fonction optimisée (J2-43 b). Elle est chauffée au départ, comme les autres.

## 8. Vu sur la vraie page

Cinq parties d'automate rejouées sur la page à 1400 × 966, 823 × 707 et 390 × 844, console vide. Captures : `captures/t2b5/`.
- Le cercle qui se vide se comprend sans lire. Le compte et l'anneau de six parts se lisent aux trois tailles.
- Au téléphone, la cause d'une chute prend la place de la condition, en rouge : on la voit sans la chercher.
- En mêlée, quatre ou cinq mots se disputent encore trois cellules. Un « reste d'Azur » que l'Appel nomme déjà ne se dit plus une seconde fois : son anneau reste.
- Au téléphone, la bulle « Première fois : Délié » peut cacher le mot du second cœur pendant les dix-huit secondes. Le cercle reste, et la feuille redit la phrase quand on touche la part.
- Au téléphone encore, le bouton posé sur la carte ([Avancée]) a caché une fois la marque d'un cœur d'Azur.
- Ce qui gêne encore et existait avant : toucher son cœur en mêlée ouvre d'abord la loupe ; la bulle « Première fois : Tu mords tant que tu la touches » reste après la fin de la Morsure.

## 9. Les phrases neuves

- « Un second cœur d'Azur naît ici dans 17 s : 36 cellules, il en faut 15 », « Un second cœur naît ici dans 18 s », à l'étroit « Second cœur d'Azur : 17 s »
- « Second cœur d'Azur : il ne nourrit que cette part » ; sur la feuille, « Le presser ne met pas Azur à ta merci. »
- « Ta part est recousue », « Aucun flocon ici : pas de second cœur d'Azur », « Moins de 15 cellules ici : pas de second cœur d'Azur »
- « Cœur d'Azur : ta force 12, sa tenue 16 », « Cœur d'Azur pressé : 4/6 », « Cœur d'Azur sans flocon : 4/6 », « Cœur d'Azur à ta merci »
- « Retour à 0 : » son cœur a bougé, son cœur mange de nouveau, son cœur a encore mangé, la cellule pressée est tombée, Azur a coupé ton bras, 2 cellules à toi sont tombées, ta force 12, sa tenue 16
- « À son cœur : 2 cellules à toi, ta force 12 contre sa tenue 16 : 3 s sur 6. », « Rien ne presse son cœur. », « Son cœur n'a plus de flocon : 3 s sur 6. », « Presse-le 6 s de suite : un Appel contre lui et une Morsure, ensemble. D'ordinaire, il faut 2 ou 3 cellules à toi contre la même des siennes. »
- « Pas de coupe : Azur n'est plus assez près », « Azur n'a pas coupé », « Azur n'a pas mordu », « Azur n'a pas poussé »
- « Ta Morsure a pris : ton Appel est rendu », « Tes 3 Morsures ont pris : 3 Appels rendus », « Plus de cible ici : ton Appel est rendu »
- « Un flocon retrouvé : encore 316 S », « Azur couvre plus de sucre : encore 672 S »

Aucune ne s'ajoute : chacune prend la place d'une autre. Le nombre de phrases sur la carte baisse un peu (§ 2, 203-5).

## 10. Les essais

Neufs : `seconds-203` (9), `seconds-ecran-203` (11), `pression-203` (6), `presser-comment-203` (6), `dit-vrai-203` (8). Chacun a été vu rouge avant son code.
Changés, leur forme d'avant citée sur place : `usures-172` (le mot d'un Appel compte aussi), `coeur-azur-s1`, `autodigestion-acte2`, et ceux qui mesurent la trame (79·N + 18 980 octets). `arret-183` et `chauffe-corps` complétés. Aucun sauté ni affaibli.
Mutations : 109 sur 109 prises, plus 9 d'autres lots dont le motif a changé, `releves/t2b5-mutations.jsonl`. Ces 9 sont dans `mutations-163b`, `-e1`, `-s2e` et `-t2b3b`.
Sondes neuves : `second-203`, `recousues-203`, `parade-203`, `presser-203`, `geste-presser-203`, `verite-203`, `verite-presser-203`, `verite-feuille-203`, `parees-203`, `mordues-203`, `verite-sucre-203`, `reste-203`, `phrases-203`.

## 11. Ce qui reste

- **Le joueur n'a aucune parade sûre contre un second cœur, et aucun geste sûr pour presser.** C'est la règle, pas l'écran. À trancher par le directeur : si l'on veut que « coupe et empêche » soit un vrai choix, c'est une règle à changer.
- **Une naissance ne peut pas s'annoncer** quand une part sans flocon en touche un après dix-huit secondes : le cœur naît à l'instant (une fois sur 61 pour le joueur, assaut, graine 35 ; une fois sur 47 pour Azur, vivres, graine 15).
- **La trame ne dit pas pourquoi une annonce tombe**, ni l'autre bout de la coupe : près d'un cœur du joueur, l'écran dit seulement « Azur n'a pas coupé ».
- « Un flocon retrouvé » revient parfois toutes les cinq secondes, quand une seule cellule d'Azur va et vient au bord d'un flocon (assaut, graine 11, pendant 3 min 30). C'est vrai à chaque fois, et c'était déjà ainsi.
- **« J2-43 b : le tic seul tient son budget d'allocation » a échoué une fois à la CI** (duelMiroir, 790 080 octets pour 48 436, sur 7e3e24f5). C'est la cause rare que `lot-alloc-duel.md` avait laissée : 720 passes au banc sur chaque tête, 2 rouges sur aacbc1ce (649 304 et 936 072 octets), 0 sur celle-ci. Les fonctions neuves de la trame n'allouent rien, même jamais optimisées.
- `presse` et `seconds` ont pris le champ 58. La réunion avec T2b-1c, qui prend le champ 59, change la taille de la trame dans les essais des deux lots.
