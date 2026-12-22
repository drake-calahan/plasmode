# Sprint S1 : seconde contre-épreuve du cahier

Seconde contre-épreuve du cahier du sprint S1 (`sprint-s1/SPEC.md`, 1 460 lignes, 40 critères), repris après
`contre-cahier.md` (renvoyé : D1 à D5, m1 à m15). Je n'ai écrit ni le cahier ni la première contre-épreuve. J'ai
d'abord vérifié, défaut par défaut, que chaque correction est dans le corps du cahier et qu'elle tient contre le code.
J'ai ensuite repris les sept points de la commande, en client exigeant.

**Verdict : renvoyé.** Les cinq défauts majeurs de la première contre-épreuve sont corrigés. Quatorze mineurs sur quinze
le sont aussi ; m7 ne l'est qu'à moitié (§ 1). Il reste cependant **un défaut majeur neuf**, né de la correction de
D5 (§ 3, N1). La voie (a) fait de Tenir le second ordre de la tranche montrée au client, et le § 1 en fait la décision
du Détour : « Tenir le bras que le scalpel vise dès son annonce ». Le code et un prototype disent que ce n'est pas une
parade :
- le scalpel prélève ses 3 cellules quoi qu'il arrive ;
- il choisit sa cible par le flux, et Tenir peut lui en offrir une ;
- la victoire du Détour tombe au même tic (6 290) avec ou sans Tenir.

Le critère qui juge Tenir en T1, S1-16 b, est rempli d'avance. Il reste aussi sept mineurs neufs, tous de cohérence (§ 4).

Méthode et sources :
- Copies jetables : `/tmp/contre2-s1` (`j3` à 0912212, la tête du jour, celle que cite le cahier) et `/tmp/contre2-s1-j4`
  (`j4` à d79a6a7). Ces copies sont retirées à la fin ; rien n'a été versé dans `j3` ni dans `j4`.
- Toutes les mesures sont **sous charge**, sous `nice -n 19`, avec deux processus lourds au plus. Charge sur une minute :
  4,34 au début, 0,89 à la fin (`uptime`).
- Pièces : `sprint-s1/contre-epreuve-2/` :
  - `tenir-scalpel.mjs`, la sonde ;
  - `veines-proto.diff`, le prototype : le facteur τDown d'une zone, la ligne même du prototype E5 de A ;
  - `ts-f1.jsonl` et `ts-f4.jsonl`, les relevés.

## 1. Les défauts de la première contre-épreuve, un à un

| Défaut | Corrigé ? | Vérification |
|---|---|---|
| D1 usure à vol d'oiseau | **oui** | § 2.4 lit le progrès sur dmin_p géodésique ou sur les cellules tenues, chacun contre son record. L'état est déclaré (`sansProgres`, `meilleureDist`, `meilleuresTenues`). L'essai de la scène à mur et celui de restauration sont au § 4.3. J'ai relu la sonde citée (`contre-epreuve/usure-cheb.mjs`) : elle mesure bien le **record** (`s.dg = Math.min(s.dg, dg)`), ce que dit le cahier. Elle ne compte pas les cellules tenues : ses chiffres sont une borne haute de l'usure, ce qui va dans le bon sens |
| D2 scalpel mal diagnostiqué | **oui** | § 2.11 et proposition 13 bis : le diagnostic est maintenant juste. `annoncerScalpel` (observateur.js l. 401 et 402) ne publie rien sans Pont ni Tronc, et `prelever` (l. 451) ne trouve alors aucune ligne. La voie (a), proposée, ne touche que l'écran (`ecranDuLieu`, hud.js l. 540). Les graines citées concordent avec `scalpel-detour.txt` : annonce au tic 1 799 aux graines 2, 4 et 5 ; au tic 3 599 aux graines 1 à 4. Ma sonde, à F = 1, redonne les mêmes annonces (`ts-f1.jsonl`) |
| D3 Poussée à vide | **oui** | La raison `'trésor vide'` (17) est gardée (commandes.js l. 36). Le seuil passe en donnée `tresorMinJoueur`, pour le joueur seul. `POUSSEE.tresorMin` = 1 existe (poussee.js l. 20 et 71), comme `cPousser` (rivale.js l. 161, carmin.js l. 120). L'ordre des refus cité (intention inconnue, aucun jeton, verrou, invalide, puis trésor vide) est celui de `pousser`, l. 61 à 71. Une ligne est ajoutée au § 6.2 |
| D4 calibre du Noir | **oui** | La victoire est écrite en entier (§ 1, § 2.18), et elle est exacte : `revele`, n 6, calcites 9 et 10, `dCalibre` 100 (noir.json l. 36) ; tenue par la règle de `tenuVivant` (8 cellules) ; `marquerCorps(monde, org, dCalibre)` (objectifs-acte2.js l. 49 et 66) ; 60 tics (objectifs-actes34.js). La sonde du calibre par dichotomie sur `marquerCorps` est implémentable : la condition `D ≥ s` est monotone en s. S1-31 dit « gagne ». La règle d'arrêt précède toute donnée |
| D5 première tranche | **en partie** | La proposition 24 offre trois voies, et propose (a) : Tenir sur le corps et sur un gisement, plus la riposte mesurée, dans T1. Le message au client dit que les organes viennent en T3 et T4. Mais la forme de Tenir que (a) montre au Détour ne change pas la partie : voir N1 |
| m1 TENU_MIN | oui | min(8 ; n) est déclaré règle neuve (regle.js l. 34 et 160, sans min). `tenuesEpingles` est un état déclaré. Un essai de restauration au tic ≡ 5 est prévu |
| m2 `delie` | oui | `delie` est inchangé (coeur.js l. 620, trame.js l. 197). L'événement neuf `rupture` est publié par `enterrer` (croissance.js l. 244, qui existe) |
| m3 second coup dans Z | oui | Le Blindage est retiré. Les deux règles du second coup sont mesurées par S1-24, avec une borne qui empêche l'immunité (pas tous les raids sauvés). Le disque est euclidien. `couperRaid` existe (carmin.js l. 569 ; + 240 et + 300, l. 64 et 65) |
| m4 noms de raisons | oui | les chaînes du code partout. Les codes 33 et 34 sont libres dans `j3` (RAISONS s'arrête à 32) et dans `j4` (aucun 33 ni 34 dans commandes.js) |
| m5 ordre des refus de `fermer` | oui | `basculer` (commandes.js l. 485) vérifie bien `sphincter` d'abord. Un nouveau mineur en sort (n4) |
| m6 riposte sans état | oui | la cible est relue à chaque décision. Le multiplicateur suit le modèle du Front commun (rivale.js l. 361 à 365) |
| m7 champ d_p | **à moitié** | § 2.1 et A13 donnent une borne fixe, 2 × portée. Mais le § 5 (l. 1288) dit encore « bornées à la portée plus dmin_p », et « 6 passes de distance par seconde » alors que le § 2.1 ne recalcule qu'aux changements d'épingle : voir n1 |
| m8 lignes dérivées | oui | les textes sont cités par constante ; les numéros de ligne cités au § 0.2 restent justes à 0912212 (intention.js l. 41, 124, 126 ; traiter.js l. 57, 98) |
| m9 règle de choix de Carmin | oui | § 4.5 (4) |
| m10 joueur inerte | oui | `JOUEURS` = ecran, naif, naifContact (merci-contact-v1.mjs l. 26) ; l'ajout est prévu, essai d'abord |
| m11 `sansRaid` | oui | VARIANTES (verif-carmin.mjs l. 172) n'a pas `sansRaid` ; l'ajout est prévu, essai d'abord |
| m12 S1-23 | oui | seuls comptent les jalons qui ouvrent un geste |
| m13 graines 4 à 6 | oui | porte de T3 sur `QUANTITE_MIN` = 90 (verif-carmin.mjs l. 108) |
| m14 écarts 9, 10 et point 6 | oui | S1-02 porte le glyphe, la flèche, la feuille et les marques ; le point 6 est mesuré en T3 et va au directeur |
| m15 casses non nommées | oui | § 6.2 : la décision 90 (a), J3-93, la Poussée et les journaux, les lecteurs de `delie`, `TENU_MIN` |

La note sur le décrément du compte de merci est reprise (§ 2.9 : « ce décrément n'est pas repris »).

## 2. Les sept points

| Point | Verdict | Où |
|---|---|---|
| (1) Réponse au client, première tranche visible | **partiel**. Les demandes « plusieurs points », « d'abord », « victoire d'Azur » et « retour au geste » se voient dès T1. Le message dit que les organes viennent en T3 et T4. Mais le second ordre de T1, Tenir, n'a au Détour aucun effet mesurable sur l'issue, et il peut attirer le scalpel | N1 |
| (2) Règles exactes, déterministes, implémentables | **oui, sauf N1 et quatre mineurs**. Les noms cités existent tous à 0912212 et à d79a6a7 : `calculerAttrait`, `masqueDescente` (appels.js l. 51, veines.js l. 50), `VERROU_JETON`, `verifierIntentions` (l. 369), `evaluerMercis`, `assiegee`, `MERCI` (traiter.js l. 39), `enterrer`, `basculer`, `tauxPerteCiterne`, `PART_MORDUE`, `FU_CITERNE`, `sortAnnonce`, `ecranDuLieu`, `candidatRaid`, `marquerCorps`, `tenuVivant`, champs 9, 26, 38 et 41 avec les tailles citées, la taille de trame 78·N + 17 448 | N1, n2, n4, n5 |
| (3) Critères mesurables et non triviaux | **non pour S1-16 b** : sa clause de victoire est déjà remplie sans Tenir. Deux mineurs : S1-15 mesure sur 10 graines un seuil donné sur 20 ; S1-10 contient une clause tautologique | N1, n3, n6 |
| (4) Victoires gagnables, preuve ou plan | **tenu**. Azur est prouvée (naïf 10 sur 10, rejoué par la première contre-épreuve) ; la riposte est mesurée avant adoption. Carmin a un plan, une porte et une règle d'arrêt. Le noir a un plan qui vise enfin le calibre, avec sa sonde, ses leviers ordonnés et son arrêt avant toute donnée. Une incohérence de seuils entre S1-11 et S1-15 reste | n7 |
| (5) Bornes et originalité | **tenu** : 1 460 lignes ; 40 critères (`grep -c '^\*\*S1-[0-9][0-9]'`), sans doublon ; aucun nom de jeu existant ; aucun nom de personne (« le client » partout) | — |
| (6) Écarts graves de ressenti.md | **tenu**. Les dix ont un lot et un critère : 1 (S1-11, S1-02) ; 2 (S1-02, S1-05) ; 3 (S1-02) ; 4 (13 bis, S1-03, S1-21) ; 5 (S1-03) ; 6 (S1-06) ; 7 (S1-23, S1-33) ; 8 (S1-01, S1-02) ; 9 et 10 (S1-02, S1-07). Les points 5 et 6 du § 6 sont en dette ou en mesure T3. Pour l'écart 8, le diagnostic de la logique est à reprendre (n5) | n5 |
| (7) Casses nommées | **tenu** au § 6.2. Une casse de plus suit N1 : S1-20 (fourche de Tenir au Détour) ne peut pas passer sur la métrique de victoire, qui est fixée par la donnée | N1 |

## 3. Défaut majeur

### N1. Tenir au Détour ne pare pas le scalpel, et le critère qui le juge en T1 est rempli d'avance

**Où.**
- § 1, ligne du Détour : « Tenir le bras que le scalpel vise dès son annonce ».
- Proposition 24, voie (a) : Tenir entre dans T1 et donne « le second ordre dès Le détour ».
- § 4.3, « Montrer au client » : « un bras tenu au Détour ».
- S1-16 (b), avancé en T1 : « minimum médian ≥ 2 fois celui sans Tenir … **et 10 victoires sur 10** ».

**Le code.**
- `prelever` (observateur.js l. 451 à 471) retire les cellules de la zone annoncée qui sont encore au joueur, 3 au Détour
  (`"cellules": 3`, detour.json l. 16), sans lire ni D ni les veines. Tenir (τDown × 4) n'y change donc rien.
- `annoncerScalpel` (l. 402 à 445) choisit la structure dont `sSomme` est le plus grand. `sSomme` est la somme de |Qm|
  sur ses arêtes (l. 334 à 353) : **le flux**. Garder les veines d'un bras garde son flux. Tenir peut donc désigner la
  cible au lieu de l'en détourner, et garder vivante une structure qui, sans Tenir, n'aurait pas été une cible.
- L'objectif du Détour est `relie`, gisement 3, prélèvements [3599, 5399], durée 900 (detour.json l. 15). La victoire du
  Scripté tombe au tic **6 290** dans les 30 parties d'E5 (`proto-a/res/e5-f1`, `e5-f4`, `e5-f10` : F = 1, 4 et 10) : le
  tic de victoire est fixé par la donnée.

**Mesure** (`contre-epreuve-2/tenir-scalpel.mjs`, prototype `veines-proto.diff`, sous charge). La commande :

```
PROTO_F=1|4 nice -n 19 node proto/tenir-scalpel.mjs 1 10
```

Le Scripté du Détour joue. À chaque événement `annonce` du scalpel, on pose un disque euclidien de rayon 6 à τDown × 4,
centré sur la puce annoncée (`cx`, `cy`), jusqu'à la fin. C'est le geste exact que le § 1 promet. Aucun jeton n'est pris.

| | F = 1 (sans Tenir) | F = 4 (Tenir dès l'annonce) |
|---|---|---|
| Prélèvements | 17, de 3 cellules (un de 2) | **18, tous de 3 cellules** |
| Cellules déliées dans les 600 tics après chaque prélèvement, somme des 10 graines | 967 | 815 |
| Graines où Tenir fait mieux, moins de 10 % d'écart, ou pire | — | mieux 3 (graines 2, 4, 10) ; égal 3 (graines 3, 7, 8) ; **pire 4** (graines 1, 5, 6, 9) |
| Victoires, et leur tic | 10 sur 10, tic 6 290 | 10 sur 10, tic 6 290 |
| Cellules finales, médiane | 343 | 333,5 |

- **Graine 5.** Sans Tenir, il n'y a pas d'annonce au tic 3 599 : aucune structure n'est vivante. Avec Tenir, une
  annonce tombe au tic 3 599, puis un second prélèvement, et 91 cellules sont déliées après lui.
- **Graines 2, 6, 8, 9 et 10.** La cible du second scalpel change, par exemple (48, 26) → (43, 55) à la graine 6.
- Dans les deux cas, Tenir déplace le coup au lieu de le parer.

**Conséquence.**
- La tranche montrée au client offre un ordre dont l'effet sur l'issue, au lieu même où il s'ouvre, n'existe pas. L'effet
  sur les pertes est un tirage : 3 graines mieux, 4 pire. Le client demandait une stratégie et une variété qui comptent.
- S1-16 b ne peut pas échouer sur sa clause de victoire : 10 sur 10 sans Tenir, au même tic. Sa clause de conductance
  mesure le mécanisme, pas la décision.
- S1-20 (T2) jugera Tenir au Détour sur la « métrique du lieu ». Si c'est la victoire, elle ne peut pas bouger de 5 % :
  le tic est fixé par la donnée. Le cahier ne le dit pas.
- A le savait : sa table (§ 3, Le détour) écrit « la parade demande deux Prendre, à mesurer (C9) », et E5 note
  « 10 sur 10 gagnées dans chaque cas ». Le cahier a gardé la promesse et laissé tomber la réserve.

**Attendu.**
1. Retirer du § 1 et du message au client la promesse « Tenir le bras que le scalpel vise dès son annonce ». Ne la
   remettre que sur une mesure, ma sonde rejouée par le lot sur la règle codée.
2. Nommer pour Tenir au Détour une métrique qui puisse échouer, par exemple les cellules déliées après chaque
   prélèvement. Donner à S1-16 b un seuil sur elle, en remplacement de « 10 victoires sur 10 ». Ou bien dire, au directeur,
   que Le détour n'est pas le lieu où Tenir compte.
3. Porter au directeur le choix du lieu qui ouvre Tenir en T1. Ma proposition : Premier contact, où la riposte d'Azur
   (proposition 11) donne à « Tenir le gisement » un enjeu mesurable par S1-15. Il faut alors y avancer la ligne Tenir de
   S1-20 : le naïf avec et sans Tenir sous la riposte, 10 graines. La notion `tenir` passe du Détour à Premier contact
   (donnée de `notions.json`, J3-60).
4. Dire au § 6.2 que S1-20 au Détour ne peut pas se juger sur le tic de victoire.

## 4. Défauts mineurs

| # | Où | Constat | Attendu |
|---|---|---|---|
| n1 | § 5, l. 1288 | « bornées à la portée plus dmin_p » et « 6 passes de distance par seconde » contredisent le § 2.1 et A13 : borne fixe de 2 × portée, recalcul aux seuls changements d'épingle. Reste de m7 | aligner la ligne du risque sur le § 2.1 |
| n2 | § 2.1 contre § 2.7 | § 2.1 : le type 6 n'attire que « sur un gisement ou une colonie **non encore couverts** ». § 2.7 : sur un gisement à soi, il attire jusqu'à la tenue, « puis **garde** l'attrait à portée de la cible ». Deux règles pour la même épingle, dans une pièce de T1 | une seule phrase, la même aux deux endroits, et l'essai qui la tranche |
| n3 | S1-15 | la mesure dit « `merci-contact-v1`, graines 1 à 10 », le seuil dit « le Scripté sans coupe … ≥ 16 graines sur 20 ». Ni l'outil ni les graines ne vont avec cette ligne | nommer la commande de la ligne J2-41 (Scripté, graines 1 à 20) |
| n4 | § 2.13 | l'ordre des refus commence par « la notion d'après l'organe du site », avant `'organisme inconnu'`. Pour savoir si le site est « une Citerne active de l'organisme », il faut l'organisme | lire l'organe du site par son numéro seul (table des sites), ou valider l'organisme avant la notion, et le dire |
| n5 | § 2.15, « Cran sous verrou » | « Si elle ne le publie pas aujourd'hui… » : elle le publie déjà. `regler` refuse `'verrou'` (commandes.js l. 255) sous `VERROU_REGLAGE`. L'écart 8 de ressenti.md (aucun refus vu) est donc à l'écran : soit la commande n'est pas soumise, soit le refus du champ 17 n'est pas montré | écrire le diagnostic juste ; l'essai porte sur l'écran (le refus montré à l'image qui suit), pas sur la logique |
| n6 | S1-10 | « au Dédale, aucune épingle usée que le Scripté fasse progresser par le chemin » est vrai par construction : une épingle n'est usée que si elle ne progresse pas | garder le seuil des 5 % et l'essai de la scène à mur ; remplacer la clause par « épingles usées au Dédale, Scripté : au plus k sur 86 », avec k publié |
| n7 | S1-11 contre S1-15 | sous la voie (a), les deux critères sont en T1. S1-11 veut le naïf à ≥ 7 mercis sur 10, S1-15 à 5 à 8 victoires sur 10, et A5 adopte la riposte de 5 à 8. Une riposte qui donne 5 ou 6 est adoptée par A5 et fait échouer S1-11. Le cahier ne dit pas si S1-11 se mesure avec la riposte ou sans | S1-11 sans la riposte (le siège seul), S1-15 avec ; ou une seule fenêtre, la même partout |

## 5. Ce qui tient, et doit rester

- Les corrections de D1 à D4. Elles sont justes contre le code, et le cahier est plus honnête qu'avant : diagnostic du
  scalpel, Poussée par donnée de joueur, victoire du Noir en entier.
- La base A, le service relatif et « d'abord ». C'est la seule réponse mesurée au « on pose 2 objectifs et on attend ».
- Le siège sans brèche, avec la riposte mesurée avant adoption.
- Les règles d'arrêt : Carmin (porte des graines 4 à 6, puis règle de choix) et Le noir (calibre). Aucune donnée ne
  change sans le directeur.
- La voie (a) de la proposition 24 **dans son principe** : la tranche montrée doit porter un second ordre. N1 ne
  demande que de le montrer là où il compte.

## 6. Au directeur

1. N1 est à corriger dans le cahier avant la décision sur les propositions 8 et 24. La correction ne demande aucune règle
   neuve. Ma proposition : ouvrir Tenir à Premier contact en T1, sous la riposte, et ne rien promettre au Détour sans
   mesure. Mesure : `contre-epreuve-2/ts-f1.jsonl` et `ts-f4.jsonl`.
2. Les mineurs n1 à n7 se corrigent dans le texte, sans mesure neuve, sauf n6 : le Scripté publie un compte.
3. Les propositions 2 à 7, 9 à 23 et 23 bis ne dépendent pas de N1.

Pièces de cette contre-épreuve (dans `sprint-s1/contre-epreuve-2/`) : `tenir-scalpel.mjs`, `veines-proto.diff`,
`ts-f1.jsonl`, `ts-f4.jsonl`.
