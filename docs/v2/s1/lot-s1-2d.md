# Tâche S1-2d du sprint S1 : la clôture de T2a (décision 189)

Branche `claude/t2a`, partie de 4ba48a18. Rien de neuf : la tâche mesure, prouve, et corrige ce qui était faux, essai d'abord. Le sixième joueur neuf jouait 4ba48a18 pendant ce
temps ; ses corrections (décision 190, tâche S1-2i) sont faites ailleurs, sur edcbd7f6.

**En bref.** Aucun défaut bloquant. Les six lieux s'ouvrent, un ordre part et vit dans chacun, la console reste vide, et une sauvegarde de la version en ligne se reprend. Suivre ce que
l'écran propose **ne change rien de mesurable** à Premier contact (175 victoires contre 173 sur 200). Six phrases fausses sont corrigées : les quatre de 189 (a), et deux trouvées en route.

**Ce qui n'est pas tenu**

- **S1-20 pour la Route, aux trois lieux** : au Détour et au Dédale elle ne change pas le score (0 % et 0,5 % d'écart), à La lampe elle fait perdre (20 victoires → 10 et 8). Déjà vrai à S1-2a1.
- **158 (d), « la dépense de S monte »** avec Relier : elle baisse (1 709,5 → 1 563 S).
- **Un cœur affamé que l'on envoie fait plus de pas** (164 g) : 4 graines sur 5, la quatrième passe de 33 à 32.
- Mesurés ailleurs et reçus tels quels : 163-6 (64 % de causes sues pour 80) et 187-1 (un Appel sur trente parties, 2,04 % pour 2).
- Non mesuré : Tenir à Carmin, dont la règle vient avec T2b.

## Au directeur

1. **Un fichier de la logique a changé : `src/logique/coupe.js`** (edcbd7f6, puis e590fe62). La portée de la Lame, écrite dans la trame à chaque tic depuis 172 (c), prenait le tiers d'un tic en mêlée.
   Elle se lit maintenant sur les cases voisines. L'état et la trame sont **identiques à l'octet, tic par tic, sur onze parties**, et vingt journaux de plus, dans les six lieux, se rejouent au bit près avant et après : les bornes de la réunion restent valables. 190 écrit
   « aucun fichier de src/logique ne change » pour S1-2i : c'est vrai de S1-2i, pas de la réunion.
2. **e590fe62 répare une faute de cette tâche.** La première forme (edcbd7f6, la base de S1-2i) désoptimisait au tic 1 200 : « J2-43 b » était rouge à la CI de 88e83fba. S1-2i doit donc prendre la
   tête de cette branche, pas edcbd7f6. La CI de 4eb4b001 ne garde que la dette connue : six échecs sur 3 860 essais.
3. **La phrase de 189 (d), « au bit près, sauf ce que 161 (k) et 188 y changent », est inexacte pour deux lieux** : au Dédale, un cœur affamé qui reçoit un ordre marche gratuitement (164 g, 165 e) ;
   à Premier contact, la conduite d'Azur change dès le tic 3 (171, 175 à 179). § 4.
4. **« Sept lieux »** : il y en a six (Éveil, Le détour, Premier contact, La lampe, Le dédale, Carmin). La campagne en liste dix, quatre n'existent pas encore.
5. **Une clause de 158 (d) n'a plus de sens** : « la dépense de S monte (le prix se voit) ». Relier évite au corps de repousser ce que le scalpel prend : la dépense baisse. § 2.

## 1. Les phrases fausses (189 a), et deux de plus

| Phrase | Avant | Maintenant | Essai vu échouer, puis code |
|---|---|---|---|
| L'aide de [Cœur] | « 2 S par pas, gratuit s'il a faim », partout | À La lampe, où un cœur ne marche jamais de lui-même : « 2 S par pas ». Ailleurs, inchangé | 07ff9253, 60481a25 |
| Une Morsure hors de portée | « Trop loin pour mordre » avant tout calcul, puis « Ton corps y arrive » | « Ton corps ne la touche pas ici : portée en calcul », puis la vraie réponse. Vu sur la page, et la réponse un dixième de seconde plus tard | 5958ebca, fd381899 |
| La même, quand elle prendrait moins que rien | restait « en calcul » pour toujours | elle répond | e93e746e, 87a3abab |
| « nord-est » | dans les textes des structures | « vers le haut à droite ». Ce module n'est lu que par les essais : aucun joueur ne voyait ce mot | f555241c, 39c6beef |
| L'essai de F21 | ne gardait plus rien depuis la réunion | le mot d'une épingle se cache plutôt que de couvrir la flèche du cœur ; F21 est prise | 21f95e2b |
| **La Menace de La lampe** (vue sur une capture) | « Le laborantin t'observe : 8 (au-delà de 6, il agit) », du début à la fin : les points du départ. Un petit corps en a 5 au relevé de 3:00, rien ne vient, et le panneau rouge dit toujours 8. Et il agit **à** 6 | « Le laborantin t'observe : 5 (dès 6, il agit) » ; au portrait « Vu : 5, agit dès 6 ». Déjà faux dans la version en ligne | bad1fc83, 14a2384d |

Les sabotages : `mutations-s2f.mjs`, série Q (13, toutes prises) ; F21, C1 à C4, M4, D6c, D6d, L4 à L7 rejouées parce que leur code a bougé, toutes prises. Deux fumées laissées rouges par S1-2g sont
réparées (a7c9d374). Reste vrai mais peu clair : au relevé, le laborantin garde la moitié de ses points et ajoute ce qu'il voit ; l'écran ne le dit pas.

## 2. Les critères (189 b)

« Cité » : mesuré à la tâche nommée, et rien de ce qui le porte n'a changé depuis. Le reste est refait sur cette branche, au banc distant (`essais/s1-2d-1`, `essais/s1-2d-2`).

| Critère | Exigé | Valeur | Verdict | Commande ou source |
|---|---|---|---|---|
| 161-1, état × geste | un essai par case, aucun ordre perdu sans un mot | tous verts | tenu | `node --test tests/gestes-s2c3.test.mjs tests/ordres-s2c3.test.mjs` |
| 161-2, la barre | 0 case bougée, ≥ 54 px, 0 panneau coupé | 0 ; 72, 56 et 56 px ; 0 | tenu, cité | lot-s1-2c3, § 4 ; `ordres-s2c1.mjs` MODE=barre |
| 161-3 et S1-18, les gestes | ≤ 3 à la souris, ≤ 4 au doigt, Route de 4 jalons ≤ 6, clavier seul possible, Tab par numéro | 52 ordres sur 52, trois tailles ; Appel 1, D'abord 2, Tenir 2, Lame, Relier et Cœur 3 ; Route de 4 : 6 | tenu, cité | lot-s1-2c2, § 4 ; lot-s1-2c3, § 4 |
| 161-4, les propositions | chaque ligne vue, 0 redite | cinq lignes, 22 parties, 0 redite | tenu, cité | `node tools/sondes/propositions-s2c3.mjs --json` |
| 161-5 et 158 (h), le joueur neuf | trois ordres au moins sans qu'on les nomme | 9 et 11 | tenu, cité | décision 190 |
| 158 (d), la borne de 20 cellules | ferme au plus un cas sur trois | 23,5 %, 2,0 %, 10,6 %, 21,4 % | tenu, cité | lot-s1-2a2, § 3 |
| 158 (d), 90 s après la jonction (164 f : le passage ouvert, et non plus la boucle fermée) | 8 sur 10 | passage : 52 sur 52 (Détour 42, Premier contact 10). La boucle, elle, n'est fermée que 24 fois sur 52 : l'ancien bras lâche | tenu | `relier-s1.mjs`, relevé `s2d-relier-tenue` |
| 158 (d), l'utilité de Relier au Détour | la coupure du flocon riche baisse d'un quart, aucune victoire perdue | 413 → 6 tics (15 baissent, 3 montent, 2 égales) ; 20 et 20 gagnées. Avec la parade : 45 → 0 | tenu | relevés `s2d-relier-sans-parade`, `s2d-relier-parade` |
| 158 (d) et 164 (f), la même : « la dépense de S monte » | monte | 1 709,5 → 1 563 S ; avec la parade 2 107,5 → 1 939,5 | **non tenu** | les mêmes |
| 158 (e), 164 (g), un cœur affamé envoyé fait plus de pas | 5 sur 5 | 9 → 17, 17 → 27, 11 → 27, **33 → 32**, 5 → 16 : 4 sur 5 | **non tenu** | relevé `s2d-coeur-affame` |
| S1-17, la Route au Dédale | ≤ 5 % plus tard, ≤ 4 Appels | 4 560 contre 4 690 tics (− 2,8 %) ; 2 Appels ; 10 et 10 gagnées | tenu | `node tools/verif-dedale.mjs --route s2d-dedale-route.jsonl s2d-dedale-complet.jsonl` |
| S1-17, les refus nommés | n sur n | 855 sur 855 | tenu, cité | `node tools/sondes/route-s1.mjs --refus 100` |
| S1-20, Route au Détour | > 5 % d'écart, aucune option la meilleure dans plus de 70 % | écart 0 % ; part 70 % (est, Route) et 55 % (ouest). Sur le tic du but : − 22,0 % et 95 %, − 16,8 % et 75 %, pour la Route | **non tenu** | `node tools/sondes/route-s1.mjs --agreger <relevé>` |
| S1-20, Route à La lampe | les mêmes | 14,2 % et 17,8 % ; sans Route la meilleure dans 85 % et 95 % ; victoires 20 → 10 et 8 | **non tenu** | la même |
| S1-20, Route au Dédale | les mêmes | 0,5 % ; part 55 % ; 20 et 20 gagnées | **non tenu** | la même |
| S1-20, Tenir à Premier contact | les mêmes | score moyen 0,648 → 0,861 (24,7 % d'écart) ; sans Tenir le meilleur dans 55 % (11 graines), avec dans 45 % ; victoires 7 → 12 | tenu | `node tools/sondes/merci-contact-v1.mjs --graines 1-20 --joueurs naif,naifTenir --json` |
| S1-20, Tenir à Carmin | les mêmes | **non mesuré** : la règle de Tenir sur une colonie va à T2b (S1-16 c) | non mesuré | |
| 163-6, les ordres non voulus et les causes sues | ≤ 10 %, ≥ 80 % | 9 % et 64 % | **non tenu** (les causes), cité | décision 190 |
| 187-1, un mot qui se trompe de remède | 0 suite de plus de 3 s, ≤ 2 % des tics | 2 suites, 2,04 % | **non tenu** de peu, cité | lot-s1-2g, § 2 |
| 186-1 à 186-4, 188-1 à 188-5 | | | reçus tels quels (189), cités | lot-s1-2f, § 3 ; lot-s1-2h, § 2 |

**S1-20 pour la Route était déjà non tenu à S1-2a1**, aux mêmes lieux et dans le même sens : rien n'a régressé. À La lampe elle nuit : sur deux parties suivies à S1-2a1, le bras arrive au
flocon avant la lampe, et il brûle. Défaut du joueur scripté devant une Route, ou leçon du lieu : rien ne le tranche encore. Au Détour, elle amène plus vite au but, mais la partie se juge à une date fixe : le score ne le voit pas.

## 3. Suivre ce que l'écran propose (189 c)

Le plan `ordres` joue comme `vivres`, et donne l'ordre que l'écran propose quand il le propose, jamais autrement. Mêmes graines, avec et sans.

| | Premier contact, graines 1 à 40 | graines 1 à 200 | Le détour, graines 1 à 20 |
|---|---|---|---|
| Gagnées, en suivant et sans | 36 et 34 | **175 et 173** | 20 et 20 |
| Gagnées par un seul des deux | 5 et 3 | 19 et 17 | 0 |
| Tic médian de la victoire | 3 270 et 3 420 | 3 240 et 3 300 | 6 290, la date du lieu |
| Écart apparié, parties gagnées des deux côtés | médiane 0 (15 plus tôt, 12 plus tard, 4 égales) | médiane 0 (68 plus tôt, 72 plus tard, 16 égales) | |
| Revenu en S, médiane | 1 132 et 1 224,5 | 1 161,5 et 1 207 | 2 107,5 et 2 310,5 |
| Flocon riche coupé, total médian | | | 250 et 370 tics |

| Ordre, Premier contact (200 graines) | Proposé dans | Suivi | Ces parties : gagnées en suivant, sans |
|---|---|---|---|
| D'abord | 200 parties, au tic médian 875 | 199 | 175 et 173 |
| Tenir | 182, au tic 1 455 | 179 ordres | 160 et 158 |
| Cœur | 4 | 3 | 1 et 3 (trop peu pour conclure) |
| Route, Relier | **jamais** | | Relier naît d'un scalpel annoncé, Route d'un Appel derrière la roche : ce lieu n'a ni l'un ni l'autre |

Au Détour : D'abord 18 parties (tic 550), Relier 20 (tic 1 800), tous suivis ; Route jamais. Aucun refus nulle part.

**La réponse.** Suivre l'écran ne nuit pas et n'aide pas. Il coûte 4 à 9 % de revenu, et le rend en coupures plus courtes au Détour, en rien de visible à Premier contact. Surtout, **il ne parle
presque qu'au début** : deux propositions par partie, D'abord neuf fois sur dix avant 1:54, Tenir neuf fois sur dix avant 3:41, et 17 sur 392 après 4:00, quand la partie médiane finit à 5:24. Il apprend les
boutons, il ne porte pas encore une stratégie : la place d'une proposition utile est au moment où Azur annonce un coup (T2b).

`node tools/sondes/plans-contact.mjs --graines 1-40 --plans ordres,vivres` ; `node tools/sondes/suivre-ecran.mjs --graines 1-20 [--sans]`, puis `--comparer <relevés>`. Relevés `s2d-ordres-contact`, `s2d-ordres-detour`.

## 4. Les lieux, la sauvegarde ancienne, les journaux (189 d)

**La vraie page**, 1400 × 966, graine 1, console vide partout :

| Lieu | Ordres partis | Vu en route |
|---|---|---|
| Éveil | Appel | |
| Le détour | Route de trois jalons | |
| Premier contact | Appel, Tenir ; Morsure hors de portée | |
| La lampe | Appel, Route ; [Cœur] armé | la Menace fausse, corrigée (§ 1) |
| Le dédale | Route de deux jalons | Entrée avec des jalons posés dit « Rien n'est visé. C pose la croix, les flèches la mènent. » : la Route s'envoie par J ou [Envoyer]. **Non corrigé** : c'est un geste |
| Carmin | Appel | la bulle « Ton Appel : ton corps pousse vers cette épingle » reste après l'arrivée. Non corrigé (bulles, S1-2i) |

**La sauvegarde de 43e914f5** se reprend à Premier contact, au Détour, à La lampe et avec une épingle vivante : même tic, même trésor, même cœur, mêmes épingles, mêmes cellules. Un ordre part ensuite. Le bouton
[Continuer] a été pressé pour de vrai. Une cinquième, en pleine mêlée au tic 2 538 : 161 cellules à toi et 92 à Azur, des deux côtés.

**Les journaux de 43e914f5 rejoués ici** (`node tools/sondes/journaux-lieux.mjs`, relevé `s2d-journaux`, joueur scripté et automate à l'écran) :

| Lieu | Parties | Premier écart | Cause prouvée | Issue changée |
|---|---|---|---|---|
| Éveil | 6 | tics 284 à 533 | 161 (k) seule : sans elle, au bit près | aucune |
| Le détour | 6 | tics 169 à 194 | 161 (k) seule | graine 2, les deux joueurs : gagné → perdu (4 490) |
| La lampe | 6 | tics 346 à 393 | 161 (k) seule | graine 2, les deux joueurs : gagné → perdu (7 199) |
| Carmin | 3 | tics 200 à 318 | 161 (k) seule | aucune |
| Le dédale | 3 | tics 1 765 à 1 820 | 161 (k) **et** le pas gratuit d'un cœur affamé (164 g) : sans les deux, au bit près | aucune, trois gagnées |
| Premier contact | 6 | tic 3 | la conduite d'Azur (171, 175 à 179) | scripté 1, écran 2 et 3 : gagné → perdu |

Un journal joue les ordres d'hier sans regarder : une partie perdue ainsi ne dit pas que le lieu est plus dur. Les bornes de parties, au banc, le disent.

**La logique depuis 006afbaa** (condition de 187 d) : `git diff --stat 006afbaa -- src/logique` donne six fichiers, 99 lignes ajoutées, 38 ôtées : `coeur.js` et la trame (186 b, état identique prouvé à S1-2f), `observateur.js`
et `odeur.js` (188 a), `coupe.js` (cette tâche, octets identiques : `node tools/sondes/etat-identique.mjs <copie d'avant> .`, relevé `s2d-identique` ; `journaux-lieux.mjs <copie de 4ba48a18> . --graines=2`,
relevé `s2d-journaux-coupe`, 20 sur 20).

## 5. Le coût (189 e)

Contre 43e914f5, à Premier contact en mêlée, 10 % de plus au plus. La scène : l'assaut des graines 1 à 3, les 600 tics où les deux corps se touchent le plus, repris par les deux versions.

| Mesure | En ligne | Ici | Rapport | Dispersion | Verdict |
|---|---|---|---|---|---|
| **Tic médian** (logique et trame, le fil de calcul) | 0,622 ms | 0,652 ms | **1,063** | de 1,034 à 1,143 sur 21 essais ; par graine 1,073, 1,069, 1,043 | tenu |
| **Image médiane** (page 1400 × 966, rendu logiciel) | 135,5 ms | 133,5 ms | **0,985** ; tour par tour 1,001 | de 0,878 à 1,051 sur 8 tours de 120 images (à 88e83fba, le même dessin) | tenu |
| Surcouche et panneaux, moyenne par image | 0,20 ms | 0,31 ms | 1,56 | de 1,05 à 2,03 | hors critère |
| Ce que la page fait de chaque trame | 0,031 ms | 0,154 ms | 5,0 | de 4,1 à 6,0 | hors critère |
| Les deux ensemble, tic et trame | 0,662 ms | 0,830 ms | 1,25 | de 1,22 à 1,32 | hors critère |

`node tools/sondes/cout-melee.mjs <copie de 43e914f5> . --graines=1-3 --essais=7` (relevé `s2d-cout`) ; l'image : `__v2.chronoImage`, deux pages ouvertes sur la même scène, à tour de rôle (relevé `s2d-images`).

- **Avant la correction, le tic était à + 39 à + 41 %.** `porteeLame` lançait une recherche par case autour du corps : 194 µs, puis 39, puis 30. L'essai compte les lectures des tables de la recherche : zéro.
- **Lu honnêtement**, le critère tient sur le tic et sur l'image, ce qu'il nomme. La page, elle, travaille cinq fois plus par trame : + 0,12 ms toutes les 100 ms, un millième du temps. Près de la moitié est `restes`
  (`ressenti.js`, le nom des restes gris, 172), presque tout le reste `arret.js`. À surveiller sur téléphone, pas à corriger avant la mise en ligne.
- Machine partagée, charge de 4 à 8 pour 4 cœurs : les deux versions jouent tic par tic à tour de rôle, dans le même processus. Un premier essai, un processus par version, se dispersait de 40 % et a été jeté.

## 6. Dix captures (189 f)

`captures/s1-2d/`, relues avec la critique visuelle et la grille d'accessibilité (WCAG 1.4.3, 1.4.11, 2.5.5). Mêlée : graine 1, tic 2 538.

| Image | Ce qui va | Ce qui ne va pas |
|---|---|---|
| `1400-contact-lame-armee` | La zone où la Lame porte suit le corps ; l'aide dit quoi faire et le prix | **Couvert** : « Peu de sucre arrive ici : ton cœur part vers ce qui te nourrit » fait 550 px et passe sur ton tronc, dans la zone à viser ; « Azur · Humeur − 10 » cache le front. **Pâle** : l'intérieur de la zone est à 1,1 pour 1 du sol, seul son trait se voit |
| `1400-contact-morsure-trop-loin` | La cause, puis deux issues | **Couvert** : l'épingle est posée sur « Ta cellule tombe dans 1 pouls contre Azur ». Deux phrases se contredisent : « Au contact : ta force -4 contre sa tenue 7 » et « ton corps ne la touche pas ici ». La feuille est aux deux tiers vide et cache le bas de la carte |
| `1400-lampe-coeur-arme` | « 2 S par pas », la Menace juste | Le relevé de 3:00 n'est pas daté |
| `1400-carmin` | L'objectif et la menace se lisent d'abord | La même nouvelle deux fois : « ton cœur part dans 1 pouls » sur la carte et en bas. **Petit** : la case « P ± 0 » est à 14 px quand le reste est à 19, et son texte touche le bord droit |
| `823-contact-melee` | Tout tient, les panneaux ne se chevauchent pas | Quatre étiquettes sur le même front ; « Première fois : ton corps pousse vers cette épingle » sous une épingle qu'« Azur lui barre » (190 d, S1-2i) |
| `823-contact-relier` | « 1 » se voit, l'aide dit la suite | **Couvert** : « Rien à relier ici » se pose sur l'étiquette du cœur |
| `823-dedale-route` | Le jalon refusé en rouge, à sa place, avec sa cause ; [Annuler] | Le panneau de droite couvre un morceau de l'anneau extérieur |
| `390-contact-melee` | Les étiquettes courtes ; la carte entière | Le trait de la bulle traverse le bouton Pause (S1-2i) ; « Ta cellule tombe dans 1 pouls contre Azur » finit au bord de l'écran |
| `390-contact-coeur-arme` | « gratuit s'il a faim », vrai ici ; les cellules permises se lisent | L'étiquette de la chute passe sur le bras où le cœur peut aller |
| `390-detour-route` | La plus claire des dix : trois jalons, un trait, deux boutons | Avant la visée, « Aucun Appel : ton corps attend » couvre ton corps et ton cœur en haut du disque |

**Aux nombres.** Texte sur son fond : de 6,5 pour 1 (« vide », la case P) à 17,8 ; 4,5 suffit. Cibles : 44 px au moins, partout. Aucun texte sous 14 px, aucun panneau coupé. Le
défaut dominant n'est ni la taille ni la pâleur : c'est **le nombre de phrases posées sur le front au moment où l'on doit y viser** (jusqu'à cinq). C'est T2b-4.

## 7. Ce qui reste faux ou obscur, et quand

**Avant la mise en ligne** : rien de plus que S1-2i. Si elle a une minute, la ligne d'Entrée au Dédale (§ 4) : « Envoyer : J ».

**Après** : les phrases qui couvrent le front et la zone de la Lame (T2b-4) ; l'intérieur de la zone, trop pâle ; « Au contact » dit d'un corps que l'on ne touche pas ici ; « ta force -4 », avec un trait court et sans que le joueur sache
ce qu'est une force négative ; la case P à l'acte II ; savoir si la Route perd à La lampe par le lieu ou par le joueur scripté ; des propositions pendant le combat.

**Non fait** : aucun lecteur d'écran écouté ; aucune carte graphique (rendu logiciel) ; Tenir à Carmin non mesuré ; les bornes de parties sont lues par le directeur.
