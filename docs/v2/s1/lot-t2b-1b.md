# Lot T2b-1b : viser, Route, recoudre, rentrer un bras (décisions 190, 191 c, 192 c et 199 f, cahier du J3, § 0.72 à § 0.74 et § 0.81)

Le joueur : « toujours les même soucis en rouge des "bras qui partent" sans contrôle de ma part, en orange plus de contrôle ».
La Poussée et le cœur sont dans `lot-t2b-1a.md`. Ici : le doigt près d'Azur, la fin d'une Route, la croix d'une rupture, le bras qui ne sert plus.

**Verdict. Une borne manque d'une partie : l'écran gagne 18 fois sur 20 aux graines 1 à 20, la borne est 19.** La base 17d5ec11 rend la même chose, aux mêmes graines (2 et 16).
La décision 197, reçue depuis avec T2b-3, remonte la base et la rendue à 19 : borne tenue (§ 12).
Toutes les autres bornes de 191 (d) sont tenues, et aucun plan ne perd par paires.
Les cinq points sont livrés. Le cinquième, rentrer un bras, marche mais ne fait jamais gagner (§ 7).

## 1. Ce qui change

| point | avant | maintenant |
|---|---|---|
| 1. viser près d'Azur | un reste gris d'Azur prenait le doigt, même posé sur un flocon | sur un flocon, une odeur ou une tache, le reste gris cède : l'Appel part. Une cellule vive garde la Morsure. Azur à ta merci s'ouvre par tout ce qui est à elle, gris compris |
| 2. la question de La lampe | la Route y perdait, sans cause sûre | la cause est mesurée (§ 4). Rien ne change dans la règle |
| 3. une Route finie sur une odeur | elle s'arrêtait à côté du flocon qui venait de se montrer, et rendait l'Appel sans un mot | son dernier jalon va au flocon et le tient. L'écran le dit au flocon et au carnet |
| 3. deux Routes vers la même odeur (199 f) | | elles vont toutes les deux au flocon ; la première arrivée le tient |
| 3. ce que l'écran propose | « La roche allonge le chemin : trace-le toi-même », comme une stratégie | « La Route est un Appel qui passe par où tu veux » |
| 4. la croix d'une rupture | un Appel y envoyait un seul bras | toucher la croix ouvre une feuille : le passage tracé, ses cellules, son prix, [Relier] et [Appel ici]. Un glisser pose le passage. S'il ne peut pas, l'Appel part et l'écran dit pourquoi |
| 4. un Relier devant une plaie | il s'usait pendant que la plaie se fermait, et tombait avant | il attend la plaie sans s'user |
| 5. un bras qui ne mène à rien | [Rétracter] ne se trouvait que sur 6 branches mortes sur 92 | le toucher ouvre sa feuille, [Rétracter] le rentre jusqu'à la fourche, par le bout. L'aperçu montre les cellules et ce qu'elles rendent |
| [D'abord] sur la tête d'une Route encore en attente | « Un mur : aucun chemin par là », si la cellule sous la tête était un mur | la tête touchée est celle qu'on voit, à chaque jalon |

Rien ne se rétracte seul. Aucun champ neuf dans la trame. `poussee.js`, le prix du cœur, le panneau du gain et la carte de fin ne sont pas touchés. `intention.js` l'est (la fin d'une Route, l'attente devant une plaie) ; `pointes.js` non.

## 2. Les bornes, contre 17d5ec11, au banc distant (tête 183a311a)

| 200 graines, 1 à 200 | borne | base | rendue | par paires |
|---|---|---|---|---|
| vivres | 120 au moins | 167 | **168** | + 3 − 2, p = 1 |
| trancher | 100 au moins | 113 | **116** | + 3 − 0, p = 0,25 |
| assaut | 100 au moins | 127 | **124** | + 1 − 4, p = 0,38 |
| attendre3 | 50 au plus | 35 | **35** | + 0 − 0 |
| attendre | 20 au plus | 3 | **3** | + 0 − 0 |
| écran, 1 à 80 | 68 au moins | 74 | **74** | + 1 − 1, p = 1 |
| écran, 1 à 20 | 19 au moins | 18 | **18, manquée** | mêmes graines perdues, 2 et 16 |
| J2-38, 1 à 10 | 10 | 10 | **10** | |

Relevé : `releves/t2b1b-bornes.jsonl` ; `tests/sondes-s1.test.mjs` le relit et compare ces nombres.

Le coût (192 a), tic en mêlée, `cout-melee.mjs`, graines 1 à 3, 21 essais : **0,999 fois la base** (de 0,980 à 1,041). Borne 1,10, tenue. Mesuré sur 815f1997 ; ce qui a changé depuis ne tourne qu'au tic où un flocon se montre.

163-6, un ordre non voulu sur dix au plus, vraie page, 600 points et 600 glissers : aux points touchés, 3 Appels non voulus sur 600 à 1400 (4 avant), 9 sur 600 à 390 (5 avant), soit 1,5 %. **Tenue.**

## 3. La zone de chaque geste

Une cellule fait 7,98 px à 1400 × 966, 5,79 px à 823 × 707, 3,51 px à 390 × 844.

| geste | 1400 | 823 | 390 |
|---|---|---|---|
| une cellule vive d'Azur, à la souris | 2,25 cellules, 18 px | 2,25, 13 px | 2,25, 8 px |
| la même, au doigt | 2,25, 18 px | 2,92, 17 px | 4,49, 16 px |
| un reste gris, sur un flocon, une odeur ou une tache | 0 : il cède | 0 | 0 |
| un reste gris, ailleurs | comme une cellule vive | | |
| autour du cercle d'un flocon, à la souris | 0,38, 3 px | 0,52, 3 px | 0,85, 3 px |
| la même, au doigt | 1,75, 14 px | 2,42, 14 px | 3,99, 14 px |
| la croix d'une rupture | 12 px à la souris, 14 px au doigt | 9 px, 14 px | 9 px, 14 px |
| un bras qui ne mène à rien, un toucher | 1,25 cellule, 10 px | 1,25, 7 px | 1,25, 4 px |

Les trois ordres ratés du sixième joueur neuf touchaient un reste gris ; la cellule vive la plus proche était à 7, 9 et 24 cellules. Les trois donnent maintenant l'Appel.

Les deux erreurs, sur les vues des parties jouées, en pour cent de gestes qui font ce qu'on voulait (1400, 823, 390) :

| on voulait | où | glisser, avant | glisser, après | toucher, avant | toucher, après |
|---|---|---|---|---|---|
| un Appel | un flocon près d'un reste gris | 62, 50, 30 | **99, 99, 99** | 4, 6, 7 | **99, 99, 98** |
| un Appel | une odeur près d'un reste gris | 7, 7, 0 | **100, 100, 96** | 7, 7, 0 | **100, 100, 96** |
| un Appel | un flocon, plus loin | 100, 95, 53 | **100, 100, 100** | 84, 47, 21 | **100, 100, 100** |
| un Appel | une odeur, plus loin | 95, 81, 55 | 100, 100, 95 | 95, 81, 55 | 100, 100, 95 |
| un Appel | un flocon, à 2,25 à 4,5 cellules d'une cellule vive | 100, 83, 56 | 100, 89, 61 | 58, 19, 11 | 61, 28, 17 |
| une Morsure | le milieu d'un fil vif | | pareil | | pareil |
| une Morsure | le bord d'un corps vif, sur un flocon | 59, 66, 73 | 58, 63, 69 | 97, 96, 96 | 94, 91, 93 |

La Morsure voulue perd au plus quatre points au glisser et cinq au toucher, seulement au bord d'Azur et sur un flocon. Une zone plus petite autour des cellules vives (1,25 cellule) a été essayée et écartée : elle ôtait 21 à 50 % des Morsures voulues.

## 4. La question de La lampe (192 c)

**L'hypothèse du directeur est démentie pour l'essentiel : ce n'est ni la lampe qui brûle ni la règle de Route, c'est le chemin par le flocon de l'est, qui étire le corps en un fil ; le fil se rompt, et la part coupée se fait un second cœur loin du garde-manger que la victoire demande.
La même Route au même tic, droit devant ou par le garde-manger, gagne 20 sur 20 ; celle de l'est aussi si elle part après la lampe, et ne plus retenir ses Appels ne rend que deux parties.**

| variante, 20 graines | gagnées | parties où le corps est coupé |
|---|---|---|
| sans Route | 20 | 0 |
| Route par l'est, la règle d'avant | 16 | 20 |
| la même, ses Appels libres | 18 | 19 |
| Route par l'est, puis par le sud | 15 | 17 |
| Route par l'est, partie après la lampe | 20 | 0 |
| Route par le garde-manger, à l'ouest | 20 | 0 |
| Route droit devant | 20 | 0 |

Les onze défaites ont toutes une part coupée qui s'est fait un second cœur. Relevé : `releves/t2b1b-lampe.jsonl`.

## 5. Une Route tenue change-t-elle un lieu (S1-20) ? Non

| lieu, 20 graines | l'ordre | gagnées | score | tic médian où le but est tenu |
|---|---|---|---|---|
| Le détour | sans Route | 20 | 1,0016 | 1 870 |
| | Route par l'est, par l'ouest | 20, 20 | 1,0016 | 1 480, 1 690 |
| Le dédale | sans Route | 20 | 1,2248 | 4 015 |
| | la Route | 20 | 1,2269 | 3 885 |
| La lampe | sans Route | 20 | 1,3578 | 4 345 |
| | Route par l'est, puis par le sud | 16, 15 | 1,2658, 1,2284 | 3 130, 2 870 |
| | Route droit devant | 20 | 1,3769 | 4 360 |

Une Route tient le but plus tôt et n'y gagne rien ; à La lampe, un mauvais chemin fait perdre. Rejoué avec la règle finale : les mêmes parties, une par une. Relevés : `releves/t2b1b-fourche-*.jsonl`.

L'écran ne la propose donc plus comme une stratégie (192 c). Deux joueurs neufs l'avaient tracée jusqu'à une odeur :
- Le détour, graine 31 : la Route ne tenait jamais le flocon en 3 600 tics ; elle le tient au tic 2 051.
- Le détour, graine 41 (199 f) : ses gestes rejoués sur la vraie page. Avant, les trois Appels étaient rendus vers le tic 2 310 et rien n'était tenu au tic 2 630. Maintenant la Route de droite tient le flocon riche au tic 2 600, sans un geste de plus (`captures/t2b1b/1400-detour41-route-tient.jpg`).

La première version de ce lot ne corrigeait que la graine 31. À 41, il avait tracé deux Routes : la plus lointaine prenait le flocon et l'autre s'arrêtait à côté. L'essai de cette règle a montré un second défaut, au Dédale surtout, où deux odeurs se recouvrent sur 58 graines sur 60 :
une Route déjà finie sur un flocon connu le quittait quand le flocon voisin se montrait. Corrigé aussi.

## 6. Recoudre, 31 croix jouées, 600 tics

| | l'écran d'avant, rien | un Appel sur la croix | [Relier] à la croix |
|---|---|---|---|
| Premier contact | 0 joint sur 8 | 2 | **6** |
| Le détour | 1 sur 13 | 12 | **13** |
| La lampe | 0 sur 10 | 6 | **7** |

Tic médian où les bras se joignent : 354, 337 et 48 pour [Relier] ; 342, 335 et 109 pour l'Appel. Aucun refus. Sans l'attente devant une plaie, le Relier du Détour tombait avant qu'elle se ferme (2 joints sur 7 à 300 tics, 7 sur 7 avec). Relevé : `releves/t2b1b-couture.jsonl`.

## 7. Rentrer un bras, 20 graines par lieu

| | Premier contact | Le détour | La lampe |
|---|---|---|---|
| gagnées, le bras laissé | 20 | 20 | 20 |
| gagnées, le bras rentré | 19 | 20 | 20 |
| plus vite, moins vite | 4, 13 | 0, 0 | 10, 9 |
| le corps, après 3 pouls | − 5,1 S | − 5,1 S | − 7,4 S |
| le corps, après 12 pouls | − 2,1 S | − 0,5 S | − 5,5 S |
| le Trésor, après 12 pouls | 0 | 0 | + 0,7 S |

**Rentrer un bras ne fait jamais gagner et coûte quelques S.** Même si tout le sucre revenait au corps (recyclage à 1, relevé `t2b1b-branche-r1.jsonl`), il resterait à − 0,4, − 0,2 et − 5,3 S après 12 pouls : le levier n'est pas la part rendue.
Il est gardé parce que 191 (c) le demande et que le sixième joueur neuf l'a essayé. L'écran ne le conseille jamais, et la feuille dit ce qui arrive sinon : « Laissé, il s'amincit seul, le plus souvent » (56 bras laissés sur 58 plus minces après 12 pouls).
Mesuré sur 815f1997 ; ce qui a changé depuis ne touche que les Routes et la tête d'une Route en attente.

## 8. Ce que la mesure a contredit

- **« Ce qui revient au Trésor » (point 5) est faux** : ce qu'un bras rend va au corps, presque rien au Trésor. L'aperçu dit « 26 cellules rendent 11 S en 3 pouls », sans nommer le Trésor.
- **L'hypothèse sur La lampe** (§ 4).
- **« L'Appel n'envoie qu'un bras et le trou reste »** est vrai à Premier contact, faux au Détour : l'Appel y recoud 12 trous sur 13. D'où [Appel ici] à côté de [Relier].
- **« Un seul ordre par flocon »**, règle de la première version de ce lot, est fausse pour les Routes (§ 5).
- **La branche morte cherchée à vol d'oiseau** prenait pour mort un bras qui contourne un mur vers son épingle. Elle se cherche en chemin.
- **Un bras rentré d'un coup se rompait** : « Rompu ici », et 21 S perdus au sol. Il part maintenant par le bout.

## 9. Les phrases neuves

- « La Route est un Appel qui passe par où tu veux »
- « L'odeur menait ici : ta Route finit à ce flocon » ; « L'odeur que suivait ta Route s'est montrée : elle finit maintenant à ce flocon. »
- « Relier : 3 cellules à pousser, 1 Appel » ; « Tes deux bras poussent l'un vers l'autre ; sur une plaie fraîche, ils attendent. » ; « Le passage tient tant que cet Appel y reste. »
- « Un seul bras ici : rien à relier. Ton Appel y va. » ; pour un mur, une plaie ou une rivale, la cause de Relier, puis « Ton Appel y va seul. »
- « Ce bras ne mène à rien : 26 cellules » ; « Au bout, ni flocon à manger, ni Appel, ni cœur. Rétracté, il rend une part de sa matière à ton corps. Laissé, il s'amincit seul, le plus souvent. »
- « 26 cellules rendent 11 S en 3 pouls » ; « Rien à rétracter ici : ce bras te sert, ou il se rétracte déjà. »

## 10. Les essais

Neufs : `viser-t2b1b` (9), `route-odeur-t2b1b` (10), `ecran-t2b1b` (3), `couture-t2b1b` (9), `branche-t2b1b` (17). Chacun a été vu rouge avant son code.
Changés, leur forme d'avant citée sur place : `aides/touchers-j2.mjs` (J2-55), `ecran-s1f` (154 f), `aides/viser-163.mjs`, `propositions-s2c3` ; `relier-s1` et `sondes-s1` complétés. Aucun sauté ni affaibli.
Mutations : 107 sur 107 prises (129 sur 129 après la réunion, § 12), `releves/t2b1b-mutations.jsonl`. Motifs d'avant suivis dans `mutations-163a`, `-s2a2` et `-s2c3`, rejoués et pris.
Joué sur la vraie page à 1400, 823 et 390, console vide. Captures : `captures/t2b1b/`.

## 11. Ce qui reste

- Une Poussée pouvait encore partir d'une cellule qui se rétracte : corrigé à la réunion (§ 12).
- **Les bras qui partent tout seuls sont peu touchés par ce lot.** Il donne des ordres qui vont où on les met ; la pousse vers la nourriture sans ordre est au lot T2b-1c.
- Près d'une cellule vive d'Azur et sur le sol nu, la feuille s'ouvre encore au lieu de poser l'Appel (Premier contact, graine 41, 6:23 : elle était à 16 px, une cellule et demie). C'est voulu : [Appel ici] y est. Le septième joueur neuf ne l'a pas vue pendant 8 s ; à revoir si un autre joueur la rate.
- Au doigt, à 390, un flocon à moins de 4,5 cellules d'une cellule vive reste difficile à toucher (17 % d'Appels, 11 % avant). La feuille d'Azur offre alors [Appel ici] ; le glisser y va 61 fois sur 100 ; grossir la carte resserre la zone.

## 12. La seconde réunion : T2b-1b reçoit T2b-3 (décision 201, § 0.83)

Reçue à 49fa833c, puis à 1e662e39 (rapport, relevés et un essai ; aucun code du jeu), le même arbre que v2 à 00388ea7. Base commune : 17d5ec11. T2b-3 porte T2b-1a, la ligne du gain et la carte de fin. Champs de trame : coups 54, comptes 55, cheminsPoussee 56 ; aucun ajouté.

**Ce qui a heurté.** Du texte dans `rendre.js`, `fantome.js`, `ressenti.js`, `hud.js`, `trame.md` et `taches.md`. Du sens, quatre fois :

| | avant | maintenant |
|---|---|---|
| un bras rétracté et la ligne du gain | « Ton corps maigrit : − 20 cellules », et « cellules qui maigrissent : 3 S, vers le bas à gauche », trois pouls après [Rétracter] (Le détour, graine 31) | « Ta branche se rétracte », sans nombre ; pas de lieu de maigreur tant qu'elle se rétracte |
| un bras rétracté et l'aperçu | ses cellules pouvaient compter comme « sauvées » | jamais |
| une Poussée et un bras qui se rétracte | elle partait du bras, et ses cellules partaient avec lui | elle part du reste du corps ; si le bras seul y mène, « Elle n'y poussera rien : le bras qui y mène se rétracte. Attends qu'il soit parti. » (refus 41) |
| le second cœur recousu | « Second cœur fondu : − 15 S » au panneau, « ton second cœur a rendu son sucre au premier » en bas, sur le même écran | « Ton corps est recousu : ton second cœur a fondu dans le premier. » ; à sa naissance, « elle te rendra ce que ton Trésor peut tenir » |

Le livre du monde compte une seule fois ce qu'un bras rétracté brûle, 0,2 fois son tissu ; rien ne se rompt ni ne se délie.
Vu sur la vraie page, corrigé aussi : à une cellule d'un bras mort, le sol de son flocon vide posait un Appel sur ce flocon vide ; il ouvre maintenant la feuille du bras.

**Les bornes, contre `claude/t2b-3`** à 00388ea7 (relevé de T2b-3 fait à 86a410d9 ; ni la logique ni les automates n'ont changé entre les deux), au banc distant. Tout est joué sur 649af86e ; les plans et J2-38 sont rejoués sur aacbc1ce, les 1 010 parties sont les mêmes ; l'automate `ecran` ne passe par aucun des deux fichiers changés entre les deux (`controle.js`, `textes/ressenti.js`) :

| 200 graines, 1 à 200 | borne | `claude/t2b-3` | réunie | par paires |
|---|---|---|---|---|
| vivres | 120 au moins | 167 | **168** | + 3 − 2, p = 1 |
| trancher | 100 au moins | 112 | **115** | + 3 − 0, p = 0,25 |
| assaut | 100 au moins | 124 | **123** | + 3 − 4, p = 1 |
| attendre3 | 50 au plus | 38 | **38** | + 0 − 0 |
| attendre | 20 au plus | 3 | **3** | + 0 − 0 |
| écran, 1 à 80 | 68 au moins | 75 | **75** | + 1 − 1, p = 1 |
| écran, 1 à 20 | 19 au moins | 19 | **19** | même graine perdue, 10 |
| J2-38, 1 à 10 | 10 | 10 | **10** | |

Toutes tenues. La borne de l'écran manquée au § 2 remonte à 19, comme prévu, avec la décision 197 de T2b-1a.

Relevé : `releves/t2b1b-reunion-bornes.jsonl` ; `tests/sondes-s1.test.mjs` le relit.

Tic en mêlée contre 49fa833c, graines 1 à 3, 21 essais : **1,020 fois** (0,966 à 1,078), borne 1,10, tenue ; 0,983, 1,045 et 1,026 par graine. Avec la lecture de la trame : 1,006. Mesuré sur 649af86e, la logique n'a pas bougé depuis. Relevé : `releves/t2b1b-reunion-tic.jsonl`.

**La vraie page**, Premier contact, graine 42 du septième joueur, à 1400 et 823, dans la même partie : Poussée vers une épingle (6 cellules, 5 S), croix touchée puis [Relier] (3 cellules, le corps recousu en moins de 30 s), bras mort rentré (18 cellules), cœur envoyé à 12 pas. Console vide aux deux tailles. Captures : `1400-reunion-coeur-envoye.jpg`, `823-reunion-recousu.jpg`.

Essais neufs : `reunion-t2b1b` (5), trois dans `poussee-chemin`, un dans `branche-t2b1b`, une phrase dans `poussee-ecran`, chacun vu rouge. Changés, leur forme d'avant citée : `commandes`, `trame-j2` et `trame-format` (le refus 41 s'ajoute). Mutations du lot : 129 sur 129 prises, toutes rejouées sur aacbc1ce, `releves/t2b1b-mutations.jsonl`.

Reste : l'écran grise encore [Poussée] par « ton bras y est déjà » quand seul un bras qui se rétracte est près de l'épingle, la trame ne disant pas quelles cellules se rétractent. Le gain dit « branche », la feuille dit « bras » : mots laissés à T2b-3.
