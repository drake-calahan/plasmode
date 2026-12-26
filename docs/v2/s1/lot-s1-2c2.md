# Tâche S1-2c2 du sprint S1 : l'écran des ordres, réuni au reste et corrigé

Branche `claude/barre-ordres`, partie de 14cf0e74 (S1-2c1b). La tâche réunit la barre à trois autres lots, puis écrit les décisions 166 (a à h), 168 (c et d), 169 (b et c) et tout
164 (h), sauf ce qui nomme Relier ou Cœur (S1-2c3). Toutes les mesures sont prises **sous charge** (4 cœurs partagés, `nice -n 19`).

**En bref.** Le joueur disait : « on pose que 2 objectif et on attend, je n'ai pas vu comment intimer une stratégie », « les appel ne marchent plus sans explication », « plus de control ».

| Avant | Maintenant |
|---|---|
| Un ordre armé touché près d'Azur ouvrait sa feuille, ou ne faisait rien | Il prend ce qu'il peut prendre ; sinon la bulle dit, là où l'on touche, « C'est Azur : touche ton corps ou un flocon tenu » et l'ordre reste armé (166 a, b) |
| Une Morsure sans effet affichait des chiffres | « Elle tient ici : ajoute une Poussée » avant de confirmer. Sur 100 Morsures au contact, 3 ne prennent rien sans l'avoir dit (168 c ; § 4) |
| « Remplacer quelle épingle ? » ne montrait pas la cible, et parlait de « jeton » | La cible est marquée d'une goutte « ? », et l'écran dit « Un Appel se libère dans 1 pouls » |
| Au portrait, la barre du haut répétait le but | Elle dit la condition vivante : « Le cœur d'Azur mange : encore 757 S », puis « Azur a faim : plus que 57 S » |
| Des mots s'écrivaient l'un sur l'autre | Aucun texte n'en couvre un autre dans les vingt-quatre captures (§ 5) |

Les critères de 166 sont tenus aux trois tailles (§ 4). Onze points sont au directeur (§ 8). Ni [Relier] ni [Cœur] à l'écran : S1-2c3.

## 1. Les commits

| Commits | Contenu |
|---|---|
| a23bc7c3 | fusion de `claude/ordre-juste` à 5a21b2e5 (163, 164 a à e) : 9 fichiers en conflit |
| cb871ad2 | fusion de `j3` à 32a7bcd6 (S1-2a3) : 2 |
| ad545558 | fusion de `claude/alloc-duel` à 07300aa5 (J2-43 b) : aucun |
| 25cda147 | fusion de `claude/ordre-juste` à 8b44c23b (165 a à d, 168 a et b) : 7 |
| 73389c92 | la même à 6cbef507 : documents seulement |
| a9d01725, d4074a23, 4be4aeff | la même à f9b1aeb8, 89598d66, puis 91186029 (décision 170) : un conflit de git, deux de sens (§ 2) |
| 059cdc0c puis 28c035a5 | 166 (a à d) et 164 (h) aux ordres, essais vus échouer puis code |
| e6b3dff7, faabdcfa puis c454e8ea | 164 (h) à l'affichage |
| b6926966, 75a24891 puis c167c8ec, 8bf00a72, a2a55f14 | 164 (h) et 166 (g) aux textes ; essais refondus à l'espace insécable, formes d'avant citées |
| 6340f65a | 166 (f), le journal neuf |
| fc2ddeef, d2c29fab puis 414f8b9b, b9ed14d2 | 168 (c) et (d), 169 (b) |
| e3d9e2f3 | 169 (c), n2' et n3' |
| 295050eb puis 94303edf ; 957aa8a3 puis 2a611538 ; b4e3dafe puis 934c53c2 ; f9a34639 puis 0686d939 | 166 (h), les fusions au registre |
| 407a47d8, eb6249b0, e9bb25b7 | essais des mutations qui survivaient |
| 236b91ab puis 09cd9b83 ; fab577b4 puis e0885a41 ; 2ccf4b86 puis bd382401 ; 305d42ca, e226b2c4, 9f9ab708, 026699f0 | `mutations-s2c2.mjs`, 86 mutations |
| 1c32cd84, 1cac8e8f, 849c51ed puis 4a3b0b3c ; bfd215d9 puis 06ab63b7 ; ca58e82c, 237dcf8e puis 865edcba ; d39ff982 puis b8f5be10 ; 2874c15e, 1b27ef6a puis 1af82684 ; b25e2eb8 puis efe40bcf ; 72b28744 puis 9e699137 ; f62eca46 puis 0f96a3c6 | ce que les captures ont montré (§ 5), chaque essai vu échouer avant son code |
| b1366923, 305d42ca ; 134161f3 puis 49d7d2aa | les sondes : `VISER=captures166`, et `TAILLE=390x844` pour les gestes comptés |

Têtes prises au dernier fetch : `claude/ordre-juste` 91186029, `j3` 32a7bcd6, `claude/alloc-duel` 07300aa5.

## 2. Les conflits non évidents

| Endroit | Les deux côtés | Choix |
|---|---|---|
| Toucher douteux sous un ordre armé | 164 (a) ouvre une feuille ; la barre donne l'ordre | 166 (a) tranche : l'ordre armé lève le doute. L'essai de `barre-163` est refondu, forme d'avant citée. Sous une question, la feuille s'ouvre et la question est gardée (D2) |
| Entrée | Premier bouton de l'aperçu (164 b) ; à la croix (161 e) | 166 (c) : à la croix quand un ordre est armé, sinon le premier bouton |
| La visée de l'automate | Deux fonctions écrites sur les deux branches | 166 (e) : `plusEpaisse` ; l'autre et V16 à V18 partent |
| La question et le défaut de portée | « délié » ou « loin » (168 b) ; « Un Appel se libère » (164 h) | Les deux, sur la même ligne |
| Le délai du télégraphe | Lu dans la donnée (168 a) ; écrit par la barre | Lu dans la trame |
| `intention.js` | Les imports de `relier.js` et de `PORTEE_MORSURE` | Les deux |
| `portee-164`, l'essai de 170 (h) | Il attendait « jeton libre dans 1 pouls » | « Un Appel se libère dans 1 pouls », dans la fusion, forme d'avant citée |
| `verif-j3`, essai 18 | La liste exacte des exceptions, sans 7dc0f8d | L'entrée de 170 (e) à sa place, dans la fusion |

## 3. Les points demandés

**164 (h)**, chacun avec son essai. Fichiers : O `ordres-s2c2`, A `affichage-s2c2`, T `textes-s2c2`, V `aveux-s2c2`, C `captures-s2c2`.

| Point | L'écran | Essai |
|---|---|---|
| [Tenir] sur une épingle « d'abord » | La nouvelle épingle passe d'abord. Un bras sans flocon n'attire pas : « Cette épingle ne passe plus d'abord. » | O, deux essais, dont un en vraie partie |
| Un ordre neuf prend la place d'une question | Il le dit, quel que soit l'ordre | O |
| La Lame se range | Et le dit, pour la pioche, Azur à merci et [Pouls] | O |
| Le refus du haut | Caché à l'œil quand la bulle dit la cause ; il reste dans la page, rôle « status » (WCAG 4.1.3) | O, deux essais |
| La cible de la question | Une goutte creuse « ? » sur la carte ; la vue monte pour qu'elle se voie | O, C |
| Jamais « jeton » | « Appel » partout ; « jetons » reste au lexique, à la famille du Bandeau | T, deux essais |
| Bulle de première rencontre | Elle ne prend le doigt que sur sa croix, de 44 px ; elle évite les puces et la Route ; celle d'une Route a ses mots | A, quatre essais |
| Le portrait | La condition vivante et la jauge de 163 (h) | A |
| [D'abord] et le bouton gris | Le même mot (déjà vrai en S1-2c1b) | `barre-163` |
| Étiquettes qui se couvrent | « 3 S » au-dessus de « d'abord » ; « Ton cœur ne reçoit rien » à côté de « Rompu ici », ou il attend ; un numéro d'épingle se dit une fois ; « en attente » évite les flocons | A, cinq essais ; C |
| Les raccourcis d'une lettre | Un choix à la page [Gestes], gardé d'une partie à l'autre (WCAG 2.1.4). Coupés, Maj et une flèche posent la croix, Tab va aux cases | A, deux essais |
| Le lexique | Les mots de la barre, et « Passage ouvert » | T, `lexique` |

**166.** (a) à (d) : O, six essais. (e) : § 2. (f) : le journal `tests/donnees/s1-2c2-merci-g1.json`, où Azur tombe à merci au tic 2 921 du lieu livré ; l'essai D2 y revient, l'ancien
journal reste. (g) : la carte de fin dit la cause de « Azur a dévoré ton cœur » et le nombre de la règle ; l'espace insécable passe par une seule fonction, `insecable`, à chaque écriture du DOM et
des deux toiles, essai sur toute la liste des textes. (h) : seize fusions au registre, cinq des réunions 163 et 164, onze de la barre.

**168 (c).** Le calcul de l'aperçu d'une Morsure continue jusqu'à 15 s (90 tics de plus, dans le temps des images) et écrit au champ 45 de la trame le S qu'elle prendra ; `docs/v2/trame.md` suit.
**168 (d).** « Azur a faim » en tête de « Pourquoi ». **169 (b).** La fiche du cœur dit « 6 S, 3 s », « gratuit, environ 2 min 40 » ; la ligne du sort dit « ou éloigne-le » là où il peut partir.
**169 (c).** n2' et n3' (`deplacer-coeur`, prouvé par W2 et W3 ; une phrase de `lot-s1-2a3.md`).

**n1 et n2 de `contre-s1-2c1-b.md`.** [Tenir] ne prend l'Appel en route que là où Tenir convient ; un essai pour chacune des six règles qui n'en avaient pas (O).

**Pas fait, à S1-2c3** : [Relier] et [Cœur] à l'écran, leurs mots au lexique ; la Poussée vers un Relier grisée et la chute d'un Relier qui dit sa cause (165, « pour S1-2c2 »), puisqu'elles nomment Relier ; les
propositions de 161 (h) et 168 (e).

## 4. Les critères

Commun aux mesures de la vraie page : `node tools/conteneur.mjs tools/sondes/viser-163.mjs --page index.html --images finies --attente 4000 --largeur L --hauteur H --requete "mute&banc&campagne=1&vitesse=0&sauver=0&reprendre=1&dpr=1&pc"`
(`&touch` à 390 × 844). Relevés : `docs/v2/s1/releves/s2c2-*.jsonl`.

| Critère | Exigé | 1400 × 966 | 823 × 707 | 390 × 844 | Commande |
|---|---|---|---|---|---|
| 163-1, un ordre visé sur le bleu | ≥ 95 sur 100 | 200, 198, 198 sur 200 | 198, 200, 197 | 199, 197, 199 | `VISER=points POINTS=200` ; trois scènes, fil mince, masse, front |
| 163-1, au sol nu, rien ne va à Azur | 0 | 0 | 0 | 0 | la même |
| 163-2, les ordres ratés du joueur neuf | 7 sur 7 | 7 sur 7 | 7 sur 7 | 7 sur 7 | `VISER=rates` |
| 164-1, 200 touchers douteux | 0 Appel, 200 feuilles | 0 et 200 | 0 et 200 | 0 et 200 | `VISER=douteux POINTS=200` |
| 165-1, 200 glissers vers un pixel bleu, au palier de départ | ≥ 95 sur 100 | 200, 193, 193 sur 200 | 200, 194, 197 | 200, 200, 199 | `VISER=glissers CRAN=0 POINTS=200` |
| S1-18, gestes par ordre | ≤ 3 souris, ≤ 4 touchers, possible au clavier | 52 sur 52 | 52 sur 52 | 52 sur 52 | `LIEU=contact MODE=gestes TAILLE=390x844 SORTIE=… node tools/conteneur.mjs tools/sondes/ordres-s2c1.mjs …`, puis `LIEU=detour` |
| Aucun texte sur un autre, aucun coupé, console vide | 0 | 0 | 0 | 0 | `VISER=captures166` (§ 5) |

| Critère | Exigé | Ici | Commande |
|---|---|---|---|
| 164-2, les six Morsures du joueur neuf | mord en 15 s, ou l'écran l'a dit | **2 mordent, 4 dites avant, 0 muette**, 0 fausse alerte | `node tools/sondes/ordre-164.mjs ratees` |
| 168 (c), cent Morsures au contact | muettes ≤ 5 ; faux ≤ 10 | **3 muettes, 4 faux** ; 57 mordent, 13 refusées et dites. Avant : 43, dont 13 refusées avec leur raison | `node tools/sondes/ordre-164.mjs contact --points 100 --graines 1-10 --json` |
| Politique d'écran à Premier contact, graines 1 à 20 | ≥ 19 sur 20 | **20 sur 20**, entre les tics 2 221 et 4 861, médiane 3 041 | `node tools/sondes/merci-contact-v1.mjs --graines 1-20 --joueurs ecran --json` |
| Mutations de la tâche | toutes prises | **86 sur 86** | `node tools/sondes/mutations-s2c2.mjs <copie> --json` |
| Motifs de tous les outils de mutations | 0 écart | 57 outils, 1 705 motifs, 0 écart | `for f in tools/sondes/mutations-*.mjs; do node $f . --verifier; done` |
| Suite complète, CI | la dette nommée seule | **3 556 sur 3 562** à 0686d939 (course 51771769003) ; six échecs, la dette nommée (764, 765, 967, 969, 970, 3279), aucun intermittent. Avant : 3 554 sur 3 560 à 934c53c2 (51765550217), 3 535 sur 3 541 à 09cd9b83 (51742081023), les mêmes six | « Vérification » |
| `npm run verifier` | code 0 | code 0, 260 fichiers | |

**S1-18, par ordre** (souris, doigt, clavier seul ; les mêmes aux trois tailles) : Appel 1, 1, 4 ; [D'abord] sur une cible neuve 2, 2, 5, sur une épingle 2, 2, 3 ; [Tenir] 2, 2, 3 ; [Lame] 3, 3, 8 ; Lever 2, 2, 2 ;
Route de trois jalons 5, 5, 12, de quatre 6, 6, 15 (3 et 4 avec Maj). Tab suit l'ordre des numéros. Chaque ordre part d'une page neuve, la commande est lue au journal, la console aussi : 0 erreur.

À 165-1, 24 glissers sur 1 800 partent en Appel, 7 au plus par scène ; le ruban l'annonçait chaque fois avant qu'on relâche. À 164-1, la feuille offre [Appel au flocon] en premier
de 178 à 188 fois sur 200, l'autre ordre sinon : accepté par 168. Mesures prises à 934c53c2 ; après elles, le seul code du jeu qui change est la couleur d'une puce choisie et d'un bouton enfoncé (0f96a3c6).

## 5. La vraie page

Chromium du conteneur, rendu logiciel. Huit scènes à 1400 × 966, 823 × 707 et 390 × 844 (`docs/v2/s1/captures/s1-2c2/`, vingt-quatre images), toutes regardées, trois fois : avant les corrections, après, et
sur le code final. La sonde relève en même temps ce qu'un texte couvre, les textes coupés et la console : trois listes vides aux trois tailles. Les images e et f, où une puce choisie se voit, sont prises à 026699f0, les autres à 934c53c2.

`VISER=captures166 PARTS=abcdefgh CAPTURES=<dossier> node tools/conteneur.mjs tools/sondes/viser-163.mjs --page index.html --images finies --attente 4000 --largeur 390 --hauteur 844 --requete "mute&banc&campagne=1&vitesse=0&sauver=0&reprendre=1&dpr=1&touch"`

**Ce que les captures ont montré, et que les essais ne voyaient pas**, corrigé ici, chaque essai vu échouer d'abord (`captures-s2c2`, seize essais ; V1 à V26) :

| Vu | Maintenant |
|---|---|
| L'aperçu d'une Morsure : trois lignes dans une bande de 48 px, la première écrite sur la carte | La bande prend la hauteur de son texte ; [Confirmer] ne bouge pas |
| « Tronc » sur le panneau Objectif, « Tronc » sur « Pont », « Ton cœur ne reçoit rien » sur « Sort d'Azur » | Chaque mot connaît la taille vraie des panneaux et les autres mots ; huit places au lieu de quatre ; sans place, il se cache |
| La cible de « Remplacer quelle épingle ? » cachée sous la question | La vue monte |
| « Appels libres : 1 » quand cet Appel vient de partir, à la pause | Il n'est plus compté libre |
| Au portrait, « Azur va dévorer » coupé, sans le décompte ni la parade | Une plaque entière sous le bandeau : « Azur va dévorer ton cœur dans 0:05 », et quoi faire |
| Les étiquettes de l'objectif et d'Azur à demi sous la feuille ouverte | Elles se cachent |
| « 57 » puis « S » à la ligne ; « + » puis « 5 » | Insécables |
| Le trait et l'anneau d'Azur en travers des mots de la carte | Dessous |
| « Cœur » et « Azur », la puce choisie : 1,4:1 sur le corps du joueur, au calcul ; 2,0 à 3,8:1 relevés aux pixels | Les couleurs opaques de la case armée ; 4,5:1 au moins sur tout fond. La même règle servait aux boutons enfoncés |

**La critique** (`design:design-critique`, `design:accessibility-review`).

*À la première seconde*, l'œil va au corps doré, puis au bleu : c'est le jeu. Quand le cœur est menacé, une seule chose est rouge, la plaque Menace, et elle dit qui, quand et quoi faire. C'est juste.

| Défaut qui reste | Gravité | Vue | Proposition |
|---|---|---|---|
| La question et la feuille gardent 270 px de haut pour une épingle ou deux lignes : un grand vide noir sur la carte | moyenne | 1400-b, 1400-f | Une feuille à la hauteur de son contenu, au moins deux lignes |
| L'étiquette d'Azur garde sa place « tant qu'elle est libre » (155 e) : la feuille refermée, elle reste à 250 px de son anneau, sur le corps du joueur, un trait en travers | moyenne | 823-g, 1400-g | § 8, point 4 |
| La bande de l'aperçu prend la largeur de l'écran, son texte est aligné à droite (160 h) : l'œil part d'un vide | moyenne | 1400-d | Une bande à la largeur de son texte |
| « Elle tient ici » et « meurent : 1 à Azur » côte à côte se contredisent à la lecture | moyenne | 1400-d | § 8, point 5 |
| Une épingle couvre une lettre du mot d'un combat quand aucune autre place n'est libre (« tom●be ») | mineure | 823-d | Passer l'épingle dessous |
| Le carré rouge de la cible de la Morsure est à demi sous l'étiquette d'Azur | mineure | 1400-d, 823-d | L'étiquette évite la cible d'un aperçu |
| Au portrait, la feuille d'Azur coupe sa dernière ligne ; elle défile, rien ne le dit | mineure | 390-e | Un fondu au bord |
| La Lame seule sur une seconde rangée, au portrait | mineure | 390 | S1-2c3 y pose [Relier] et [Cœur] |
| Deux boutons « Zoom » du même mot ; à la pause, [❚❚] et « pause » côte à côte | mineure | toutes, 390 | « Moins », « Plus » ; « × 0 » |
| Après une touche pressée, les lettres des raccourcis se montrent aussi au doigt | mineure | 390-g | Les cacher au contact suivant |

*Contrastes relevés sur les images* : textes des panneaux 10,4 à 16,2:1, case armée et puce choisie 8,0 à 8,6:1, Menace 9,2:1, étiquette d'Azur 8,4:1, ligne du carnet 13,9:1. *Cibles au doigt* : cases de 54 px au moins (`barre-s2c1`), puces de
48, croix de 44. *Ce qui marche* : le refus est à l'endroit touché, la case armée se voit à sa forme et pas à sa seule couleur, les mots sont ceux du joueur (« ton corps », « ton cœur »).

**Trois priorités** : la hauteur des feuilles, l'étiquette d'Azur, la bande de l'aperçu. Les trois libèrent la carte, où le joueur décide.

## 6. Ce qui a cassé, et pourquoi

| Essai | Cause | Réponse |
|---|---|---|
| `barre-163`, le point douteux sous un ordre armé | 166 (a) change la règle | Refondu, forme d'avant citée |
| `gestes-s1`, essai 10 | Une bulle entière prenait le clic, depuis deux Appels non voulus au Détour (audit M1) ; 164 (h) dit : sur sa croix seule | Refondu, forme d'avant citée ; § 8, point 1 |
| `feuilles-acte2`, J3-88 | La fiche du cœur dit le prix et la durée (169 b) | Refondu ; « N pas restants » d'un pouls reste |
| `lexique` | La copie figée ne connaissait pas les mots de la barre | Refondu, 164 (h) |
| Vingt et un fichiers d'essais de textes (8bf00a72, a2a55f14, 849c51ed) | L'espace insécable, « Appel » pour « jeton » | Refondus : la lettre est la même, l'espace change |
| `corrections-s2c1`, essai 12 | À la question, la vue monte pendant 250 ms ; un clic à 40 ms visait à côté | Le clic attend la fin du mouvement ; forme d'avant citée |
| `scripte-ecran-j2`, J2-58 au paysage × 4 : « Veine en déclin » lue 2,92 s pour 3 | Un nom se cachait dès qu'un autre passait | Quatre places de plus, aux coins : les deux noms tiennent |

## 7. Pour la tâche suivante (S1-2c3)

- `ordres.js` : [Relier] a sa place réservée ; `viser` reçoit la rivale visée, les autres Appels et, depuis cette tâche, le doute (166 a). Un ordre qui accepterait Azur doit dire ce qu'il en fait.
- Tout mot neuf de l'écran passe par `insecable` ; `tests/aides/textes-ecran.mjs` en tient la liste, et `lexique` sa copie.
- Tout mot neuf de la carte entre dans la dispute des places (`lentilles.js`, `cederAuxAnnonces`, `coupePosees`) : un mot sans place se cache, il ne se pose pas sur un autre.
- `VISER=captures166` reprend les huit scènes et relève ce qu'un texte couvre, ce qui est coupé et la console ; une scène de Relier s'y ajoute en trois lignes.
- Ce que 170 (i) propose, [Appel, puis mordre], toucherait `barre.js` et l'aperçu : la place existe, à côté de [Appel jusqu'ici].

## 8. Au directeur

1. **Une bulle de première rencontre laisse maintenant passer le toucher** (164 h). Elle l'arrêtait depuis deux Appels non voulus au Détour (audit M1). Elle évite désormais les puces, la Route et les épingles, mais un
   toucher sur son texte ordonne sur la carte dessous. Proposition : garder, et le regarder chez le prochain joueur neuf.
2. **Un mot de la carte sans place libre se cache** (noms de structures, étiquettes), et le sort du cœur a au portrait une plaque entière sous le bandeau. Deux choix d'ici, à confirmer.
3. **« Moins qu'une cellule prise en 15 s » (168 c) se lit 0,30 S.** Une cellule prise à Azur au contact en rend 0,385 au médian de cent. À 0,30 : 3 Morsures muettes et 4 avertissements faux sur 100 ; à 0,385, 6 « Elle
   tient ici » faux au lieu de 2. Proposition : garder.
4. **L'étiquette d'Azur reste loin de son anneau** une fois la vue revenue. 155 (e) la veut stable tant que sa place est libre. Proposition : stable tant que la vue ne bouge pas ; quand la vue a bougé, elle reprend la
   place la plus proche.
5. **« Elle tient ici » et « meurent : 1 à Azur ».** La première dit ce que la Morsure prendra en 15 s, la seconde ce qui tombe au premier pouls, usure comprise. Proposition : taire « meurent » quand « Elle tient ici » paraît.
6. **« Sort d'Azur dans 5 s »** (164 d) ne dit pas ce qui arrive. Proposition : « Azur dévore dans 5 s », comme la plaque.
7. **La première épingle d'une Morsure ou d'un Tenir** reçoit la bulle « Ton Appel ». Proposition : ses mots à elle, en S1-2c3, avec ceux de Relier.
8. **Trouvé, non corrigé** : une partie reprise pendant les 6 s où ton cœur est à merci n'ouvre pas la plaque Menace ; elle s'ouvre à l'annonce, déjà passée. Cas rare : aucun cœur à merci en dix parties
   inertes ou du Scripté, un en douze d'un joueur imprudent.
   Proposition : la prochaine tâche qui touche à la Menace.
9. **Un clic pendant que la vue glisse** vers une question ou une feuille (moins de 250 ms) vise la cellule sous le doigt au relâcher. C'est la règle d'avant ; plus de feuilles font glisser la vue. Proposition : garder.
10. **Les raccourcis** se coupent à la page [Gestes] : le jeu n'a pas de page d'options.
11. **Le registre** (`node tools/verif-j3.mjs --taches`) reste rouge, 63 violations contre 69 avant (`lot-s1-2c1b.md`), 23 excusées ; aucune ne vient d'un commit de cette tâche. `--registre` est vert.

**Limites.** Vraie page en rendu logiciel, graines 1, 13 et 14. La scène h rejoue le journal d'une partie de l'automate (`tests/donnees/s1-2c2-coeur-merci-g3.json`, refait depuis par S1-2c3 sous 161 k : `s1-2c3-coeur-merci-g5.json`). S1-18 se compte à des cibles choisies d'avance ; la Route n'a
pas de seuil sous quatre jalons. Aucun lecteur d'écran n'a été écouté : les rôles et les noms se lisent au DOM des essais. Aucun joueur neuf n'a essayé cet écran. Après 0686d939, dernière course citée, les commits ne
touchent que ce rapport, le registre, les relevés et les captures.
