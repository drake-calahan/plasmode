# Lot L3 du J3, tâche 5 : Carmin, défauts, règles et équilibre (décision 145 a à e)

Décision 145 du cahier du J3 (§ 0.32), points (a), (b), (c), (d) puis (e) ; suite 21 (décision 146) : L3-5 vient avant
L3-6 (la vérification sur les graines 11 à 30, non faite ici) et avant I5-carmin-b (l'écran, 145 h, non fait ici). Base :
`j3` = 239f5c9. Toutes les durées sont **sous charge** (4 cœurs partagés avec la file du J4, `nice -n 19`, deux processus
lourds au plus) ; aucune mesure de coût.

**En bref.**
- (a) fait : `remplacer` visant l'épingle d'une Morsure se traite comme `leverEpingle`. La graine 26 du complet se joue
  jusqu'au tic 7 200 (perdue, 41,13 P).
- (b) fait : Carmin a 4 jetons (registre J3-84) ; `raid.jetons` 3 et `raids.desRonde` 3 inchangés. Sur les graines 1 à
  10, la part des décisions de Carmin qui échouent sur les jetons passe de 99,25 % à 97,83 % ; **0 raid** avant comme
  après. Le raid reste sous 3 parties sur 10 : `desRonde` revient au directeur. Mesure de plus : aux 70 vérifications où
  le raid est candidat, son utilité est négative (au plus −58,6, contre une médiane de ≈ 47 pour le meilleur candidat).
- (c) fait : la co-extraction d'une colonie est bornée par r·K/4 (code, essais, modele.md § 3.16). Graine 3 : C2
  survit à la ronde 4 sous deux preneurs.
- (d) fait : la sonde de topologie dit que la branche déliée porte C1 et toute la Citerne ; le corps du cœur porte C2.
  Le pont d'une cellule meurt de maigreur, sans commande du joueur. La cause est une règle (entretien) combinée aux
  données (Déplacer le cœur fermé à Carmin), pas le jeu du Scripté : au directeur, aucune étape ajoutée.
- (e) mesuré, **aucune variante ne tient J3-64**. c1, b1, b2 et c2, puis c1 + b1 et c1 + b2 : 0 victoire sur 10 pour
  chacune. Le meilleur stock est 99,45 P (c1 + b2, graine 2). Le levier a (seuil) ne peut pas descendre sous 90 P
  (`QUANTITE_MIN`), et les graines 4, 5 et 6 finissent sous 17,5 P dans toutes les variantes. Arrêt propre ici ; au
  directeur. b2 et c2 sont des constantes de code ; je les ai mesurées dans des copies jetables, sans les verser au dépôt.

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 239f5c9)

| Commit | Contenu |
|---|---|
| 935b4fc | (a) essais seuls, vus échouer : tests/morsure.test.mjs (deux essais neufs ; TypeError « Cannot set properties of undefined (setting 'etat') », intention.js:164 ; puis « attendu 1 lu 3 ») ; verif-carmin (7), la graine 26, même TypeError au tic 4 560 |
| a8cc5d3 | (a) code : intention.js, `remplacerEpingle` (jeton de la Morsure, cause remise à 0, verrou de 60 tics, cible gardée) ; modele.md, ligne de `remplacer` |
| 307ea15 | (b) essais seuls, vus échouer : verif-carmin (8) (attendu 4, lu 3) ; J3-60 (1) et (8) de Carmin refondus (forme d'avant citée : 3 jetons) |
| aab47db | (b) fumée seule de tools/sondes/raids-carmin-l35.mjs, vue échouer (module absent) |
| 7bce56d | (b) outil : tools/sondes/raids-carmin-l35.mjs (bilan des raids de Carmin sur une plage de graines, sur carmin-l33) |
| 7950437 | (b) essai seul, vu échouer : une rivale de l'acte II a de 3 à 6 jetons |
| 22168af | (b) données : carmin.json `rivales[0].jetons` 3 → 4 ; charger.js (3 à 6 jetons) ; recalages.md (ligne « 145 b (directeur) ») ; relevés raids-carmin-l3-5-avant.json et -apres.json |
| 782b859 | (c) essais seuls, vus échouer : tests/co-extraction.test.mjs (« second 4.000000000000005 », attendu 0,5 puis 2,5) ; verif-carmin (9) (« tic 5520 : joueur 4,000…, Carmin 0,711 ») |
| df0476e | (c) code : retenue.js et transport.js (`debuterRetenue`, `preneursRetenue`, borne dans `plafonnerRetenue`) |
| 6d52e7f | (c) modele.md § 3.16 : la règle de co-extraction |
| d259782 | (d) fumée seule de la sonde délié, vue échouer (« Cannot find module ») |
| 1af6e48 | (d) tools/sondes/delie-carmin-l35.mjs ; relevé docs/v2/j3/delie-carmin-l3-5.json |
| 5e89c1d | (e) essais seuls, vus échouer : politique-carmin (11) et (12) (`PART_CITERNE` indéfini, options inconnues) |
| 110743c | (e) code : options `secondeCiterne` (c1) et `pillerSeul` (b1) du Scripté |
| fd67792 | (e) essai seul, vu échouer : verif-carmin (10) (« expected 'scripte' ») |
| 3d693c7 | (e) outil : variantes c1, b1, b1SansCiterne, c1b1 de tools/verif-carmin.mjs |
| 36927d0 | (e) relevé docs/v2/j3/verif-carmin-l3-5.jsonl (60 parties) |
| 7ac5041 | refonte : motif P5 de tools/sondes/mutations-l32.mjs (citerne() compte les Citernes vivantes) ; forme d'avant citée |
| a954438 | refonte : les deux essais J3-90 de Carmin à la graine 1 (comptes changés par (b)) ; formes d'avant citées |
| 0ec561f | refonte : les deux fumées m1 de carmin-l33 (graine 10 → 3 ; aléatoire 15 → naïf 9) ; formes d'avant citées |
| (ce commit) | ce rapport ; relevé docs/v2/j3/verif-carmin-l3-5-b2c2.jsonl (b2, c2, c1 + b2) ; taches.md, budget.md, criteres.json et .md |

Méthode : chaque essai neuf a été commis seul après l'avoir vu échouer (sortie citée ci-dessus), puis le code dans un
commit à part. Les refontes citent leur ancienne forme en commentaire ; aucun essai n'a été sauté, affaibli sans
citation, renommé sans citation ni retiré.

### 1.2 (a) Remplacer sur l'épingle d'une Morsure

`remplacerEpingle` (src/logique/intention.js) : quand l'épingle remplacée est celle d'une Morsure, le jeton visé est le
jeton immobilisé de la Morsure (`jetonMorsure`). Sa cause est remise à 0 et il est verrouillé 60 tics, cible gardée,
comme `leverEpingle`. Avant, le code cherchait un jeton de la cible et plantait quand il n'y en avait pas. La graine 26
du Scripté complet finit au tic 7 200 : perdue, stockInsuffisant, 41,13 P, 111 cellules, empreinte 141 046 442, deux
raids. C'est la mesure de la contre-épreuve de L3-3. Une ligne à modele.md.

### 1.3 (b) Carmin à 4 jetons

- Donnée : `src/logique/lieux/carmin.json`, `rivales[0].jetons` 4. La ligne est au registre des recalages (J3-84, « 145
  b (directeur) »). Le chargeur admet de 3 à 6 jetons pour une rivale de l'acte II (avant : exactement ceux de l'acte).
- `raid.jetons` (3) et `raids.desRonde` (3) ne changent pas.
- La sonde `tools/sondes/raids-carmin-l35.mjs` (sur `sonder` de carmin-l33) publie la part des décisions de rivale qui
  échouent sur les jetons et les raids annoncés. Commande : `nice -n 19 node tools/sondes/raids-carmin-l35.mjs
  --graines=1-10 --json`.

| Graines 1 à 10, complet | Décisions | Échec sur les jetons | Part | Raisons | Raids annoncés | Parties avec raid |
|---|---|---|---|---|---|---|
| avant (3 jetons) | 3 600 | 3 573 | 99,25 % | candidat 21, aucunPontIsole 6 | 0 | 0 sur 10 |
| après (4 jetons) | 3 600 | 3 522 | 97,83 % | candidat 70, aucunPontIsole 4, coteOuEpingle 4 | 0 | 0 sur 10 |

Relevés : docs/v2/j3/raids-carmin-l3-5-avant.json et -apres.json.

**Pourquoi 0 raid avec 70 candidats.** Mesuré par `nice -n 19 node tools/sondes/carmin-l33.mjs --graine=<g>
--variante=complet --json`, graines 1 à 10 (sous charge, non versé) :
- le raid est candidat aux graines 2, 3, 4, 5 et 7 (17, 6, 12, 29 et 6 vérifications) ;
- jamais aux graines 1, 6, 8, 9 et 10, où toutes les vérifications échouent sur les jetons sauf une (graine 6,
  aucunPontIsole) ;
- à chaque vérification candidate, son utilité est négative : la plus haute par graine vaut −62,7, −72,3, −66,6, −64,3
  et −58,6 ;
- le meilleur candidat (un Appel d'étendue, genre 2 ; un Appel de flair, genre 3, à la graine 4) a une utilité médiane
  de 46,7 à 47,9 ;
- `meilleur` vaut 0 partout : le raid n'est jamais choisi.

Les jetons ne sont donc plus le seul obstacle : quand ils suffisent, le raid perd au choix. Les empreintes finales de la
sonde sont celles de verif-carmin (graine 2 : 144 456 481, comme le relevé verif-carmin-l3-5.jsonl).

### 1.4 (c) Co-extraction bornée par r·K/4

Règle (modele.md § 3.16) :
- Les preneurs d'une colonie sont les organismes qui y ont une cellule reliée au début du tic (`debuterRetenue`, appelée
  par `transporter()` avant le premier organisme servi ; un masque de bits par colonie, `T.preneursRetenue`).
- Ils se rangent par numéro d'organisme. Le premier garde la permise de son cran, même sous Piller : J3-05 (3), un
  preneur seul tue encore la colonie.
- Chaque suivant reçoit min(permise de son cran, r·K/4 − permises des crans de ceux qui le précèdent), au moins 0. Avec
  K = 120 et r = 0,15, r·K/4 = 4,5 P par pouls.
- Le rang ne dépend pas de l'ordre de service du transport, qui tourne d'un tic à l'autre.

Essais : tests/co-extraction.test.mjs (5 essais : deux preneurs aux crans 1 et 2, Piller, le preneur seul, la matière
exacte) et verif-carmin (9) (graine 3 : C2 survit à la ronde 4 sous deux preneurs, et la somme des prises reste sous la
borne). Le code passe les essais de la Retenue (co-extraction, retenue, retenue-apercu, retenue-azur : 23 sur 23).

### 1.5 (d) Le corps délié (graines 8 et 10)

Sonde : `nice -n 19 node tools/sondes/delie-carmin-l35.mjs --graine=8|10 [--suivre=54,50] [--json]`. Relevé :
docs/v2/j3/delie-carmin-l3-5.json.

| Graine | Délié au tic | Cellules déliées | Branche déliée | Corps du cœur |
|---|---|---|---|---|
| 8 | 5 899 (second délié à 6 789, 64 cellules) | 104 | C1 (13 cellules), toute la Citerne (10 cellules), stock 41,62 P | C2 (13 cellules), stock 36,63 P |
| 10 | 5 719 | 112 | C1 (13), toute la Citerne (8), stock 40,92 P | C2 (13), stock 36,74 P |

Ce qui s'est passé :
- Le lien entre les deux corps était un pont d'une seule cellule, en (54, 50), sans gisement, sur une ligne diagonale
  d'une cellule de large entre l'amas de C1 et le cœur.
- Aucune commande du joueur dans les 600 tics d'avant le délié.
- Histoire de (54, 50), dans les deux graines :
  - la cellule naît vers le tic 1 800 ;
  - son volume de veine monte jusqu'à 23 (g10) et 26,4 (g8) vers le tic 2 400, avec m ≈ 0,85 ;
  - puis le volume tombe sous 1 et m décroît : 0,43 au tic 3 299, 0,17 à 4 499, 0,098 à 5 399, 0,081 à 5 699 ;
  - elle meurt quand m passe sous mMort = 0,08 (`releverMorts`).
- La Citerne, près de C1, garde le P de C1 : le tronc ne porte plus de flux et s'atrophie selon la règle d'entretien.
- Le champ 15 (structures) ne signale plus rien près du col après le tic 3 659. Avant, il montrait le tronc et le pont
  n° 3 en (47, 43).

Lecture :
- Le Scripté ne commande rien dans la fenêtre. Les deux étapes qu'offre la décision ne sont pas disponibles :
  - Déplacer le cœur est fermé à Carmin, car `deplacerCoeur` manque aux notions du lieu (donnée de lieu) ;
  - un Appel de renfort sur la branche ne garde pas le tronc : l'épaisseur (champ 2) n'est pas à l'écran, et l'Appel
    sert les gisements, pas les veines sans flux.
- La cause est la règle d'entretien, avec la place de la Citerne côté C1 et le compte du stock sur le seul corps du
  cœur (`stockCompte`). Elle vient au directeur (§ 6, D4).
- Même sans coupure, la somme des deux corps vaut ≈ 77,7 P (g8) et 78,2 P (g10), sous 100 : le délié n'explique pas seul
  la perte de ces graines.

### 1.6 (e) Les variantes

Options du Scripté (politique-carmin.js, éteintes par défaut : le Scripté joue comme avant) :
- c1, `secondeCiterne` : la Citerne sort si deux Citernes vivent, ou si une seule vit et que la part du stock de P en
  Citerne (`partCiterne`, champ 36 sur tissu organe, champ 37) est d'au moins 0,39 (`PART_CITERNE`). Sinon, le Scripté
  voue le premier site mûr qui offre la Citerne, sans condition de distance ni d'heure ; jamais une troisième. Les champs
  36 et 37 ne sont lus que sous l'option (`LU_SECONDE_CITERNE`). C'est une étape du Scripté (§ 3.1), adoptée par la
  décision.
- b1, `pillerSeul` : le cran 2 (Piller) sur une colonie tenue sans cellule de Carmin dans son disque (`seulSur` :
  dx² + dy² ≤ r²). « Sous la borne de (c) » : un preneur seul est le premier preneur, il garde la permise de son cran,
  sans plafond sous Piller (§ 6, D5).
- b2 (permise du cran 1 de 4 à 5 P par pouls) et c2 (Citerne de C × 4 à C × 6) ne sont pas des données de lieu : ce sont
  `CRANS_POULS` (src/logique/retenue.js) et `FACTEUR_C_CITERNE` (src/logique/organes/organes.js), des constantes de code
  communes à tous les lieux. Les verser au dépôt demande de les faire données de lieu, une plomberie de règle que la
  décision ne nomme pas (§ 6, D6). Je les ai mesurées dans des copies jetables (`git worktree add --detach`), la
  constante changée d'une ligne, rien de commis.

Résultats au § 2.

## 2. Table des variantes (graines 1 à 10, après (a) à (d))

Règle de choix (145 e) : la variante doit tenir J3-64 (le complet gagne au moins 9 sur 10 à 100 P) et la nécessité de
J3-71 (`sansCiterne` perd au moins 9 sur 10, et 1,1 × son meilleur stock reste sous 100). Stocks : `stockFin`, le stock
compté au tic 7 200 (P). Toutes les parties sont perdues par stockInsuffisant ; 0 raid dans les 110 parties.

| Variante | Complet : victoires | Stocks finaux du complet, graines 1 à 10 | Meilleur | `sansCiterne` de la même règle : victoires, meilleur, 1,1 × | Tient ? |
|---|---|---|---|---|---|
| base (après a à d) | 0 sur 10 | 72,2 78,4 79,5 0,3 12,3 0,1 77,4 36,6 78,8 36,7 | 79,54 | 0 sur 10 ; 73,61 ; 80,97 | non (J3-64) |
| c1 | 0 sur 10 | 75,8 78,4 82,8 0,3 12,2 0,1 70,8 82,0 81,8 81,2 | 82,81 | c1 sans Citerne = sansCiterne : 0 ; 73,61 ; 80,97 | non (J3-64) |
| b1 | 0 sur 10 | 24,0 7,2 54,2 38,9 22,8 10,4 8,7 8,9 7,4 60,5 | 60,54 | b1SansCiterne : 0 ; 41,39 ; 45,53 | non (J3-64) |
| b2 (copie) | 0 sur 10 | 56,8 96,4 77,5 12,0 14,5 0,3 97,9 71,7 69,2 50,2 | 97,87 | 0 ; 91,83 ; **101,01** | non (J3-64 et J3-71) |
| c2 (copie) | 0 sur 10 | 33,0 83,5 85,7 0,6 12,6 8,7 80,5 36,8 82,3 79,7 | 85,66 | 0 ; 73,61 ; 80,97 (identique à la base) | non (J3-64) |
| c1 + b1 | 0 sur 10 | 30,5 7,2 46,2 30,2 26,1 0,1 15,6 17,5 18,2 56,8 | 56,75 | b1SansCiterne : 0 ; 41,39 ; 45,53 | non (J3-64) |
| c1 + b2 (copie) | 0 sur 10 | 63,2 99,4 80,5 8,1 17,4 0,3 90,3 80,9 80,1 70,7 | 99,45 | sansCiterne de b2 : 0 ; 91,83 ; **101,01** | non (J3-64 et J3-71) |

Commandes :
- base, c1, b1, b1SansCiterne, c1b1 (relevé versé, docs/v2/j3/verif-carmin-l3-5.jsonl) : `nice -n 19 node
  tools/verif-carmin.mjs --variante <complet|sansCiterne|c1|b1|b1SansCiterne|c1b1> --graines 1-10 --sortie <f>.jsonl`.
- b2, c1 + b2 : dans une copie jetable de 0ec561f, `src/logique/retenue.js` l. 38 `CRANS_POULS = Object.freeze([2, 5,
  Infinity])`, puis la même commande avec `--variante complet`, `sansCiterne` et `c1`.
- c2 : dans une copie jetable de 0ec561f, `src/logique/organes/organes.js` l. 34 `FACTEUR_C_CITERNE = 6`, puis
  `--variante complet` et `sansCiterne`.
- Relevé versé des trois : docs/v2/j3/verif-carmin-l3-5-b2c2.jsonl. 50 lignes ; chaque ligne porte `mesure` (b2, c1+b2,
  c2) et `copie` (la constante changée).
- Verdict de la base : `node tools/verif-carmin.mjs --verdict docs/v2/j3/verif-carmin-l3-5.jsonl` rend `passe:
  false`, manque J3-64 : victoires 0 sur 10, sEtoile 54,42, partCiterne 0,244, raids 0.

Ce que montre la table :
- **Aucune variante ni combinaison ne tient J3-64.** La meilleure, c1 + b2, gagne 0 sur 10. Sa graine 2 finit à
  99,45 P.
- **b2 casse la nécessité de J3-71.** Avec la permise du cran 1 à 5 P, `sansCiterne` atteint 91,83 P, et 1,1 × 91,83 =
  101,01 ≥ 100.
- **Les graines 4, 5 et 6 s'effondrent dans toutes les variantes**, à 17,4 P au plus. Au complet de base :
  - le stock culmine à 36,8, 42,1 et 35,5 P vers le milieu de la partie, puis tombe ;
  - le corps finit à 103, 40 et 40 cellules ;
  - C2 n'est jamais récoltée : la colonie finit à 120, 120 et 117 ;
  - le Scripté répète l'Appel 131, 100 et 39 fois.
  Je n'ai pas cherché plus loin la cause (hors du périmètre de 145 e).
- **Le levier a (seuil) ne sauve rien.** `tools/verif-carmin.mjs` borne le seuil à 90 P au moins (`QUANTITE_MIN` : « au-
  dessus de 1,1 × 80,8 = 89 P, levier 1 »). À 90 P, la meilleure variante (c1 + b2) gagnerait au plus 2 graines sur 10 (2
  et 7, si leurs colonies tiennent 60). Avec les graines 4 à 6 sous 17,5 P, aucun seuil au-dessus de 17,4 P ne donne 9
  sur 10, et sous ce seuil `sansCiterne` gagnerait aussi.
- **Le plateau.** Dans les graines qui ne s'effondrent pas, le complet de base plafonne vers 77 à 80 P, `sansCiterne`
  vers 73 P. La Citerne n'ajoute que 2,5 à 6,1 P (graines 1, 2, 3, 7, 9) ; c2 en ajoute au plus 6,2 de plus (85,7, graine 3) ; b2
  en ajoute ≈ 20 (97,9, graine 7).

La règle de choix ne retient donc rien : aucune variante n'est versée comme règle. J3-64 manque toujours ; arrêt propre au
point (e), au directeur (§ 6, D7).

## 3. Critères

| Critère | État après L3-5 | Preuve |
|---|---|---|
| 145 (a) : la graine 26 du complet se joue jusqu'au bout | tient | verif-carmin (7) ; perdue au tic 7 200, 41,13 P |
| 145 (b) : 4 jetons, raid à 3, avant/après publié | fait ; 0 raid sur 10 parties (sous le seuil de 3) | raids-carmin-l3-5-avant.json et -apres.json ; verif-carmin (8) ; J3-60 (1) et (8) |
| 145 (c) : co-extraction bornée, C2 survit à la ronde 4 à la graine 3 | tient | tests/co-extraction.test.mjs ; verif-carmin (9) |
| 145 (d) : sonde de topologie aux graines 8 et 10 | fait ; cause : une règle, au directeur | delie-carmin-l3-5.json ; fumée de la sonde |
| 145 (e) : c1, b1, b2, c2 mesurées, puis c1 + b1 et c1 + b2 | mesurées ; aucune ne tient | § 2 ; verif-carmin-l3-5.jsonl et verif-carmin-l3-5-b2c2.jsonl |
| J3-64 (complet ≥ 9 sur 10 à 100 P) | échoue : 0 sur 10 dans chaque variante | § 2 |
| J3-71 (Carmin) | tient à la lettre pour la base, c1, c2, b1 (sansCiterne 0 sur 10 ; 1,1 × 73,61 = 80,97 < 100) ; casse sous b2 (101,01) ; nécessité non montrée (145 f) | § 2 |

Registre : docs/v2/j3/criteres.json, lignes J3-64 et J3-71, complétées (« lot L3, tâche 5 ») ; criteres.md rendu par
`node tools/verif-j3.mjs --criteres-md`.

## 4. Écarts

- **E1, b2 et c2 mesurées hors du dépôt.** La décision dit « une variante de données passe par le registre J3-84 ». b2
  et c2 ne sont pas des données de lieu, mais des constantes de code (`CRANS_POULS`, `FACTEUR_C_CITERNE`), communes à
  tous les lieux, lues aussi par l'aperçu de la Retenue et par la trame (RE_PLAFOND). Je ne les ai pas changées dans
  `j3` : une copie jetable par variante, le relevé versé avec sa commande. Aucune ne tient : rien n'est à verser.
- **E2, la sonde de (b).** La décision nomme « la sonde carmin-l33 ». Le bilan sur une plage de graines est un outil neuf,
  `raids-carmin-l35.mjs`, qui joue `sonder` de carmin-l33 graine par graine (fumée dans tests/outils-diagnostic).
- **E3, prémisse de (c).** Après (b) seul, C2 survivait déjà à la ronde 4 à la graine 3. L'essai verif-carmin (9) a donc
  été vu échouer sur la borne de la somme (« tic 5520 : joueur 4,000…, Carmin 0,711 »), pas sur la mort de C2.
- **E4, refontes d'essais nées de (b).** Quatre essais existants ont changé de comptes avec 4 jetons. Chacun est refondu
  et cite sa forme d'avant.
  - J3-90, graine 1 : 38 décisions avant, 24 après ; le seuil passe de 30 à 20. L'exception D2 se relit : 110 tics
    (premier 659, dernier 7 199) au lieu de 98 (659, 6 479). Le titre change en conséquence.
  - Fumée « 3 jetons libres » de carmin-l33 : à la graine 10, plus aucun candidat jusqu'au tic 4 100. L'essai passe à la
    graine 3 (3 jetons libres sur 4, premier candidat 3 682) et exige 4 jetons.
  - Fumée « automate avant pioche » : l'aléatoire ne prend plus de pioche passable aux graines 1 à 20. Les variantes du
    Scripté la prennent elles-mêmes (S6 y survit, mesuré aux graines complet 2, c1 1 et 2, b1 2, c1b1 2). L'essai passe
    au naïf de la graine 9, contre jouerCarmin de la même partie.
  - mutations-l32, P5 : le motif suit la ligne de citerne() changée par c1.
  Les mutations de ces essais restent prises :
  - mutations-l33 dans une copie, 10 sur 10 (S6 par la nouvelle fumée) ;
  - mutations-l32 P5 seule : prise (politique-carmin (5) et (11)).

## 5. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, deux processus lourds au plus, sous charge)

| Quoi | Valeur | Commande |
|---|---|---|
| graine 26 du complet | finit au tic 7 200, perdue, 41,13 P, empreinte 141 046 442 | `nice -n 19 node --test --test-name-pattern="verif-carmin \(7\)" tests/verif-carmin.test.mjs` |
| décisions de Carmin qui échouent sur les jetons, graines 1 à 10 | avant 3 573 / 3 600 (99,25 %), après 3 522 / 3 600 (97,83 %) ; 0 raid | `nice -n 19 node tools/sondes/raids-carmin-l35.mjs --graines=1-10 --json` |
| utilité du raid aux vérifications candidates | au plus −58,6 (graines 2, 3, 4, 5, 7) ; meilleur candidat ≈ 47 (médiane) ; jamais choisi | `nice -n 19 node tools/sondes/carmin-l33.mjs --graine=<g> --variante=complet --json` |
| décisions du Scripté, graine 1 | 38 (avant b) → 24 (après b) | jouerScripte('carmin', { graine: 1, duree: 7220 }) à 307ea15 et 22168af (script de travail, non versé) |
| verif-carmin (9), graine 3 | passe, 13,6 s | `nice -n 19 node --test --test-name-pattern="verif-carmin \(9\)" tests/verif-carmin.test.mjs` |
| corps délié g8 / g10 | branche C1 + Citerne 41,62 / 40,92 P ; cœur C2 36,63 / 36,74 P ; pont (54, 50) mort à m ≤ 0,08 | `nice -n 19 node tools/sondes/delie-carmin-l35.mjs --graine=8` (puis 10) |
| variantes | § 2 | § 2 |
| suite complète (avant les refontes) | 2 608 essais, 2 596 passent, 12 échouent : 6 de la dette nommée ; 6 réparés ensuite (4 essais refondus, 2 par le motif P5 de mutations-l32) ; 1 926 s | `nice -n 19 node --test --test-concurrency=2 "tests/**/*.test.mjs"` |

## 6. Au directeur

- **D1, `desRonde` (145 b).** Avec 4 jetons, 0 raid sur 10 parties : la décision dit que le directeur rouvre
  `desRonde`. Rouvrir `desRonde` seul ne suffira pas :
  - aux 70 vérifications où le raid est candidat, son utilité est toujours négative (au plus −58,6) ;
  - un Appel vaut ≈ 47 au même moment.
  Propositions :
  - (i) regarder l'utilité du raid (ses termes de candidatRaid et de l'utilité de rivale) avant `desRonde` ;
  - (ii) ou laisser 4 jetons et accepter un Carmin sans raid au complet, la Poussée restant jugée à la batterie D13
    (145 g).
- **D2, lecture de (c).** J'ai lu « le premier preneur » comme le premier par numéro d'organisme (le joueur, 1, avant
  Carmin, 2), et « sa permise » comme la permise de son cran. Le rang par arrivée sur la colonie aurait demandé un état
  neuf. L'aperçu de la Retenue (`equilibreColonie`, la grandeur affichée) ignore la co-extraction : il donne l'équilibre
  d'un preneur seul. À trancher : garder, ou faire voir la part bornée à l'écran (lot I).
- **D3, prémisse de (c).** C2 survivait déjà à la graine 3 après (b). L'essai garde la condition et vérifie aussi la
  borne de la somme.
- **D4, le corps délié (145 d).** La cause est une règle, pas le Scripté. L'entretien atrophie un tronc sans flux ; la
  Citerne posée près de C1 garde le P de C1 de ce côté ; le pont d'une cellule meurt. `stockCompte` ne compte ensuite
  que le corps du cœur. Propositions :
  - (i) ouvrir `deplacerCoeur` à Carmin (donnée du lieu, J3-84) ;
  - (ii) compter le stock de P de tous les corps du joueur, ou du plus grand ;
  - (iii) ou garder la règle.
  Même sans coupure, la somme reste sous 100 P (77,7 et 78,2) : aucune des trois ne tient seule J3-64.
- **D5, lecture de b1.** « Le cran 2 permis sur une colonie que le joueur tient seul (sous la borne de (c)) » : seul, il
  est le premier preneur, et (c) lui laisse sa permise, sans plafond sous Piller (J3-05 (3)). Mesuré ainsi, b1 tue les
  colonies : C1 finit à 0 dans 6 graines sur 10, et le stock tombe (meilleur 60,5 P). Autre lecture possible : Piller
  plafonné à r·K/4 = 4,5 P par pouls pour un preneur seul. C'est proche de b2 (5 P au cran 1), non mesuré sous ce nom.
- **D6, b2 et c2 sont des constantes de code.** Pour les verser, il faut faire de `CRANS_POULS[1]` et de
  `FACTEUR_C_CITERNE` des données de lieu (plomberie de règle : chargeur, retenue.js, sites-organe.js,
  objectifs-acte2.js, trame RE_PLAFOND, aperçu). Mesurées en copie, elles ne tiennent pas J3-64. b2 casse en plus la
  nécessité de J3-71 (101,01).
- **D7, J3-64 ne tient pas : arrêt de la suite 21 au point (e).** Aucune variante, aucune combinaison ni le seuil ne
  donne 9 sur 10. Deux constats chiffrés :
  - Les graines 4, 5 et 6 s'effondrent dans toutes les variantes (≤ 17,4 P), corps à 40 à 103 cellules, C2 jamais
    récoltée. C'est un défaut du jeu du Scripté ou de l'équilibre, hors du périmètre de 145 e, à diagnostiquer avant
    toute nouvelle variante.
  - Le plateau des autres graines est ≈ 78 à 80 P sous les règles actuelles ; seule b2 l'approche de 100.
  Je propose de diagnostiquer d'abord les graines 4 à 6 (une sonde du corps et des Appels répétés), puis de remesurer c1
  + b2 si le directeur fait de b2 une donnée. Sinon, revoir l'objectif du lieu (100 P et 60 de colonie) ou la nécessité
  (J3-71) ensemble : sous b2, `sansCiterne` approche 100. L3-6 (vérification 11 à 30) n'a pas d'objet tant que J3-64
  manque.
- **D8, J3-71 (145 f).** Inscrit « tient à la lettre, nécessité non montrée » : la base tient la lettre (sansCiterne 0
  sur 10, 80,97 < 100), le complet perd aussi.

## 7. Non fait

- La vérification sur les graines 11 à 30 (tâche 6, L3-6) et l'écran (I5-carmin-b, 145 h) : hors de la tâche.
- Le versement de b2 ou c2 au dépôt (D6) et toute étape du Scripté pour le délié (D4) : décisions du directeur.
- Le diagnostic des graines 4 à 6 (D7).
- Aucune commande de notion n'est livrée par ce lot : NOTION_DE_COMMANDE et A1 (8) inchangés.
- Aucune sonde de mutations neuve : les mutations des essais neufs sont nommées dans leurs commentaires ; mutations-l32
  (P5) et mutations-l33 (10 sur 10) ont été rejouées pour les refontes.

## 8. Suite complète, vérificateur, registres

### 8.1 Sur 863038c (le commit du rapport et des registres)

- `nice -n 19 npm test -- --test-concurrency=2` : **2 608 essais, 2 602 passent, 6 échouent**, 1 539 s sous charge.
  Les 6 sont ceux de la dette nommée :
  - la coupe de tronc contournée et la vraie boucle (538, 539) ;
  - l'exploration clairsemée (666) ;
  - les deux famines du tiers lointain (668, 669) ;
  - « trésor : à deux nutriments … base de non-régression prise à 05807ab » (2393).
  Aucun intermittent R2.
- `nice -n 19 npm run verifier` : code 0. Sortie : « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à
  jour », « recalages : 1 lieu livré, 0 clé changée, toutes inscrites », « vérification : 231 fichiers, syntaxe
  correcte ».
- `node tools/verif-j3.mjs --registre` : ok, 114 critères (passe 22, a faire 54, en cours 37, echoue 1).
- `node tools/verif-j3.mjs --taches` : ok, aucune violation ; attente « L3-5 : aucune contre-épreuve inscrite ».
- Registres : taches.md (ligne L3-5), batteries/budget.md (L3, tâche 5 : 0 run, 0 heure-cœur ; Total inchangé),
  criteres.json et criteres.md (J3-64, J3-71).
- Poussée : `git push origin j3` (aucune autre branche).
