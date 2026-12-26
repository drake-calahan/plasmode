# Lot T2b-1a : la Poussée avance, le cœur ne marche que sur ordre (décisions 182 a à d, 191 et 197, cahier du J3, § 0.64, § 0.73 et § 0.79)

Le joueur : « toujours les même soucis en rouge des "bras qui partent" sans contrôle de ma part, en orange plus de contrôle ».
Une Poussée fait maintenant naître des cellules sur un chemin montré d'avance. Un cœur affamé reste où il est tant que le joueur ne l'envoie pas.

**Verdict. Toutes les bornes de 191 (d) sont tenues**, 180-1 et 180-2 comprises, et aucun plan ne perd par paires contre la base (0c5f29a2).
Une première version en manquait deux ; la décision 197 les a tranchées, et ce rapport dit les deux états.
- L'écran, graines 1 à 20 : 18 avant 197, **19** maintenant (borne 19). Sur 1 à 80 : 74, puis **75** (borne 68).
- 180-1, sur des graines que personne n'avait lues (241 à 320) : **+ 5 cellules après 12 s** (borne 3). Sans le refus de 197 (b), aux mêmes graines : + 1.
- 180-2 : 432 essais sur un passage fermé, **aucun payé** (79 sur 453 avant).

182 (f) : close par 183 (c), rien n'est refait ici.

## 1. Ce qui change

| point | avant | maintenant |
|---|---|---|
| la Poussée (182 a) | 40 S au plus versés au cœur en six secondes ; ils nourrissaient tout le corps | un chemin, une cellule tous les quatre tics, quinze au plus, 0,75 S la cellule. Rien n'est pris d'avance : chaque cellule se paie quand elle naît |
| son chemin | | il part d'une cellule qui tient au cœur, évite les murs, les corps, les plaies, et toute cellule qui touche une rivale (191 b). Si on le coupe, il se refait |
| son refus (182 b, 197 b) | trésor vide, sinon toujours acceptée | elle se refuse, sans rien payer, si le bout du chemin ne gagne pas trois cellules par le passage ouvert, celui que ni un mur ni le corps d'une rivale ne ferme. Dans l'ordre : ton bras y est déjà, il est coupé de ton cœur, une plaie, une rivale, un mur |
| Azur (182 d) | l'ancienne règle | la même règle que le joueur ; elle n'annonce une Poussée que si elle a un chemin |
| l'aperçu (182 c) | un prix | les cellules du chemin une par une, « 4 cellules, 3 S », par le calcul de la règle ; ou ce qui bouche, et quoi faire |
| pendant six secondes | « 30 S » sur l'épingle | le chemin se remplit : « 3 cellules sur 4 » |
| la bande du téléphone et la feuille | la bande de l'aperçu couvrait l'épingle à 1400 et 823 | la vue monte : l'épingle et le bout du chemin restent visibles |
| le cœur, Premier contact et Le dédale (191 a) | affamé, il partait seul ; « Ton cœur part dans 2 pouls » | il reste. Le mot n'existe plus là. `coeurFixe` est à 1 dans `contact.json` et `dedale.json` |
| ses pas ordonnés (197 a) | gratuits s'il a faim, sauf là où il est fixe ; le prix revenait dès qu'il mangeait | l'ordre donné à un cœur affamé est gratuit jusqu'au bout. L'ordre donné à un cœur nourri se paie ; ses pas redeviennent gratuits si la faim le prend en route |
| l'écran | « rapproche-le du flocon », une fois par lieu | « Ton cœur a faim ici : rapproche-le du flocon, c'est gratuit ». La bulle revient à une autre faim, une minute après au plus tôt. [Cœur] armé, l'endroit est marqué : « Ton cœur ici · gratuit ». La feuille dit « 21 pas · gratuit · 34 s », sans prix |
| la fenêtre plus haute que large (197 e) | le disque prenait toute la largeur : à 823 × 966, la feuille et [Confirmer] tombaient sous l'écran, et la barre d'ordres couvrait la pause et le zoom | le disque laisse la place des boutons, de la feuille et de la barre ; la bande de l'aperçu remonte s'il en manque encore |
| `npm run verifier` (197 e) | il écrivait sous des noms fixes de /tmp ; deux lancés ensemble se lisaient l'un l'autre | un dossier à lui, effacé à la sortie, réussie ou non ; `docs.mjs` de même |

Azur garde sa marche. Le raid de Carmin garde l'ancienne Poussée. Le champ 54 de la trame porte le chemin en cours et celui de l'aperçu : 240 octets, 79·N + 18 488 en tout.
Les anciennes parties enregistrées gardent la Poussée et la marche du cœur de leur jour.

## 2. Les bornes (191 d), au banc distant

| total de 200 graines, 1 à 200 | borne | base | la Poussée seule | la Poussée et le cœur | **rendue (197 a et b)** | par paires contre la base |
|---|---|---|---|---|---|---|
| vivres | 120 au moins | 173 | 172 | 167 | **167** | + 7 − 13, p = 0,26 |
| trancher | 100 au moins | 107 | 111 | 113 | **112** | + 35 − 30, p = 0,62 |
| assaut | 100 au moins | 121 | 134 | 127 | **124** | + 46 − 43, p = 0,83 |
| attendre3 | 50 au plus | 33 | 35 | 35 | **38** | + 18 − 13, p = 0,47 |
| attendre | 20 au plus | 1 | 5 | 3 | **3** | p = 0,63 |
| écran, 1 à 80 | 68 au moins | 74 | 76 | 74 | **75** | + 4 − 3, p = 1 |
| écran, 1 à 20 | 19 au moins | 19 | 19 | 18 | **19** | |
| J2-38, 1 à 10 | 10 | 10 | 10 | 10 | **10** | |

Le refus de 197 (b) ne coûte rien à l'assaut : 124 avec, 125 sans, + 30 − 31, p = 1.
Hors borne, sur des graines jamais lues : écran 201 à 280, 66 à la base, 67 avant 197, 64 avec 197 (a) seule ; J2-38 201 à 240, 32 à la base, 33 avant 197, 30 à la règle rendue (+ 1 − 3).
**Un joueur qui suit toutes les propositions de l'écran** (plan « ordres », 160 graines) : 136 parties gagnées à la base, 128 avant 197 (+ 4 − 12, p = 0,077), 131 avec 197 (a) seule. 197 (d) : la suite se juge à T2b-2.

Le coût (192 a), tic en mêlée, `cout-melee.mjs`, graines 1 à 3, 21 essais : **1,022 fois la base** (de 0,974 à 1,064 ; 0,992 avant 197). Borne 1,10 sur la médiane, tenue. La moyenne monte plus, de 1,03 à 1,07 selon la graine (cause non cherchée ; peut-être le jugement, aux tics où Azur choisit ses ordres).

| 180-1, plan « l'assaut », passage ouvert, Poussées payées | combien | après 6 s | après 12 s | après 24 s | après 48 s |
|---|---|---|---|---|---|
| graines 1 à 40, celles de la décision | 29 | + 5 | + 4 | + 1 | 0 |
| graines 201 à 240, neuves | 47 | + 4 | + 1 | 0 | 0 |
| ensemble | 76 | + 5 | + 2 | 0 | 0 |
| graines 241 à 320, jamais lues, **la règle rendue** | 30 | + 6,5 | **+ 5, tenue** | + 2 | 0 |
| les mêmes, sans le refus de 197 (b) | 87 | + 2 | + 1 | 0 | 0 |

Les trois premières lignes sont d'avant 197. Pourquoi elles manquaient la borne, sur les 47 de 201 à 240 : 17 gardent leur avance à 12 s. 20 ne l'ont jamais eue, treize n'ont pas bougé d'une cellule vers l'épingle : le chemin va tout droit jusqu'au flanc d'Azur, et le passage ouvert fait un grand tour. 10 l'ont eue et la perdent :
cinq sont rattrapées par l'Appel ordinaire, les autres sont coupées ou usées.
**197 (b) refuse les premières avant de les payer.** Il en part trois fois moins (30 au lieu de 87 par le passage ouvert, et aucune des 83 qui partaient par un passage fermé) ; 19 des 30 ont trois cellules d'avance ou plus à 12 s. À 48 s, il n'en reste rien : une Poussée donne une avance, pas un bras.
La sonde de 180-1 compte des pas ; la règle compte 5 la cellule droite et 7 la diagonale, et demande 15. La sonde n'a pas changé.

Relevés : `releves/t2b1a-plans.jsonl`, `t2b1a-ecran.jsonl`, `t2b1a-j2-38.jsonl`, `t2b1a-j2-38-neuves.jsonl`, `t2b1a-ordres.jsonl`, `t2b1a-180.jsonl`. `tests/sondes-t2b1a.test.mjs` les relit et compare ces nombres.

## 3. Les autres lieux (191 a), vingt graines, il marche seul puis il reste

| lieu | il marche seul | il reste | livré |
|---|---|---|---|
| Le détour | déjà fixe depuis S1-2a2 | | rien à changer |
| Le dédale | 20 sur 20 ; joueur sans plan, avancement 0,279 | 20 sur 20 ; 0,382 (+ 13 − 5) | **il reste** |
| Carmin | avancement 0,714, un cœur mort ; sans citerne 0,727, aucun mort ; sans plan 0,471 | 0,707, deux morts ; 0,703, trois morts ; 0,506 | **il marche** : les cœurs y meurent plus, et [Cœur] n'y est pas ouvert |

`tools/sondes/coeur-acte2-191.mjs`, `releves/191-coeur-acte2.jsonl`.

## 4. Ce que la mesure a contredit

- **« Qui ne coûte alors rien » (191 a) n'est vrai que des premiers pas.** La décision 164 (g) rend le prix dès que le cœur n'a plus faim, et un cœur qui part mange en route. Premier contact, graine 2, tic 1 400 : 21 pas, 38 S à payer, le Trésor descend à 0,8 S.
  197 (a) l'a rendu vrai : un ordre vaut le prix annoncé quand on le donne. Le même Trésor est à 15 S à l'arrivée. Le pas garde le rythme de la faim, un par pouls, puis un par seconde dès que le cœur a mangé.
- **180-1 ne tenait que sur les graines qui l'avaient fait écrire**, jusqu'au refus de 197 (b).
- **« 8 S au plus » (182 a) : quinze cellules à 0,75 S font 11,25 S.** Le Trésor gonflé en donne 22 en 88 tics.
- **Une Poussée ne renforce plus un contact ni une Morsure**, et ne sauve pas un pont tenu : « ton bras y est déjà ». Les textes qui le conseillaient (le contact, les raids de Carmin, les parades) sont changés. Mesurée, cette parade ne sauvait rien (`docs/v2/j3/parade-raid.md`).
- **L'automate de l'écran n'avait jamais envoyé son cœur** : sa vue remplissait la cible du cœur avec 0. Avec cet automate faux, l'écran rendait 20 sur 20 et 77 sur 80. Ce sont les parties où le cœur part vraiment qui en perdent.
- **Le cœur du plan « vivres » ne finit plus au front d'Azur**, où elle le mangeait (graine 10, tic 3 893) : il y allait seul. Le joueur peut encore l'y envoyer.
- **Un [D'abord] sur une autre épingle n'arrête plus une Poussée** ; l'alerte rouge de 190 (d) devient la ligne du refus, avec ses mots.

## 5. Deux variantes mesurées : R livrée, D écartée

- **R : l'ordre donné à un cœur affamé est gratuit jusqu'au bout. Livrée par 197 (a).** Seule, avant 197 (b) : écran 1 à 20 à 19, 74 sur 80, 64 aux graines 201 à 280 ; J2-38 10 sur 10 ; plan « ordres » 131 contre 128 (+ 3 − 0). L'essai de 164 (g) cite sa forme d'avant.
- **D : la Poussée vise par le passage ouvert, autour des rivales.** Plus de Poussées payées (97 au lieu de 76), pas plus d'avance : + 2 aux graines 1 à 40, + 1 aux neuves. Écartée. Branche `essais/t2b1a-dvoie`.

## 6. Vu sur la vraie page

Premier contact, graine 2, à 1400 × 966, 823 × 707 et 390 × 844 : la bulle du cœur affamé, [Cœur] armé, l'aperçu, la marche, l'arrivée ; une Poussée dans un passage ouvert, son aperçu, son chemin qui se remplit ; une Poussée refusée devant une plaie
(« Elle n'y poussera rien : une plaie l'arrête encore 0:31. Attends, ou appelle d'un autre côté. »). Les captures ne sont pas au dépôt. Deux défauts en sont sortis, corrigés : la promesse « gratuit », et la bande qui couvrait l'épingle.
Après 197 : la bulle, la marque et la feuille disent « gratuit » à 823 × 707 ; [Confirmer] et la barre sont dans la fenêtre à 823 × 966 et à 390 × 640. À 823 × 966, la base a le même défaut : même mise en page, la bande de 959 à 1 055 px.
À 823 et au téléphone, la bulle du cœur attend son tour derrière la première rencontre d'Azur.

## 7. Essais et mutations

- Neufs : `poussee-chemin`, `poussee-ecran`, `coeur-ordre-191`, `sondes-t2b1a`, vus échouer avant leur code.
- Après 197 : `fenetre-197` (chaque hauteur de 600 à 1 100 px, aux largeurs 390, 823 et 1400, dans cinq lieux) et `verifier-197` ; quatre essais de plus dans `poussee-chemin`, un dans `deplacer-coeur`.
- `tools/sondes/mutations-t2b1a.mjs` : **70 mutations, 70 prises** (`releves/t2b1a-mutations.jsonl`). P14, P16, P21 et C14 survivaient d'abord : quatre essais ajoutés. Après 197, rejouées et prises aussi : s2a3 P9 et G5 à G7, s2f B1 et B2, s2c2 V2. Les anciennes dont le code a bougé sont rejouées et prises : s2i D2 à D8 et F2, s2f Q1 et Q2, s2c3 P24, s2a3 G6 et G7, s2a2 D5 et D7, 160 L1, 163a E3, e1 T2, 164 D3.
- **Essais d'avant changés : chacun cite sa forme d'avant et la décision.** Aucun n'est sauté ni affaibli. Six raisons :
  la trame a un champ de plus (`trame*`, `lecteur-trame*`, `lentilles-j2`, `observer-acte2`) ; la Poussée fait son chemin et peut se refuser (`poussee`, `accus-flux`, `matiere-acte1`, `front-commun`, `refus-s1`, `tenir-s1`, `alleles-acte2`, `lame-155`, `verif-carmin`) ;
  son écran (`neuf-190`, `gestes-s1`, `ecran-s1`, `hud-j2`, `textes-j2`) ; le cœur ne part plus seul, ou ses pas sont gratuits (`coeur-155`, `coeur-ordonne-186`, `duree-coeur-186`, `deplacer-coeur`, `cloture-189`, `mots-164`, `reunion-186`, `propositions-s2c3`, `scriptes`, `expert`) ;
  la même graine donne une autre partie (`causes-184`, `gardes-164`, `plans-contact-s1`, `outils-diagnostic`, `sauvegarde-j2`, `victoires-v1`, les six journaux du J2, une partie de S1-2f remplacée ; après 197, `carnet-acte2`, `captures-s2c2`, `sondes-s2c3`, `arene-j2`, `lame-155`, `ecran-s1`, `neuf-190`, `sondes-s1`) ; les chiffres des cartes, refaits sur 240 parties (`pioche-chiffres`).

## 8. Décisions prises en route

- La distance à l'épingle compte les murs : un bras derrière un mur n'est pas « déjà là ».
- La cellule se paie quand elle naît. Une Poussée arrêtée n'a rien à rendre.
- L'écran ne conseille pas un flocon qu'une rivale approche à moins de six cellules.
- La bulle du [Cœur] revient à une autre faim ; 161 (h) disait une fois par lieu, du temps où il marchait seul.
- Le Scripté ne renvoie pas un cœur à six pas ou moins de son flocon, comme l'écran.

## 9. Ce qui reste

- Le refus par le passage ouvert se dit « Azur lui barre le passage. Mords-la ou coupe-la. » : il est plus fréquent qu'avant (279 essais sur 432 à passage fermé). Un joueur neuf dira s'il se comprend.
- À 390 px de large, sous 656 px de haut (778 au Dédale et à Carmin, qui ont une rangée de panneaux de plus), la bande de l'aperçu couvre une partie de la rangée du zoom et de la pause, tant que l'aperçu est ouvert.
- Pour T2b-4 (197 f) : sur l'épingle d'un flocon tenu, deux comptes se touchent : « 4 cellules sur 4 » (la Poussée) et « 2 cellules sur 8 » (la tenue).
- Le mot « vide » du flocon épuisé couvre le cœur posé dessus.
- L'aperçu du [Cœur] dit « effet : ton sucre ne change pas » à côté de « 38 S » : l'un parle du revenu, l'autre du Trésor. Ces mots sont d'avant ce lot.
