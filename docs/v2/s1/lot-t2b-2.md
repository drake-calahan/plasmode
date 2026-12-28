# Lot T2b-2 : le nouveau lieu de Premier contact, et l'Objectif qui dit l'état d'Azur (décisions 252 et 253, cahier du J3)

*Le § 4, la règle du jugement, a été écrit et poussé avant d'ouvrir les graines 901 à 1100. Le § 5 dit ce qu'elles ont donné : **une borne est manquée, la Lame**. Le lieu sort quand même, par la décision 255 (a) : il vaut mieux que celui qui est en ligne sur chaque ligne où un plan suffisait. La borne n'est ni baissée ni relue.*

En ligne, tout gagne : le plan complet 100 fois sur 100, attaquer 81 fois, prendre les flocons 81 fois. Aucun choix ne compte. Ici, deux nombres changent, et l'écran dit où en est Azur.

## 1. Ce qui change

| avant | maintenant | décision |
|---|---|---|
| le flocon du centre porte 108 S par cellule (1 404 S) | 24 (312 S) | 253 a |
| le flocon sous le cœur d'Azur, 40 (520 S) | 65 (845 S) | 253 a |
| « Son cœur mange : encore 196 S » | « Son cœur mange sur 2 flocons. », puis « Il ne lui reste qu'un flocon. » | 253 d |
| rien ne disait qu'attendre ne suffit pas | « Elle a de quoi manger jusqu'à 0:00. », à la place de « ou tue toutes ses cellules » | 253 d |
| la barre montrait ce qu'Azur avait mangé : aux trois quarts pleine, elle se lisait « j'ai presque gagné » | elle montre la victoire : vide tant que son cœur mange, puis les secondes tenues sur 6 | 253 d |
| « Azur couvre plus de sucre » | la phrase part ; un flocon de plus se dit « Son cœur a un flocon de plus : 3 en tout » | 253 d |

- « Il ne lui reste » ne se dit que si elle en a eu plus d'un. Au départ : « Un seul flocon nourrit son cœur. »
- Un flocon n'est perdu pour elle qu'après 3 s sans y manger. Au bord d'un flocon disputé, une cellule de son bras meurt et repousse deux fois par seconde ; le compte clignotait, et « Son cœur a un flocon de plus » avec lui, six fois en une minute (graine 2).
- « Jusqu'à 0:00 » : ce qui lui reste, lu toutes les 10 s, au débit médian de la dernière minute, la mène à la fin, deux lectures de suite. Pas avant 2:00. La phrase reste jusqu'à ce qu'elle perde un flocon.
- Le toucher d'un flocon dit toujours son sucre.
- **Au téléphone**, le panneau n'a pas de titre : chaque phrase nomme Azur, en 44 signes et deux lignes au plus (quatre d'entre elles vues sur la vraie page à 390 de large, trois à 369) :
  « Le cœur d'Azur mange sur 2 flocons », « Azur n'a plus qu'un flocon », « Azur a 3 flocons, assez jusqu'à 0:00 », « Azur a un flocon de plus : 3 en tout », « Le cœur d'Azur mange de nouveau », « Cœur d'Azur caché, il mange sur 2 flocons ».
  Écrites après la tête jugée et poussées après la lecture du § 5. La phrase large, celle que lit `ordres`, n'a pas bougé : le jugement n'en dépend pas.

## 2. L'écran dit-il vrai ?

- **Le compte des flocons** : chaque phrase est relue dans le monde, à chaque trame (`tools/sondes/verite-sucre-203.mjs`, refaite ; `releves/t2b2-verite.jsonl`). Graines 501 à 510, quatre plans, 40 parties : 227 854 phrases, aucune fausse.
  « Vraie » veut dire : le nombre dit est entre le moins et le plus de flocons qu'elle a eus pendant les trois dernières secondes.
- **« Elle a de quoi manger jusqu'à 0:00 »** (borne : 95 sur 100 quand le joueur s'arrête net) : vraie 260 fois sur 264, au tri. Les quatre fausses, dites avec leur cause : deux fois elle est morte de faim (graines 576 et 518), une fois un flocon lui a été pris (501), une fois elle est morte sans merci (588).
  Quand le joueur continue, elle est vraie 448 fois sur 485. C'est voulu : il peut encore la faire mentir en lui prenant un flocon, et la phrase part alors.

## 3. Le tri

Graines 501 à 600 pour tous, et 201 à 400 pour les plans marqués d'une étoile. Parties gagnées sur 100. Relevés dans le dossier du projet, `travail/t2b/lieu/tri-v2-343e8efc/`.

| | en ligne | 24 / 65 | borne |
|---|---|---|---|
| `complet` (prendre, couper, presser) | 100 | 90 * | 70 à 95 |
| sans la Lame, il perd de plus | 2 | 18 * | 10 |
| sans aller à son cœur | 0 | 48 | 10 |
| sans la seconde prise | 11 | 31 | 10 |
| `vivres`, `trancher`, `assaut`, seuls | 81, 54, 81 | 31, 15, 27 | 60 |
| `assaut` qui suit l'écran | 97 | 50 * | 60 |
| `trancher` qui suit l'écran | non mesuré ici | 27 | 60 |
| `ordres` qui suit tout, avec l'état | 97 (sans l'état) | 62 * | 50 à 75 |
| attendre, attendre3 | 4, 14 | 2, 6 | 10, 25 |

- Deux autres lieux ont été écartés : 22 / 65, et 24 / 65 avec le centre déplacé à x 53, qui n'apportait rien que le joueur voie.
- Une fois sur 300, `complet` meurt de sa propre faim (graine 594, 9:52, sur le lieu au centre déplacé).
- Le geste dit par l'écran (« va presser son cœur ») portait `ordres` à 83 et `assaut` à 46. L'état seul le laisse à 62 : l'écran rend la situation lisible, il ne joue pas à la place du joueur.

## 4. La règle du jugement

**Une seule lecture, graines 901 à 1100, sur la tête de ce lot, écran compris.** Sur 200 parties par plan. Écrite avant de lire.

Le relevé : dix-huit joueurs, au lieu livré et au lieu d'avant (108 et 40), même code. Celui d'avant sert de témoin, aucune borne n'y porte.
Celui qui lit l'état (`ordres` avec l'état) relit la phrase du panneau par le code de la page, et envoie un Appel au dernier flocon, deux secondes après l'avoir lue.

| | borne sur 200 | d'où |
|---|---|---|
| `complet` | de 140 à 190 | 253 a, b |
| `complet` contre lui-même sans la Lame ; sans aller au cœur ; sans la seconde prise | chaque fois 20 parties de plus au moins, par paires (gagnées par l'un moins gagnées par l'autre) | 253 a |
| `complet` privé d'un geste, quel qu'il soit | 30 au moins : aucun geste n'est obligatoire | 207-1 |
| `vivres`, `trancher`, `assaut`, seuls | 120 au plus chacun | 253 a |
| `vivres`, `trancher`, `assaut` qui suivent l'écran, sans l'état | 120 au plus chacun | 252 a |
| `ordres`, qui suit tout, avec l'état | de 100 à 150 | 252 a, 253 a |
| `complet` contre `ordres` avec l'état | 20 parties de plus au moins, par paires | 253 e |
| attendre | 20 au plus | 253 c |
| attendre3 | 50 au plus | 253 c |
| attendre et attendre3 qui suivent l'écran | 50 au plus chacun | 252 a |

- Une borne tenue l'est au nombre près : 191 fait casser `complet`, 19 fait casser une ablation.
- Publiés sans borne : prendre un flocon à la fois, le raid, le centre d'abord.
- À part, sur d'autres graines : J2-38, dix sur dix aux graines 1 à 10 (§ 6) ; le tic médian, 10 % de plus au plus (mesuré : 5 % et 2 % de moins, graines 1 et 2, plan `assaut`, lieu d'avant et lieu livré en alternance).
- Si une partie échoue par la machine, elle se rejoue seule. Rien d'autre ne se rejoue.
- **Si une borne casse** : rien ne sort. Les graines 1101 à 1300 ne s'ouvrent qu'après une décision neuve. Aucun nombre ne change après la lecture.

**Répétition, sur les graines du tri** (501 à 600, lisibles autant qu'on veut), le 27/12 : la même règle, le même outil, la tête de ce lot. Toutes les bornes tiennent ; `complet` 89, `ordres` avec l'état 65, `assaut` qui suit 47, `complet` contre `ordres` + 31 − 7. Les plans seuls rendent les parties du tri d'avant, au nombre près. L'outil lit donc bien ce lieu et cet écran.

## 5. Le jugement

**Une borne casse : la Lame.** Sans elle, `complet` perd 28 parties de plus et en gagne 11 : 17 d'écart, il en fallait 20. Les dix-huit autres bornes tiennent. D'après le § 4, rien ne sort sans une décision neuve, et aucun nombre n'a changé après la lecture.

**La décision neuve est 255** (§ 0.137 du cahier) : le lieu sort, la borne est écrite « manquée », 1101 à 1300 ne servent pas à la repasser. Le lot T2b-21, « couper compte », cherche comment la Lame paiera ; il sera jugé sur la même borne, 20 parties d'écart sur 200.

Lu une fois, le 27/12, sur la tête `e67c195a` : 7 200 parties, aucune rejouée. Issues partie par partie : `releves/t2b2-jugement.jsonl`.

| sur 200 | lieu d'avant (108 / 40) | lieu livré (24 / 65) | borne |
|---|---|---|---|
| `complet` : prendre, couper, aller au cœur | 200 | 181 | 140 à 190 |
| … sans la Lame | 195 | 164 | 30 au moins |
| … sans aller au cœur | 200 | 109 | 30 au moins |
| … sans la seconde prise | 182 | 127 | 30 au moins |
| `vivres` seul | 171 | 77 | 120 au plus |
| `trancher` seul | 114 | 33 | 120 au plus |
| `assaut` seul | 158 | 38 | 120 au plus |
| `vivres` qui suit l'écran, sans l'état | 196 | 108 | 120 au plus |
| `trancher` qui suit l'écran | 168 | 56 | 120 au plus |
| `assaut` qui suit l'écran | 195 | 88 | 120 au plus |
| `ordres`, qui suit tout, avec l'état | 196 | 134 | 100 à 150 |
| attendre | 2 | 10 | 20 au plus |
| attendre3 | 29 | 23 | 50 au plus |
| attendre qui suit l'écran | 5 | 12 | 50 au plus |
| attendre3 qui suit l'écran | 68 | 29 | 50 au plus |
| prendre un flocon à la fois | 191 | 114 | sans borne |
| le raid | 166 | 88 | sans borne |
| le centre d'abord | 199 | 71 | sans borne |

| paires, `complet` contre | lieu d'avant | lieu livré | borne |
|---|---|---|---|
| sans la Lame | + 5 − 0, soit 5 | + 28 − 11, soit 17 | 20 au moins |
| sans aller au cœur | + 0 − 0, soit 0 | + 76 − 4, soit 72 | 20 au moins |
| sans la seconde prise | + 18 − 0, soit 18 | + 68 − 14, soit 54 | 20 au moins |
| `ordres` avec l'état | + 4 − 0, soit 4 | + 60 − 13, soit 47 | 20 au moins |

- **Ce que la lecture dit de la Lame** : elle aide (28 contre 11), et plus qu'au lieu d'avant (5 contre 0). Avec 200 parties, l'écart vrai peut aller de 5 à 29 : la lecture ne prouve pas qu'il est sous 20, elle ne prouve pas non plus qu'il y est.
- **Le tri l'avait vue plus forte** : + 52 − 12 sur 200 graines (201 à 400), + 17 − 4 sur 100 (501 à 600). Ces graines ont servi à choisir le lieu, elles ne corrigent pas le jugement.
- `complet` gagne 181 fois sur 200, 90 sur 100, comme au tri (270 sur 300). C'est près de sa borne haute.
- Les parties perdues du jugement n'ont pas été regardées une à une : un remède choisi sur elles ne vaudrait que pour elles.

## 6. Ce que le lieu a changé ailleurs

- **Le Scripté de Premier contact.** L'ancien gagnait 8 parties sur 10 : Azur tenait sur son flocon à 65 S. Il lit maintenant ce que dit l'écran : quand il ne lui reste qu'un flocon, ou sans un trait depuis deux minutes, il va à son cœur, mord ce qui barre la route et pousse.
  **J2-38 : 10 sur 10** (`releves/t2b2-j2-38.jsonl`). **Réserve : cette forme a été choisie en regardant les graines du critère, 1 à 10.** Ailleurs, il gagne 10 parties sur 16 (graines 501 à 516). Le Scripté vaut donc 6 parties sur 10 sur ce lieu, pas 10. J2-38 est ici un témoin de non-régression, pas une mesure de difficulté ; le registre des livraisons le dit.
- **L'automate à l'écran** joue la même politique avec des gestes bruités : 7 parties sur 10 avec la première forme, 8 sur 10 quand il mord à 32 cases du cœur au lieu de 20. Le garde-fou de J2-36 est à 8.
- **Les parties d'avant se rejouent sur le lieu d'avant.** Le lieu seul faisait échouer une centaine d'essais, presque tous des parties de joueurs et des relevés rejoués tic par tic. `avant253` (`tools/moteurs/lieux-s1.js`) et `tests/aides/contact-avant-253.mjs` leur rendent 108 et 40 S. Le lieu livré reste gardé par le Scripté, les campagnes, la page, l'arène à l'écran, la relivraison et le cœur à la merci, rejoué sur lui (graine 12).
- **Le centre n'est plus une odeur riche** : à 312 S, il sent comme les autres. Au premier regard, rien ne le désigne plus. L'essai J2-52 le dit. Il ne se nomme donc plus « le flocon riche », mais « le flocon du milieu » (§ 8).
- **Les bornes de 191 (d) tombées** (253 c) : `vivres` 120 au moins, `trancher` et `assaut` 100 au moins, l'écran 19 sur 20 et 68 sur 80. Les essais qui relisent d'anciens relevés les gardent : ils parlent du lieu d'avant.

## 7. Essais et mutations

- `tests/etat-azur-253.test.mjs`, l'état dit et la barre, vus échouer avant le code ; `tests/sondes-t2b2.test.mjs` ; « décision 253 » dans `tests/scriptes.test.mjs`.
- `tools/sondes/mutations-t2b2.mjs` : 36 sur 36 prises (`releves/t2b2-mutations.jsonl`), dont trois neuves sur les phrases du téléphone et deux sur les phrases courtes du § 8. Une survivait d'abord, le débit le plus fort pris au lieu de la médiane : son essai est resserré. Neuf d'avant sont ôtées avec la phrase qu'elles gardaient (163b H1 et H2 ; t2b5 F1, F2, F4 à F7), sept refaites (162 E3 et E4 ; 163b H5, H7 et H10 ; t2b5 F3 ; s2c2 V11).

## 8. La réunion avec T3-3, T2b-19 et T2b-17 (décision 255 d)

- **Les mots.** Dix-sept fichiers se heurtaient, presque tous au même endroit : l'Objectif. T2b-19 y écrivait « 216 de sucre », pour qu'on ne lise plus des secondes. Il dit maintenant l'état d'Azur, sans sucre : la confusion part avec le nombre. Partout ailleurs, les mots de T2b-19 et de T3-3 restent.
- **Un défaut réparé.** La base réunie (`78603683`) avait perdu un import : en pause, choisir un réglage plantait la page (« REGLAGE_TENU is not defined »). `tests/doigt-240.test.mjs` l'a vu. Aucun autre nom n'a disparu.
- **« Flocon du milieu ».** Le centre n'étant plus riche, il se nommait « de gauche », et celui du départ « tout à gauche ». Un flocon à dix cases au plus du centre de la boîte, en largeur et en hauteur, est « du milieu » s'il est seul à y être, et ne compte plus pour le côté des autres.

| lieu | ce qui change de nom |
|---|---|
| Premier contact | celui du centre : « Flocon du milieu » ; celui du départ : « Flocon de gauche » (« tout à gauche » avant) |
| L'éveil, Le dédale | celui du départ : « Flocon du milieu » (« de départ » avant) |
| Le détour, La lampe, Carmin | rien |

  Dans chaque lieu, deux flocons n'ont jamais le même nom (`tests/noms-flocon-t33.test.mjs`).

- **Les bornes tiennent encore.** T2b-17 change la règle de [Relier] ; l'outil a donc rejoué les graines 501 à 600 sur la page réunie (1 800 parties, `releves/t2b2-rejeu.jsonl`). Toutes les bornes de la répétition tiennent, et la Lame passe les 9 d'écart demandés :

| au tri, 501 à 600 | avant la réunion | réunie |
|---|---|---|
| `complet` | 89 | 91 |
| `complet` contre sans la Lame | + 17 − 4, soit 13 | + 15 − 3, soit 12 |
| sans le cœur, sans la seconde prise | 41, 58 | 41, 61 |
| un plan qui suit : `vivres`, `trancher`, `assaut` | 48, 27, 47 | 48, 27, 43 |
| `ordres`, qui lit l'état | 65 | 65 |
| les quatre façons d'attendre | 2, 6, 2, 10 | 2, 6, 2, 10 |

- **366 parties sur 1 800 ne sont plus les mêmes, et ce n'est pas [Relier].** Elles sont toutes à des plans qui poussent. Pour pousser, le joueur touche la goutte de son épingle. Avant, quand deux cibles se touchaient, la loupe s'ouvrait d'abord ; T2b-17 ouvre la feuille du premier coup (240 c). La Poussée ne part plus au même moment, et la suite de la partie change. Avec la seule règle d'avant remise dans `src/interface/selection.js`, 12 parties rejouées sur 12, prises dans les six plans, redeviennent celles d'avant. L'issue change 52 fois : 26 gagnées, 26 perdues.
- **J2-38 : 10 sur 10** sur la page réunie.
- **La suite entière** au banc : 5 353 essais verts. Restent les six dettes connues, et deux essais qui lisaient le code dans sa forme d'avant la réunion (`pause-t33`, `boutons-245`), remis à sa forme.
- **Mutations** : les 66 que la réunion et les phrases courtes touchent sont prises (`releves/t2b2-mutations-reunion.jsonl`) ; les 88 tables retrouvent leurs motifs.
- **Un seul flocon : des phrases plus courtes.** Les premières formes de 253 (d) prenaient une ligne de plus qu'avant 251 (« encore 216 S »). Lignes mesurées dans la vraie boîte du panneau, à 1400 et à 823 :

| ce que dit le panneau, après « Prive-la de flocons, 6 s de suite. » | 1400 | 823 |
|---|---|---|
| avant 251 : « Son cœur mange : encore 216 S. » | 3 | 2 |
| première forme : « Son cœur mange sur un seul flocon. » | 3 | **3** |
| gardée : « Un seul flocon nourrit son cœur. » | 3 | 2 |
| « Il ne lui reste qu'un flocon. », gardée | 3 | 2 |
| avant 251, caché : « Son cœur n'est pas en vue. Il mange : encore 216 S. » | 3 | 3 |
| premières formes : « Son cœur n'est pas en vue. Il mange sur un seul flocon. », « … Il ne lui reste qu'un flocon. » | **4** | 3 |
| gardées : « Son cœur est caché. Un seul flocon le nourrit. », « … Il ne lui reste qu'un flocon. » | 3 | 3 |

  Plus aucune phrase n'ajoute de ligne à ce qu'il y avait. À 823, caché, aucune forme essayée ne tient en deux lignes.
- **« Son cœur est caché. »** remplace « Son cœur n'est pas en vue. » partout où il se dit : au panneau, sur la feuille d'Azur, sur son corps (246, une chose, une phrase). La barre du téléphone disait déjà « caché ».

## 9. La passe des deux joueurs neufs (décision 260 a)

Deux joueurs neufs ont gagné sur ce lieu, avec de vrais plans. Six défauts d'écran les ont gênés. Aucune règle ne change : ce qui suit est de l'écran, sauf un refus qui disait faux. Essais écrits et vus rouges d'abord : `tests/annule-260`, `refus-260`, `muets-260`, `coeur-azur-260`, `coupe-260` et `ligne-260`.

| | avant | maintenant |
|---|---|---|
| 1. un ordre annulé en pause | l'épingle levée quittait l'image, et l'ordre partait quand même au premier tic | il quitte aussi la partie ; l'ancienne épingle garde sa place et son bras. À l'octet, c'est la partie où il n'a pas été donné |
| 2. un refus | il restait neuf secondes, sur « Azur te coupe », et prenait le doigt sur les ciseaux | une menace datée qui arrive le chasse ; né pendant elle, il s'écrit à côté ; il ne prend jamais le doigt |
| 3. un toucher sans réponse, à 390, autour d'Azur | 1 858 sur 18 420 | 0 |
| 4. le signe du cœur d'Azur | loin de son cœur 54 à 69 images sur 100, jusqu'à 210 px | sur lui à chaque image |
| 5. une coupe réussie, arrêtée au bord du cœur | « Coupe arrêtée au cœur » | rien : elle a réussi. Le refus reste quand elle n'a rien coupé |
| 6. la ligne du bas | une phrase sortait jusqu'à 72 s après son événement, un conseil jusqu'à 194 s | 6 s au plus ; une phrase qui dure se relit avant de sortir ; un nombre n'a jamais plus d'une seconde de retard |

### Le cœur d'Azur

- **Il ne bouge plus, tout le reste s'écarte.** Son losange se pose le premier et se trace le dernier. Une épingle qui le couvrirait se dessine à côté, au plus près ; un fil la tient à sa cellule. Celle qui est sur son cœur même se tient debout sur la pointe du losange. Son mot (« À ta merci dans 3 s », « Vu il y a 12 s ») est à part : sans place, il se tait, et lui reste.
- **Le doigt trouve ce qui est dessiné.** Toucher le losange ouvre la feuille de son cœur. Toucher une épingle écartée ouvre la sienne, là où elle est dessinée.
- Relevé sur six joueurs, vingt graines (501 à 520) et trois tailles, une image par tic (`tools/sondes/coeur-azur-260.mjs`, `releves/t2b2-coeur-260.jsonl`). `vivres` et `ordres` y jouent les mêmes parties : cela fait cent parties différentes.

| | 1400 | 823 | 390 |
|---|---|---|---|
| images avec son cœur à l'écran | 217 626 | 216 954 | 225 248 |
| signe loin de son cœur, avant | 118 572 | 124 734 | 154 580 |
| le plus loin, avant | 145 px | 115 px | 210 px |
| touchers sur le signe qui n'ouvraient pas sa feuille, avant | 42 123 sur 52 000 | 28 281 sur 51 835 | 34 868 sur 53 900 |
| signe loin de son cœur, touchers ratés, goutte sur lui, maintenant | 0 | 0 | 0 |
| la plus longue course d'une épingle écartée | 32 px | 34 px | 34 px |

- **Ce qui reste.** Sous un panneau, il n'est pas dessiné. À 823 × 412 (téléphone couché), une longue phrase élargit le panneau de droite, de 252 à 326 px, et il couvre alors son cœur. Compté sur la vraie page, une image par seconde : 6 secondes sur 24 dans la partie rejouée du joueur a (graine 75), 36 sur 225 dans `assaut` (graine 504). À 390 : 0 sur 24 et 0 sur 225. C'était déjà le cas avant ; le relevé ci-dessus est pris à 823 × 707 et ne le voit pas.

### La ligne du bas

Relevé sur seize parties, 94 442 images (`tools/sondes/ligne-260.mjs`, `releves/t2b2-ligne-260.jsonl`). Images où un nombre écrit a plus d'une seconde de retard : 28, puis 0. Le prix : des phrases ne sortent plus, parce qu'elles auraient menti sur le moment. « Ton Appel repart de ce bras : il est plus près. » se dit 7 fois au lieu de 32, « Tu as paré Azur » 30 au lieu de 37, « Azur t'a coupé » 35 au lieu de 39, l'usure 92 au lieu de 109. Ce qui arrive à ton cœur passe devant les autres.

### Les parties des plans

1 800 parties rejouées, dix-huit plans, graines 501 à 600 : aucune n'a changé. Seule différence, le refus « couper : cœur » a disparu de onze d'entre elles (défaut 5). Aucun automate ne lève une épingle qui attend : le leur ne touche que celles que la trame montre posées (`automates/ecran.js`).

### Essais et mutations

- `tools/sondes/mutations-260.mjs` : 60 sur 60 prises (`releves/t2b2-mutations-260.jsonl`). Au premier passage, dix survivaient. La plus utile à trouver : [Remplacer] sur une Route, un Appel encore libre, puis annulé ; aucun essai ne le jouait.
- 50 mutations d'avant refaites, parce que leur code a changé (`releves/t2b2-mutations-refondues.jsonl`). Quatre ont changé de sens avec les corrections 4 et 5, et le disent (t2b16 C3, V4, V5 ; t2b10 N9).
- **Des essais d'avant sont refaits**, et chacun dit sa forme d'avant : `signes-parlants-241`, `mots-249`, `coeur-azur-232`, `azur-206`, `carte-204`, `delais-168`, `seconds-203`, `seconds-signes-204`, `reunion-204`, `parer-signes-215`, `fleche-208`, `repas-218`, `etiquettes-163`. Tous écrivaient l'ancienne place du losange, ou l'ancien refus.
- Un redessin alloue autant qu'avant (`tests/ecran-allocations`) : l'écart d'une goutte coûtait 32 octets par image, même sans Azur.

### Ce qui n'est pas réglé

- La plaque de la ligne du bas garde le doigt (163 c) : un toucher posé dessus ne va pas à la carte.
- La croix d'une bulle partie prend encore un toucher pendant une seconde, sans un mot.
- L'appui long n'est pas compté dans les touchers muets.
- Une coupe annoncée juste sous le losange : le doigt sur le losange ouvre la feuille de son cœur ; ses ciseaux, dessinés à côté, parent.
