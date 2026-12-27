# Lot T3-4 : Carmin, mesure et proposition (décision 248 du cahier du J3)

Tête : `claude/t3-4`, avec v2 (80c41a2f, T2b-18). Aucun code de jeu, aucun fichier de lieu changé : le lot n'ajoute que des sondes, leurs essais, leurs relevés et ce rapport.

**En bref.** Le joueur a raison : « on pose 2 objectifs et on attend », et on ne peut pas gagner. Son P pourrit d'un dixième par pouls : avec deux colonies, le stock s'arrête à 80 P, et le lieu en demande 100. Sur 120 parties simulées, aucune gagnée.

| | A, « La moisson » | B, « Trois livraisons » |
|---|---|---|
| la victoire | 90 P à 9:00, tes deux colonies à 60 P | 40 P à 4:30, 60 à 6:45, 90 à 9:00 |
| règle neuve | aucune | une |
| qui fait tout (barre : 28 sur 40) | **31**, 30 comptées par le jeu | 33 |
| attendre | 0 ; l'écran le dit à 2:00 | 0 ; perdu à 4:30 |
| sans le sud, sans [Tenir], sans [Piller] | 16, 15, 0 | 16, 18, 0 |
| sans la Lame, sans [Relier] | 29, 26 | 28, 33 |

**Je propose A.** Elle passe la barre avec des nombres de lieu et sans règle neuve. **Ce qui ne tient pas encore, en A comme en B : Carmin vient trop peu.** Elle annonce une coupe dans une partie sur quatre ; la rapprocher fait tomber la barre.

Les règles des autres lieux ne font gagner personne à 100 P (§ 3). Ce qui débloque le lieu : passer par le sud, et piller au bon moment (§ 2 et § 4).

## 1. Pourquoi 100 P ne viennent pas (248 c)

« Ton P pourrit d'un dixième à chaque pouls : ton stock s'arrête à dix fois ta récolte, 40 P avec une colonie, 80 avec deux ; attendre n'ajoute rien. »

120 parties du jeu d'aujourd'hui (Scripté, Expert, politique à l'écran, graines 3801 à 3840) : aucune gagnée. Le livre du P ferme à chaque pouls, écart 0.

- Du P récolté, 84 % pourrit, 6 % paie l'entretien de la Citerne, 2 % est mangé par Carmin ; 8 % est encore là à la fin.
- Deux colonies ensemble pendant deux minutes : 78 P au plus haut, en médiane, jamais plus de 80,4. Sinon 37.
- [Récolter] prend 4 P par pouls et par colonie. Deux colonies font donc 80 P : **un joueur parfait à ce réglage perd.** La Citerne n'y change que 6 P.
- Une seule voie passe 80 : [Piller], qui n'a pas de plafond, et qui vide la colonie.
- Celui qui ne fait rien meurt 40 fois sur 40.

## 2. Les sondes (248 b, graines 1 à 10, Scripté)

`sceller0`, `sc0m7020` et `m7020sc` n'étaient pas dans le dépôt : c'étaient des rustines du prototype B. Je les ai refaites en mémoire.

| sonde | gagnées sur 10 |
|---|---|
| le jeu d'aujourd'hui ; `sceller0` ; [Piller] ou [Cueillir] toute la partie ; raid dès qu'elle peut | 0 |
| `m7020`, `m7020sc` | 1 |
| `sc0m7020` ; avec le raid en plus | 5 ; 4 |
| [Piller] aux 3 ou 4 derniers pouls, puis [Cueillir] quand la colonie descend à 68 P | **4** |
| le même, aux 2, 5 ou 8 derniers pouls | 1, 1, 3 |
| le même, aux 6, 10, 15, 20 ou 30 derniers | 0 |
| [Piller] aux 10 derniers sans revenir | 0 : jusqu'à 154 P, mais les colonies tombent sous 60 |

La date de [Piller] fait gagner sans aucune règle neuve. Sceller sans prix ne fait pas mieux seul.

## 3. Les règles des autres lieux, une par une (248 a, graines 3801 à 3840)

Aucune ne fait gagner une partie à 100 P. Stock final médian ; entre parenthèses, les parties meilleures et pires que la même graine sans la règle (à plus de 1 P), et la chance que ce soit le hasard.

| règle | à l'écran | Scripté | Expert |
|---|---|---|---|
| aucune | 36 | 37 | 37 |
| service relatif | 30 (12, 24 ; 0,07) | 24 (18, 22) | 36 (9, 11) |
| usure, avec lui | 34 (19, 19) | 25 (15, 25) | 33 (8, 13) |
| usure des Morsures ; [D'abord] | comme le service relatif seul | pareil | pareil |
| Appel droit, avec lui | 37 (19, 18) | 26 (17, 22) | 37 (10, 10) |
| [Cœur] | 37 (16, 17) | 37 (13, 14) | 37 |
| cœur qui attend un ordre | 37 (18, 19) | 37 (18, 16) | 37 (10, 5) |
| cœur qui court | 37 (18, 19) | 36 (20, 16) | 37 (10, 5) |
| **Curiosité 0** | **66 (26, 12 ; 0,03)** | 39 (16, 19) | **0 (3, 23 ; 0,0001)** |
| [Tenir], [Route], [Relier], Trésor gardé | aucun de ces joueurs ne s'en sert ici : rien ne bouge | | |
| toutes | 32 (17, 22) | 29 (17, 22) | 0 (4, 26 ; 0,0001) |
| toutes sauf l'Appel droit | 42 (20, 19) | 49 (26, 14 ; 0,08) | 9 (9, 21 ; 0,04) |
| « calme » : Curiosité 0 et le cœur qui attend | 61 (29, 9 ; 0,002) | 31 (15, 24) | 1 (4, 24 ; 0,0002) |

- **« Rien ne part sans ordre » aide le joueur à l'écran, et endort Carmin.** La Curiosité de départ est un seul nombre pour tous les corps : à 0, elle ne pose presque plus d'Appel, 21 cellules toute la partie sur la plupart des graines. L'Expert, lui, ne sait pas jouer sans elle.
- Le service relatif ne rend rien à Carmin, comme au dédale. Je ne le propose pas.
- Celui qui ne fait rien ne gagne jamais. Sous « toutes » et « calme », il ne meurt plus : il finit à 0 P.

## 4. Ce qui prive le joueur de sa seconde colonie

Carmin, et l'ordre des flocons. Avec T3-2, graines 3801 à 3840, à l'écran et Scripté, 80 parties par ligne :

| | deux colonies |
|---|---|
| le jeu d'aujourd'hui | 42 |
| sans Carmin | 72 (30 de plus, aucune de moins) |
| les trois flocons de son côté une fois et demie plus rapides | 46 |
| son flocon de départ à 715 S au lieu de 299 | 47 |
| « calme » | 64 |
| service relatif | 26 |

- Son départ est vide au pouls 23, soit 2:18. Celui qui va au nord puis au centre se bat contre elle et s'arrête à 125 cellules ; il lui en faut 170 pour atteindre la seconde colonie par là.
- **Par le sud, 115 cellules suffisent** : ce flocon est à 14 cellules de la seconde colonie. Aucun de nos joueurs ne passait par là.
- 360 ouvertures essayées, huit graines chacune : les colonies d'abord meurent 85 à 92 fois sur 100. Aucune ouverture seule ne gagne plus d'une partie sur quatre.

## 5. La phrase qui peut être vraie

- « Piller maintenant : 104 P à l'examen, colonies à 62 et 65. » Dite dans les dernières minutes à celui qui presse alors, elle se trompe de 2 P en médiane, de 8 ou 9 au plus neuf fois sur dix. Il manque une colonne à la trame : ce que le corps demande à la colonie sans plafond (le champ 62 est libre).
- « À ce rythme : 23 P à l'examen. » Deux Appels et on attend : elle dit 23 P à 2:00, 30 à 3:00, et n'est jamais dépassée de plus de 5 P. Elle dit donc à temps que l'attente perd.
- Suivre la première phrase, sans rien changer d'autre : 8 parties sur 40 à l'écran, 4 pour le Scripté.

## 6. Proposition A : « La moisson », aucune règle neuve

**La victoire, en une ligne** : « À 9:00, il te faut 90 P et tes deux colonies à 60 P. À ce rythme : 39 P. »

C'est la variante d'objectif déjà écrite dans `carmin.json` (90 P à 9:00). Une colonie donne 39 P, deux donnent 77 : l'écran dit dès 2:00 que l'attente perd, et à 4:00 que deux colonies ne suffisent pas.

### Ce que le joueur décide

À l'écran, 40 parties (3801 à 3840). Qui fait tout en gagne 31 ; qui saute un choix, ce que dit la dernière colonne.

| quand | le choix | ce que l'écran dit | ce qu'il coûte | sans lui |
|---|---|---|---|---|
| 1:54, le nord est pris | **le sud, ou le centre** : le centre est plus riche, le sud touche la seconde colonie | « Par le sud, ta seconde colonie. Une colonie : 39 P. Deux : 77 P. » | le centre attend 5:12, ou va à Carmin | 16 |
| 6:00 | **[Tenir] sur les deux colonies** : le corps y grossit, [Piller] y prendra plus | « [Tenir] ici : ta bouche grandit. [Piller] prendra 19 P par pouls au lieu de 7. » | deux Appels sur quatre jusqu'à la fin ; dès le début, il affame le corps | 15 |
| 6:00 à 9:00 | **les deux derniers Appels** : du sucre, la Lame, ou recoudre | « Carmin coupe ici dans 6 s. » ; « Ton corps est en deux : seul le côté de ton cœur compte, 41 P sur 73. » | un Appel gardé libre ne nourrit rien | 29 sans la Lame, 26 sans [Relier] |
| 8:45 | **[Piller], quand et jusqu'où** : trop tôt le P pourrit, trop loin une colonie tombe sous 60 | « Piller maintenant : 94 P à 9:00, colonies à 71 et 72 », puis « C'est assez : [Cueillir]. » | une colonie qui ne se refait pas avant l'examen | 0 |

Le but, pour celui qui fait tout : 80 P, 35 parties sur 40 ; **90 P, 31** ; 100 P, 10, et 11 s'il vise 100. Attendre : 0 aux trois. Sur la tête réunie, le jeu lui-même en compte 30 à 90 P, 14 sur les vingt premières graines et 16 sur les vingt autres. Le Scripté, qui ne joue pas par gestes, en gagne 15 : je n'en ai pas cherché la cause.

- **Minute 2.** Il a sa première colonie depuis 1:12 et le nord depuis 1:54. Il choisit le sud.
- **Minute 5.** Il a ses deux colonies depuis 3:42, 67 P, et lit « À ce rythme : 77 P ». Il prend le centre s'il est libre, et choisit où iront ses quatre Appels.
- **Minute 8:45.** Il lit la phrase et presse [Piller]. (L'examen est à 9:00 : il n'y a pas de minute 10. À 12:00, la même place à 55 S ne gagnait que 11 fois sur 40 : son corps se vide et se coupe.)
- **S'il ne fait rien** : 0 P, 40 fois sur 40. **Deux Appels et il attend** : 28 P à 2:00, puis le corps a faim ; l'écran passe de 39 à 18 P à 6:00 et 9 P à 8:00. Perdu 40 fois sur 40.

### Ce qui change dans le lieu

- **Des nombres** : ses trois flocons à 85 S par cellule (23, 55 et 55 aujourd'hui) ; l'examen à 90 P et 9:00 ; quatre Appels pour lui, trois pour Carmin (trois et quatre).
- **Ce que les autres lieux ont déjà** : rien ne part sans ordre, [Cœur], [Tenir], [Relier].
- **Une ligne** : la Curiosité de départ se lit dans la rivale, 0 pour lui, 1 pour elle. Sans elle Carmin dort : 21 cellules à 2:30 sur la graine 3802, plus de 80 avec.
- **Sa coupe se pare** (décision 215 d, comme à Premier contact, sans le reste de la conduite d'Azur). Sans cette ouverture, 27 parties sur 40.

### Ce que fait Carmin

Azur coupe là où elle te touche. **Carmin choisit ton pont le plus utile et l'annonce de loin** : c'est son raid, déjà dans le jeu, un par ronde au plus, à partir de 6:00.

- Aujourd'hui il s'annonce 24 s avant, puis coupe deux fois sans ciseaux. Ici, la coupe montre ses ciseaux six secondes avant, et il n'y en a qu'une. Graine 3810 : la Lame la fait tomber, il a 71 P à 7:00 ; sans la Lame, 36.
- **Ce qui ne tient pas encore : elle vient trop peu.** Elle annonce une coupe dans 9 parties sur 40, un raid dans 2. La parer rapporte 6 parties et en coûte 4 : on ne peut pas dire que ce choix compte.
- La rapprocher la fait venir une partie sur deux, et la barre tombe : un de ses flocons de côté déplacé, 23 parties gagnées sur 40 ; les deux, 19. Là non plus, la parade ne se mesure pas (23 contre 22). Le lot suivant a ce réglage à trouver ; mes joueurs simulés ne le trouvent pas.

### Stock ou récolte ?

« Récolte 500 P avant 9:00 » : 37 parties sur 40, attendre 0, sans la course 14. Mais 38 sans la Lame, 33 sans [Tenir], 32 sans [Piller] : **tout se joue avant 4:00, et on attend ensuite.** C'est la plainte du joueur. La récolte se comprend mieux ; je la montre dans la phrase (« 8 P par pouls »), et je garde le stock comme but.

## 7. Proposition B : « Trois livraisons », une règle neuve

**La victoire, en une ligne** : « Livre 40 P à 4:30, 60 à 6:45, 90 à 9:00. À ce rythme : 36 P à 4:30. »

**La règle** : à chaque date, le lieu prend ce P à ton stock ; s'il n'y est pas, la partie est perdue là. Tes colonies ne sont plus jugées. Le lieu, Carmin et les Appels sont ceux de A.

| quand | le choix | ce que l'écran dit | ce qu'il coûte | sans lui |
|---|---|---|---|---|
| 1:54 | **le sud, ou le centre** | « 40 P à 4:30. Une colonie : 36 P. Deux : 60 P. » | comme en A | 16 |
| 6:00 | **[Tenir] sur les deux colonies** | comme en A | comme en A | 18 |
| 6:00 à 9:00 | **les deux derniers Appels** | « Carmin coupe ici dans 6 s. » | comme en A | 28 sans la Lame ; 33 sans [Relier], qui ne compte donc pas |
| 8:24 | **[Piller], quand** : plus tôt, le P pourrit avant la date | « Piller maintenant : 132 P à 9:00. », puis « C'est assez : [Cueillir]. » | les colonies se vident, et ne servent plus | 0 |

Qui fait tout gagne 33 parties sur 40 ; à 30, 50 et 80 P, 35 ; à 40, 60 et 100 P, 32. Le Scripté, 15.

- **Minute 2.** Il choisit le sud : une colonie ne paie pas la première livraison.
- **Minute 5.** Il a livré 40 P à 4:30, il lui en reste 20. L'écran compte pour 6:45.
- **Minute 8:24.** Il presse [Piller], et vide ses colonies.
- **S'il ne fait rien, ou deux Appels et il attend** : perdu à 4:30, 40 fois sur 40, avec 0 et 36 P.

**Ce que B fait mieux** : attendre perd à 4:30, pas à 9:00 ; et le stock bouge, il tombe à chaque livraison et remonte.
**Ce qu'elle fait moins bien** : elle n'ajoute aucun choix. Qui a ses deux colonies paie les deux premières dates sans rien presser, 36 fois sur 40. « Jusqu'où piller » disparaît, puisque les colonies ne sont plus jugées. Et un joueur lent perd à 4:30 ou à 6:45 sans pouvoir se rattraper : c'est mon raisonnement, je ne l'ai pas mesuré.

### Ma recommandation : A

- Les deux passent la barre (14 sur 20, attendre 0). 31 contre 33 sur les mêmes graines : l'écart ne dit rien.
- A n'ajoute aucune règle, garde un choix de plus, et laisse un joueur lent se rattraper jusqu'à 9:00.
- **Son défaut** : de 5:00 à 8:00 le stock ne bouge presque plus, 67 puis 75 P. Si les joueurs neufs du lot suivant disent encore « on attend », c'est là qu'il faut regarder, et les dates de B sont prêtes.

## 8. Ce que l'écran doit montrer, et les onze défauts de T3-0

| pour ce choix | ce qu'il faut | défauts de T3-0 qu'il règle |
|---|---|---|
| le sud ou le centre | « À ce rythme : N P », à l'Objectif, dès la première colonie ; pourquoi un Appel n'avance pas, sur son épingle | 1 (Appels immobiles sans signe), 4 (le P plafonne sans rien dire) |
| [Tenir] | toucher une colonie ouvre sa feuille ; elle dit sa population, ce qu'on y prend, ce que [Piller] y prendrait | 6 (le toucher pose un Appel), 9 (elle change sans un mot) |
| les derniers Appels | les ciseaux et leur compte ; « seul le côté de ton cœur compte » ; [Relier] à la barre | 3 (« un second chemin » sans bouton), 10 (« Remplacer quelle épingle ? »), 2 (le cœur part seul) |
| [Piller] | la phrase « Piller maintenant », puis « C'est assez » | 4 encore |
| la fin | une ligne : « 73 P sur 90 : ton corps était en deux à 9:00. » | 11 (quinze lignes) |

Déjà réglés par T3-1 : 5 (« Second cœur d'Azur »), 7 (l'image de « Trésor gonflé » ; ses deux arrêts de suite restent à revoir), 8 (la phrase de la lampe).

Une seule donnée manque à la trame, pour les deux phrases : ce que le corps demande à la colonie sans plafond (une colonne, champ 62). Il manque aussi un geste : le toucher qui recoud, au banc d'écran.

## 9. Ce que ces nombres ne disent pas

- **Personne n'a joué.** Le joueur simulé à l'écran décide une fois par pouls et connaît la bonne ouverture. Il lit la demande des colonies dans le monde, pas à l'écran. Un joueur neuf fera moins bien ; seul le jugement du lot suivant le dira.
- [Relier] et la Lame de la parade partent comme un ordre, tels que l'écran les donne : le banc d'écran n'a pas de geste pour l'un, et déviait l'autre vers un pont voisin. Mes essais d'avant ce constat (places `lame-…` et `sud-…` du relevé) ont la Lame déviée.
- La phrase « Piller maintenant » se trompe ici de 1 P en médiane, et de 11 P au plus neuf fois sur dix : les grands écarts sont les parties coupées dans les dernières secondes.
- Le jugement se joue sur les graines 4401 à 4440 : je ne les ai pas ouvertes, ni 3841 à 3880.
- La place a été choisie sur les graines 3801 à 3840 : 30 ou 31 sur 40 est donc un peu flatteur.

## 10. Refaire ces mesures

Tout se joue en mémoire, sans toucher au jeu. Une ligne par partie.

```
node tools/sondes/carmin-t34.mjs 3801-3840 --regles base --joueurs scripte,expert,ecran,attend
R="--import ./tools/sondes/rustines-t34.mjs tools/sondes/carmin-t34.mjs"
node $R 3801-3840 --regles course --joueurs ecran --jeux sud-phrase-relais-t78-d30-l70-pare-coud-fuit-juste-s90      # A
node $R 3801-3840 --regles course --joueurs ecran --jeux sud-paie-phrase-relais-t78-d30-pare-coud-fuit-juste-q40.60.90  # B
```

- Un retrait s'obtient en ôtant son mot : `sud`, `t78-d30`, `pare`, `coud`, `fuit`. Sans [Piller], on ôte `phrase`, `l70`, `juste` et `s90`. Deux Appels et on attend : `x71b2`. Une autre place : la variable `PLACES`, en JSON, à la place de `PLACE`.
- Joué au banc distant, branches `essais/t34-1` à `essais/t34-23`. Relevés dans `docs/v2/s1/releves/` : `t34-regles` (§ 3), `t34-sondes` (§ 2), `t34-cause` et `t34-ordres` (§ 4), `t34-gestes` (§ 5), `t34-places` (A et ses autres places, avec leurs nombres), `t34-livrer` (B ; `t34-livraisons`, une première forme abandonnée).
- Essais : `tests/sondes-t34.test.mjs`. L'un d'eux relit dans les relevés les nombres du tableau du haut. Mutations : `tools/sondes/mutations-t34.mjs`, 16 sur 16 prises.
