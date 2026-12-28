# Lot T3-0 : ce que le dédale et Carmin ne jouent pas encore (décisions 229 et 230, cahier du J3, § 0.111 et § 0.112)

Lot de mesure : aucun code de jeu ne change. Tête : `claude/t2b-sortie-23`, 3565495a.

**En bref.** Six parties sur la vraie page, trois au dédale, trois à Carmin, jouées avant de lire le code : six perdues. Au dédale, tout se perd au même endroit : le cœur a faim 79 à 92 % du temps et fait alors un pas toutes les six secondes, même Trésor plein. Son ordre tombe sans un mot.
Le partage entre épingles, l'usure, [D'abord], le trésor gardé, l'Appel droit et [Tenir] manquent au dédale. À Carmin, il manque en plus le cœur qui attend un ordre, [Cœur], [Route], [Relier] et la conduite de la rivale.

Depuis la décision 230, le dédale passe d'abord. Les mesures de (b) sont bornées au dédale. Tout ce qui touche Carmin, et les sondes de (c), attendent : rien n'en a été joué.

## 1. Six parties sur la vraie page (229 d)

Graine 7 à 1400 × 966, à la souris. Graine 12 à 823 × 707, au doigt. Graine 21 à 390 × 844, au doigt. Les mêmes aux deux lieux. Console vide partout.
Carmin n'est jouable qu'au banc (`src/jeu/page.js` l. 146, décision 144 d) ; à l'écran du joueur, l'acte II n'a que le dédale.

| partie | fin | cœur affamé | pas du cœur |
|---|---|---|---|
| dédale 1400 | perdue au temps, 74 % | 82 % du temps | 143 |
| dédale 823 | perdue au temps, 50 % | 92 % | 95 |
| dédale 390 | perdue au temps, 62 % | 79 % | 108 |
| Carmin 1400 | perdue, 72 P sur 100 | 97 % | 66, tous sans ordre |
| Carmin 823 | perdue, 4 P | 86 % | 63, sans ordre |
| Carmin 390 | perdue, 3 P (70 P au plus haut) | 85 % | 41, sans ordre |

Limites. Une partie par taille : ce sont des défauts vus, pas des taux. J'avançais par tranches de 20 à 90 secondes. Au dédale 823, je n'ai pas redonné d'ordre au cœur arrêté du tic 5160 à la fin ; au 390, un ordre refusé est resté 85 s sans nouvel essai ; au 1400, je n'ai pas renvoyé le cœur vers le tic 6560.

### Le dédale, dans l'ordre où ses défauts gênent

1. **Le cœur affamé fait un pas toutes les six secondes, même Trésor plein.** À 390, Trésor à 120 S sur 120, un bras passe la sortie vers le tic 6600 et le cœur n'y arrive pas. Repu, c'est un pas par seconde. L'écran ne dit ni la vitesse, ni pourquoi il a faim, ni comment aller vite.
2. **L'ordre du cœur tombe sans un mot.** Arrêté 204 s au 823, 132 s au 390. Sa cible est sortie du corps, ou en a été coupée : l'ordre s'éteint sans événement ni texte (`coeur.js` l. 1253 et 1255), dans tous les lieux. À l'arrivée, rien non plus : il faut le renvoyer cinq à sept fois.
3. **Les durées sont fausses.** « 17 pas · gratuit · 37 s » a pris 102 s ; « 33 pas · environ 2 min », 198 s ; « 47 pas · environ 2 min 10 », 282 s.
4. On ne trouve pas le cœur : une pastille à côté du corps, « N sur 10 » posé dessus.
5. Jusqu'à neuf « 0 sur 10 » et « mûr » sans explication ; à 390 ils couvrent le corps.
6. « Fait à N % » recule ou se fige : 9 puis 7 % ; 37 % pendant six pas.
7. « Aucun Appel : ton corps suit l'odeur des flocons » : des bras partent seuls (129, 3 et 55 cellules nées sans épingle posée).
8. « Lampe : elle brûlera le flocon marqué » : aucun flocon marqué, et c'est faux ici. La lampe éclaire deux octants, elle ne brûle rien.
9. Viser à 390 : « Trop loin… » pour un toucher à côté, une étiquette qui reste, une phrase écrite sur la carte. La feuille du [Cœur] couvre 40 % de la carte à 1400.
10. À 823, le panneau de droite cache le chemin de la sortie.
11. Ni [D'abord] ni [Tenir].
12. « + 9 S par pouls » à côté de « Trésor : rien n'y arrive » ; bulles « Tronc », « Charnière », « Artère », « Anneau » sans usage.
13. Une épingle dans un mur : il faut viser le sol ; les vieux bras restent, coûtent, puis se délient.

Ce qui marche : la Route, ses jalons, son trait, [Envoyer] et ses coches.

![Trésor plein, cœur affamé, à 390](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t3-0/dedale-tresor-plein-390.jpg)
![L'ordre du cœur est tombé, à 823](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t3-0/dedale-ordre-tombe-823.jpg)

### Carmin, dans l'ordre où ses défauts gênent

1. Un Appel sur deux ou trois n'avance jamais, sans signe sur la carte (1400 : Appels 1 et 2 immobiles du tic 2370 à 4480 au moins).
2. Le cœur part seul, 41 à 66 pas, et aucune case [Cœur] ne le retient.
3. La Menace et la bulle demandent « un second chemin », mais la barre n'a que [Appel] et [Lame].
4. Le P plafonne (33 à 70 P) puis fond, sans dire quoi faire.
5. « Second cœur d'Azur… » écrit à Carmin : faux (`signes.js` l. 432, 433 et 614).
6. Toucher la colonie, comme la bulle le demande, pose un Appel au lieu d'ouvrir sa feuille.
7. Deux arrêts de suite, puis une carte « Trésor gonflé » à l'image cassée (`hud.js` l. 865 à 870 : la planche n'est pas livrée).
8. La même phrase fausse sur la lampe.
9. L'équilibre d'une colonie change sans un mot.
10. Une Morsure refusée ouvre « Remplacer quelle épingle ? ».
11. Quinze lignes à la carte de fin avant de savoir quoi faire.

Les dix-neuf images sont hors du dépôt, au dossier du lot.

## 2. Les règles qui n'y jouent pas (229 a)

Données : `src/logique/lieux/<lieu>.json`. À l'acte I : `eveil` l. 10, `detour` l. 12, `contact` l. 13, `lampe` l. 12, sauf mention. « Non » : la clé n'est pas au fichier.

| règle | clé | dédale | Carmin | décision ; code | ce que voit le joueur |
|---|---|---|---|---|---|
| partage entre épingles | `service: "relatif"` | non | non | 151, 152 ; `intention.js` l. 115, 385 | la plus proche prend tout ; un Appel attend sans le dire (`trame.js` l. 639) |
| une épingle sans progrès s'use | `usure: 300` | non | non | 151, 152 ; `intention.js` l. 235 | l'Appel immobile garde son jeton |
| [D'abord] | notion `priorite` | non | non | 151, 152 ; `commandes.js` l. 626 | pas de [D'abord] |
| la Morsure s'use | `usureMorsure: 300` (contact, lampe) | pas de rivale | non | 154 e ; 154 (q) n4 | une Morsure sans effet garde son jeton |
| trésor gardé avant de pousser | `tresorMinJoueur: 5` | non, 1 S | non, 1 S | 151 i ; 154 (j) ; `poussee.js` l. 46 | la Poussée vide le Trésor |
| l'Appel va droit | `appelDroit: 1` | non | non | 199 b, 205 c ; 205 (e) le remet à T3 ; `passage.js` l. 30, `chemin-poussee.js` l. 153 | l'ancien défaut entier, Appel et Poussée |
| le cœur attend un ordre | `coeurFixe: 1` | oui (l. 20, 191 a) | non | 155 c ; 197 c ; `coeur.js` l. 943 | il part seul |
| déplacer le cœur | `deplacerCoeur` | oui (l. 22) | non | 158 b et e | pas de case [Cœur] |
| Route | `route` | oui (l. 22) | non | 158 b à d | pas de [Route] |
| Relier | `relier` | oui (l. 23) | non | 158 d | le second chemin demandé n'a pas de bouton |
| Tenir | `tenir` (contact l. 14, lampe l. 13) | non | non | 151 a, c, f | pas de [Tenir] |
| la rivale conduit, et se montre | `conduite: 1` (contact) | pas de rivale | non | 162 : « Premier contact seul ici » | Carmin sans cœur, vivres, pression ni coupe annoncée ; l'écran n'est écrit que pour Azur (`pression.js` l. 12, `annonces.js` l. 16, `signes.js` l. 41, `hud.js` l. 1485) |
| la zone de la lampe à l'écran | `forme: "gisement"` | non, octants | non, octants | 161 k, 188 ; `observateur.js` l. 540 | aucune zone, et une phrase fausse |
| pousser seul sur un flocon seulement | la notion `curiosite` absente | ouverte (l. 22) | ouverte (l. 15) | 154 a ; `pointes.js` l. 128 | des bras partent sans ordre ; à La lampe aussi |
| un cœur succède au premier | `succession` | non | non | 63 e (11/12, avant la période) | perdre le premier cœur perd la partie, même avec un second |

Déjà là aux deux : `pousseChoisie: 1` (154 a), trois jetons (par l'acte), le pas gratuit et lent du cœur affamé (164 g, 165 e, 197 a).

**Un écart.** 158 (b) donne « La lampe, Le dédale : tous » les ordres, et le cahier S1 dit de même. Le dédale n'ouvre ni [Tenir] ni [D'abord]. Aucun rapport de lot n'en écrit la raison. Tranché par la décision 230 (f) : ils s'ouvrent.

## 3. Chaque règle de Premier contact au dédale, par paires (229 b, bornée par 230)

`tools/sondes/regles-t30.mjs` change les données en mémoire, jamais les fichiers du jeu. Banc distant (run 52075500306), graines 3301 à 3420, quatre joueurs : le Scripté, le même par une Route, la politique à l'écran par gestes, et l'Expert. 4 800 parties, sur le jeu d'avant T3-1. `usure`, `appelDroit` et `priorite` portent le service relatif, sans lequel ils ne valent pas. Relevé : `docs/v2/s1/releves/t30-regles.jsonl` (une ligne par joueur et par règle, les parties perdues nommées).

Gagnées sur 120, contre la base par paires (rien : aucune paire ne change) ; puis le tic médian de la victoire et les cellules nées sans ordre, dans l'ordre des trois joueurs ; l'Expert n'en gagne aucune, son avancement médian est donné.

| règle | Scripté | par une Route | à l'écran | tic | nées seules | Expert |
|---|---|---|---|---|---|---|
| base | 118 | 119 | 120 | 5220, 5190, 5350 | 143, 162, 146 | 0,516 |
| service | 120 (+ 2 − 0, p = 0,5) | 120 (+ 1 − 0, p = 1) | 120 | 5050, 5140, 5210 | 116, 125, 124 | 0,529 |
| usure | 120 (+ 2 − 0, p = 0,5) | 120 (+ 1 − 0, p = 1) | 120 | 5050, 5140, 5210 | 116, 125, 124 | 0,536 |
| appelDroit | 119 (+ 2 − 1, p = 1) | 112 (+ 1 − 8, p = 0,039) | 117 (+ 0 − 3, p = 0,25) | 5090, 5090, 5350 | 165, 190, 173 | 0,562 |
| curiosite | 119 (+ 1 − 0, p = 1) | 119 | 120 | 5130, 5100, 5290 | 0, 0, 0 | 0,49 |
| fermee | 119 (+ 1 − 0, p = 1) | 119 | 120 | 5080, 5070, 5250 | 11, 10, 11 | 0,503 |
| tresor | 118 | 119 | 120 | 5220, 5190, 5350 | 143, 162, 146 | 0,516 |
| priorite | 120 (+ 2 − 0, p = 0,5) | 120 (+ 1 − 0, p = 1) | 120 | 5050, 5140, 5210 | 116, 125, 124 | 0,529 |
| tenir | 118 | 119 | 120 | 5220, 5190, 5350 | 143, 162, 146 | 0,516 |
| toutes | 111 (+ 2 − 9, p = 0,065) | 115 (+ 1 − 5, p = 0,219) | 110 (+ 0 − 10, p = 0,002) | 4940, 4870, 5230 | 0, 0, 0 | 0,397 |

**Ce qu'on en lit.**
- `service` et `usure` ne perdent aucune partie, en rendent deux au Scripté et une à la Route, et font gagner 5 à 17 s. Entre les deux, rien ne se distingue : aucun Appel de ces joueurs ne reste sans progrès assez longtemps pour s'user.
- `curiosite` (0 au départ) ôte toutes les cellules nées sans ordre, de 143 à 162 par partie, un tiers du corps, et ne perd rien.
- **`appelDroit` perd** : par une Route, 112 pour 119 (p = 0,039). Sept des huit perdues ont un cœur arrêté au même endroit (avancement 0,67 à 0,69), un Appel immobile pendant quatre minutes, et un ordre du cœur tombé sans un mot.
- **Toutes ensemble perdent** : à l'écran, 110 pour 120 (p = 0,002) ; au Scripté, 111 pour 118. Les dix-neuf parties finissent faute de cœur (`plusDeCoeur`), affamé quatre fois sur cinq, le plus souvent avec de quoi payer un pas. Aucune des règles, seule, ne fait cela.
- `tresor`, `tenir` et `priorite` : ces quatre joueurs n'emploient ni [Tenir], ni [D'abord], ni la Poussée au Dédale. Leurs zéros ne disent rien d'un joueur qui s'en sert.

La suite se mesure sur le jeu de T3-1 : le cœur y court et ses ordres ne tombent plus, ce qui était la fin de presque toutes les parties perdues (lot T3-1, point f).
