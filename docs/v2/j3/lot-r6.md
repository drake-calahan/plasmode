# Lot R6 du J3 : le Troc, le Troc proposé, la Retenue d'Azur, le champ 39 (§ 7.1, rang 18)

Partie 2 du cahier (§ 3.1 à § 3.3), critères J3-27 et J3-28, J3-20 points 4 et 5 (décision 102 d), décision 116 (b)
(Retenue dynamique d'Azur, satisfaction en P d'un organisme = moyenne sur ses cellules) et 116 (d) (colonnes Front
commun du champ 39). Logique seulement : l'écran du Troc est à I4, les candidats de l'expert à A2. Travail sur `j3`, au
conteneur (4 cœurs partagés), tout calcul long sous `nice -n 19` ; tous les temps sont **sous charge**. Aucune poussée
vers `essais/**` ni `batteries/**`, aucun run de CI (budget.md, ligne R6).

État des critères : **J3-20, J3-27 et J3-28 passent** (criteres.json, criteres.md). 116 (b) et 116 (d) faites, essais
d'abord. Non fait : le Lichen à Récolter par défaut (décision 16), § 3.

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après f8bbb5b, la seconde contre-épreuve de L2-5)

| Commit | Genre | Contenu |
|---|---|---|
| 98040a4 | registre | ligne R6 de budget.md (projection écrite avant toute mesure, décision 76 i) |
| bb0828e | essais d'abord | `tests/troc.test.mjs` (J3-27, 8 points), `tests/troc-propose.test.mjs` (J3-28 points 1 à 4 et 6), `tests/trame-rivales.test.mjs` (J3-28 (5), 116 d, événements 42 et 43), `tests/retenue-azur.test.mjs` (116 b), `tests/aides/troc.mjs` (formules écrites à part, depuis le cahier) ; J3-20 (4) et (5) dans `tests/carmin.test.mjs` ; refontes de commandes-j2, trame-format, trame-j2, arene-acte2 A1 (8) (formes d'avant citées). Vus échouer avant tout code : 46 essais, 30 passent, 16 échouent (§ 1.2) |
| 44f231e | essais refondus avant le code | J3-27 (5) (l'état inchangé ne se lit que sur les refus), épingle du joueur [50, 60.5] dans troc-propose et trame-rivales, J3-28 (4) sur tous les tics d'action, cellule de contact du champ 24 calculée dans l'essai, proposer() de carmin.test.mjs qui recharge le lieu ; fumées de `mutations-r6.mjs` et `retenue-azur-r6.mjs`. Formes d'avant citées dans chaque commentaire (§ 4.8). Vus échouer à ce commit, dans une copie jetable : 77 essais, 65 passent, 12 échouent (troc.js absent, sondes absentes) |
| 799096d | code | `src/logique/troc.js` (neuf), commandes.js, trame-format.js, trame.js, rivale.js (proposition et Retenue d'Azur), corps.js, charger.js, bilan.js, regles.js, scenes.js, partie.js, poussee.js, fantome.js, arene-acte2.mjs ; `tools/sondes/mutations-r6.mjs`, `tools/sondes/retenue-azur-r6.mjs` ; docs/v2/trame.md |
| 333020a | essai refondu après le code | `tests/commandes.test.mjs`, « refus : chaque raison porte son code du § 3.6 » : la table des raisons porte 21 à 25 et 32, celle des commandes `accepter` 15 (forme d'avant citée). Vue échouer à la suite complète, code en place (§ 4.9) |
| 0e03aac | documentation | docs/v2/modele.md : § 3.26 Le Troc, lignes `traiter { acte: 'troc' }` et `accepter`, événements `troc` et `trocPropose`. Vue échouer à la suite complète : « commande accepter » (tests/modele.test.mjs) |
| 21d426d | essai après le code | 116 (b) sous une colonie pauvre (les deux crans voulus jouent), contre la mutation R3 qui survivait (§ 5.1) ; vu échouer sous R3 et sous « toujours Récolter » |
| 4eea839 | fumée d'abord | `retenue-azur-r6.mjs --colonie 2,5` ; vue échouer (option inconnue, usage) |
| 77914a5 | outil | option `--colonie c,t` de la sonde (colonie sous Azur réglable, portée dans la ligne) |

Puis le commit de ce rapport et des registres (taches.md, criteres.json, criteres.md, budget.md).

### 1.2 Vus échouer avant le code (bb0828e)

`nice -n 19 node --test` sur les fichiers touchés, à bb0828e : 46 essais, 30 passent, 16 échouent. Les échecs : module
`src/logique/troc.js` absent (troc, carmin) ; codes absents (commandes-j2 « codes de commande 8 à 13 et raisons 11 à
20 », trame-format « codes des événements », trame-j2 « parties et colonnes des champs 20 à 35 » et « codes neufs ») ;
aucune proposition (trame-rivales, troc-propose : « au moins un tic où la rivale propose et agit (0) ») ; 116 (b)
« tic 2 : la première colonie révélée à régler », [] contre [1] ; A1 (8), attendu 'troc', obtenu 'traiter'.

### 1.3 Le Troc du joueur (J3-27 ; `troc.js`, `commandes.js`)

- `valeurNutriment(monde, org, k, h)` : 0 si trésor_k(h) ≥ 0,8 × plafond_k(h) ; 2 si `satisfactionOrganisme` < 0,5 ;
  1 sinon. `satisfactionOrganisme` : la moyenne, sur les cellules de l'organisme, de sK[k] du dernier transport.
- `trocRendu(monde, r, k1, x, k2)` = max(0 ; min(floor(v(k1)·x / max(1 ; v(k2))) ; floor(t2 − 0,5·p2))), sur le cœur
  principal de la rivale.
- `traiter { acte: 'troc', cible, k1, x, k2, y }` (code 11), à l'acte II, notion `troc` : refus dans l'ordre « notion
  fermée », « organisme inconnu », « organisme mort », « invalide », « cible invalide », puis « pas de contact » (23),
  « Humeur insuffisante » (24), « trésor insuffisant » (32), « y changé » (21), « Troc refusé » (22). Accepté : les
  trésors passent de cœur à cœur, `etatJ2.echange` (ligne Échanges du bilan), Humeur de la rivale + floor(net/20) au
  plus 3 − donsRonde ; événement `troc` (43) ; cause d'Humeur 6.
- Le fantôme (champ 45) calcule y (`trocRendu`) quand la commande n'en porte pas, et montre l'aperçu du Troc et de
  l'acceptation (`apercuActe`).

### 1.4 Le Troc proposé (J3-28)

- `proposerTroc`, dans `deciderRivales`, après les actions (temps 3) : une rivale au contact, à Humeur ≥ 0, sans
  proposition ouverte, une fois par ronde, au premier couple (k1, k2) où v(k1) = 0 et v(k2) = 2 ; x le plus grand de
  {20, 40, 80} sous t1 − 0,5·p1 ; y sur les valeurs du joueur. `etatJ2.trocPropose`, événement `trocPropose` (42),
  ligne d'intention genre 11 au champ 24 tant que tic < fin.
- `accepter { org: 1, rivale }` (code 15) : refus « pas de proposition » (25), « trésor insuffisant » (32), « y changé »
  (21), « Troc refusé » (22).
- `finDeRondeTroc` (regles.js, tic ≡ 1 799 mod 1 800) remet donsRonde à 0.

### 1.5 J3-20 points 4 et 5 (Carmin)

Le plafond infini de Carmin rend floor(t2 − 0,5·∞) = −∞, donc y = 0 et « Troc refusé » (point 4) ; v(k1) = 0 n'est
jamais vrai chez Carmin (trésor ≥ 0,8 × ∞ impossible), donc aucune proposition (point 5).

### 1.6 Décision 116 (b) : la Retenue d'Azur (`rivale.js`, `retenueAzur`)

À la première décision de chaque pouls (tic ≡ PHASE_RIVALES mod sa période), à l'acte II, notion `retenue` ouverte,
K ≥ 2, sans cran posé par le lieu (`rivales[].retenue`, `etatJ2.retenueLieu`) : Azur (souche 2) veut Piller (2) si
`satisfactionOrganisme(P)` < 0,5, sinon Récolter (1) ; une commande `retenue` au plus, sur la première colonie révélée
dont le cran diffère.

### 1.7 Décision 116 (d) : le champ 39 (`ecrireRelations`)

Int32 4 × 19, une ligne par organisme 2 à 5 ; 0 à l'acte I. Colonnes : 0 Humeur ; 1 fin du Pacte (0, lot R7) ; 2 fin
du Pacte rompu ; **3 à 5 le Front commun (actif, round(1 000·seuil), round(1 000·part))** ; 6 à 10 la proposition
ouverte (k1, x, k2, y, fin ; fin −1 sans) ; 11 donsRonde ; 12 à 15 réservées (R7 à R9) ; 16 à 18 v_0, v_1, v_2 (−1
pour k ≥ K). Le champ garde la taille de son réservé (`RL_LARGEUR` 19, `RL_LIGNES` 4) : aucun errata. docs/v2/trame.md
est à jour (champ 24 genre 11, champ 39, refus 15, 21 à 25, 32, cause 6, événements 42 et 43, champ 45).

## 2. État des critères

| Critère | État | Preuve |
|---|---|---|
| J3-20 | passe | tests/carmin.test.mjs, 7 sur 7 ; 5 points sur 5 (1 à 3 au lot R2) |
| J3-27 | passe | tests/troc.test.mjs, 8 sur 8 ; 8 points sur 8 |
| J3-28 | passe | tests/troc-propose.test.mjs 5 sur 5, tests/trame-rivales.test.mjs 3 sur 3 ; 6 points sur 6 |

Commande : `nice -n 19 node --test tests/troc.test.mjs tests/troc-propose.test.mjs tests/trame-rivales.test.mjs
tests/retenue-azur.test.mjs tests/carmin.test.mjs` : 25 essais, 25 passent, 0 échec, 22 s sous charge (avant 21d426d ;
retenue-azur seul, après : 3 sur 3).

## 3. Non fait

- **Le Lichen à Récolter par défaut** (décision 16) : non posé. Il dépend de la règle de Retenue des rivales ; 116 (b)
  ne nomme qu'Azur.
- **La feuille de la rivale** (« accepté depuis sa feuille », titre de J3-28) : l'écran est à I4. La logique d'`accepter`
  et la trame (champs 24, 39, 17) sont là.
- Les candidats de l'expert (`traiter {troc}`, `accepter`) : A2.

## 4. Écarts (Choix du lot)

1. **satisfaction_k pour tout k.** La décision 116 (b) définit la satisfaction en P d'un organisme comme la moyenne sur
   ses cellules. La conception ne définit v_k que par « satisfaction_k < 0,5 » (revision3.md, l. 612 et 1573), sans
   définition par organisme. Le Troc lit v_k pour k = 0 aussi : la même moyenne est prise pour tout k. **Au directeur.**
2. **Cœurs du Troc** : chez la rivale, son cœur principal (le premier cœur qui n'est pas un relais) ; chez le joueur,
   son cœur le plus proche de la cellule de contact (`coeurPlusProche`, exporté de poussee.js).
3. **Cellule de contact** : la cellule du joueur de plus petit indice qui touche (4-voisinage) une cellule de la rivale.
   `accepter` ne revérifie pas le contact : il garde la cellule de la proposition.
4. **y arrondi vers le bas, 0 au moins ; k1 ≠ k2** ; Troc et `accepter` sont des gestes du joueur seul (« invalide »
   pour une rivale) ; la notion `troc` est de l'acte II seulement (`NOTIONS_ACTE_II`), sans que le lieu doive la nommer
   par acte.
5. **À l'acte I, `traiter { acte: 'troc' }` garde le chemin du J2** (refus « invalide », code 5). La suite complète
   l'a montré : la ligne J2-38 Premier contact, graine 3, de la course T5 porte `traiter.troc.refus` 5 ; avec le Troc
   aiguillé à tous les actes, le refus devenait « notion fermée » (1) et la ligne changeait (essai « arène J2 : des
   parties gagnées entières … », 1 échec). Le Troc n'existe pas à l'acte I. Corrigé dans 799096d avant commit.
6. **La proposition prend le premier couple (k1, k2)** dans l'ordre k1 puis k2 qui remplit ses conditions.
7. **Codage des événements** : `trocPropose` a2 = k1 + 4·k2 + 16·x, a3 = y ; `troc` a3 = 4·y + gain d'Humeur ; cause
   d'Humeur 6 ; champ 45 : cible = numéro de la rivale. Le gain publié est le changement fait (borne de l'Humeur
   comprise) ; donsRonde compte le gain voulu.
8. **Refontes avant le code (44f231e)** : (a) J3-27 (5) exigeait l'état inchangé aussi du témoin, qui fait le Troc ;
   (b) l'épingle du joueur [50, 60] donnait y = 29 à la proposition et 30 à l'acceptation, parce que le cœur du joueur
   dépense du P pendant le tic avant l'étape des rivales (P 60 → 59,8956 au tic 462) : épingle [50, 60.5] ; (c) les
   quatre premiers tics d'action d'Azur (192, 202, 212, 262) sont sans contact : J3-28 (4) parcourt tous les tics
   d'action ; (d) la cellule de contact du champ 24 est calculée dans l'essai ((46, 20) au tic 462, et non (46, 15)) ;
   (e) J3-20 (5) joue 6 000 tics au contact, mais le joueur perd son cœur au tic 3 641 de la graine 1, avec ou sans le
   code du lot : la partie est rechargée et comptée. J3-20 (5) se joue au lieu de l'acte II de carmin.test.mjs, et non
   sur `duelMiroir` comme le dit la mesure du cahier : le Troc est de l'acte II.
9. **Deux essais refondus après le code** : la table des raisons de commandes.test.mjs (333020a) et modele.md (0e03aac)
   n'ont été vus qu'à la suite complète. L'ordre essai, puis code, n'est pas tenu pour ces deux-là.
10. **Architecture du cahier** (l. 4258 à 4264) : elle place l'aiguillage des actes dans `traiter.js` et nomme
    `accepter(monde, c)` dans troc.js. Ici l'aiguillage est dans l'exécuteur `traiter` de commandes.js (troquer), et
    troc.js exporte `accepterTroc(monde, r)`, pour qu'il n'importe pas commandes.js (cycle). Raisons 21 à 25 et 32 ;
    26 à 28 viennent avec Tribut et Pacte (R7).
11. **Retenue d'Azur** : une commande au plus par pouls, à la première décision du pouls, sur la première colonie
    révélée ; Carmin et le Lichen ne la suivent pas (essai, mutation R4).
12. **Pactes rompus** : la colonne 1 (fin du Pacte) vaut 0 jusqu'à R7.

## 5. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, sous charge)

### 5.1 Mutations (`tools/sondes/mutations-r6.mjs`, une à la fois, copie jetable)

`nice -n 19 node tools/sondes/mutations-r6.mjs /home/user/r6-mutations` sur une copie de 0e03aac (git worktree,
retirée ensuite) : 3 min 21 s sous charge (4 min 9 s de processeur) ; **30 sur 33 prises**.

| Mutation | Essais tombés |
|---|---|
| T1, T6 à T12, T14 | 1 sur 8 chacune (troc) |
| T2, T4, T13 | 2 sur 8 ; T5 3 sur 8 |
| P1, P3 | 2 sur 5 ; P2, P5, P6, P7 1 sur 5 ; P4 5 sur 5 (troc-propose) |
| R1, R2, R4 | 1 sur 2 (retenue-azur) |
| C1 à C5 | 1 sur 3 (trame-rivales) |
| F1 | 1 sur 8 (troc, J3-27 (3)) ; A1 1 sur 9 (arene-acte2, A1 (8)) |

Survivaient :
- **T3** « y sans arrondi vers le bas » (0 sur 8) : **équivalente**. Le motif ne porte que sur floor(v1·x / max(1 ; v2)) ;
  avec v ∈ {0, 1, 2} et x ∈ {20, 40, 80}, ce quotient est toujours entier (x/2 l'est). Aucun essai ne peut la prendre
  dans le domaine de la commande.
- **J1** « Carmin propose comme une autre rivale » (0 sur 7) : **équivalente**. La mutation borne le plafond dans le
  calcul de x, mais la proposition exige d'abord v(k1) = 0, que le plafond infini de Carmin rend impossible (§ 1.5).
- **R3** « à chaque décision et non une fois par pouls » (0 sur 2) : survivait parce que, dans le lieu de l'essai, la
  satisfaction en P d'Azur ne passe jamais sous 0,5 (§ 5.2) : le cran voulu ne change pas, et rien ne distingue une
  règle jouée à chaque décision. Essai neuf (21d426d) sous une colonie pauvre ; second passage, `--seules=R3,R1` :
  **R3 prise (1 sur 3)**, R1 2 sur 3. La mutation hors sonde « toujours Récolter » est prise aussi (1 sur 3), que le
  premier essai laissait passer. **31 sur 33, les deux autres équivalentes.**

### 5.2 La Retenue d'Azur en partie : `tools/sondes/retenue-azur-r6.mjs`

`nice -n 19 node tools/sondes/retenue-azur-r6.mjs --graines 1-10 --tics 3000` : le lieu de tests/retenue-azur.test.mjs
(maille d'Éveil, acte II, K = 2, Azur sur la colonie 6), 10 graines, 11,7 s sous charge.

| Graine | Satisfaction P d'Azur aux premières décisions (min / moy / max, 50 pouls) | Sous 0,5 | Réglages | Refus | Colonie sous Azur en Piller | Cellules d'Azur à la fin |
|---|---|---|---|---|---|---|
| 1 | 0,518 / 0,83 / 0,949 | 0 | 1 | 0 | 0,001 des tics | 3 |
| 2 | 0,518 / 0,807 / 0,934 | 0 | 1 | 0 | 0,001 | 6 |
| 3 | 0,518 / 0,84 / 0,895 | 0 | 1 | 0 | 0,001 | 6 |
| 4 | 0,517 / 0,84 / 1 | 0 | 1 | 0 | 0,001 | 4 |
| 5 | 0,518 / 0,832 / 0,958 | 0 | 1 | 0 | 0,001 | 1 |
| 6 | 0,517 / 0,802 / 0,923 | 0 | 1 | 0 | 0,001 | 5 |
| 7 | 0,517 / 0,82 / 0,975 | 0 | 1 | 0 | 0,001 | 1 |
| 8 | 0,517 / 0,832 / 0,959 | 0 | 1 | 0 | 0,001 | 4 |
| 9 | 0,517 / 0,826 / 0,941 | 0 | 1 | 0 | 0,001 | 4 |
| 10 | 0,517 / 0,821 / 0,942 | 0 | 1 | 0 | 0,001 | 5 |

Bilan : 10 réglages (un par graine, au tic 2 : Piller, cran de départ, vers Récolter), 0 refus, satisfaction moyenne
0,825, aucune graine où les deux crans sont voulus. **La satisfaction en P d'Azur, moyenne sur ses cellules, reste au-
dessus de 0,5 dans ce lieu** : Azur récolte toute la partie.

Sous la colonie pauvre de l'essai 21d426d : `nice -n 19 node tools/sondes/retenue-azur-r6.mjs --graines 1-10 --tics
3000 --colonie 2,5` (capacité 2, taux 5 ‰), 10,8 s sous charge.

| Graine | Satisfaction P (min / moy / max) | Pouls | Sous 0,5 | Réglages | Bascules du cran voulu | Colonie sous Azur en Piller | Cellules d'Azur à la fin |
|---|---|---|---|---|---|---|---|
| 1 | 0,004 / 0,39 / 0,654 | 50 | 19 | 4 | 3 | 0,38 des tics | 24 |
| 2 | 0,446 / 0,566 / 0,67 | 38 | 10 | 7 | 6 | 0,201 | 0 |
| 3 | 0,016 / 0,314 / 0,667 | 50 | 30 | 2 | 1 | 0,6 | 31 |
| 4 | 0,015 / 0,276 / 0,657 | 50 | 33 | 2 | 1 | 0,66 | 39 |
| 5 | 0,046 / 0,347 / 0,657 | 50 | 33 | 2 | 1 | 0,66 | 9 |
| 6 | 0,461 / 0,572 / 0,765 | 35 | 9 | 7 | 6 | 0,181 | 0 |
| 7 | 0,008 / 0,362 / 0,653 | 50 | 29 | 4 | 3 | 0,58 | 26 |
| 8 | 0,012 / 0,322 / 0,65 | 50 | 29 | 2 | 1 | 0,58 | 36 |
| 9 | 0,035 / 0,347 / 0,649 | 50 | 31 | 2 | 1 | 0,62 | 10 |
| 10 | 0,024 / 0,283 / 0,652 | 50 | 34 | 2 | 1 | 0,68 | 16 |

Bilan : 34 réglages, 0 refus, les deux crans voulus dans 10 graines sur 10, satisfaction moyenne 0,378. Aux graines 2
et 6, Azur meurt (0 cellule ; 38 et 35 pouls joués) après 6 bascules : elle oscille autour de 0,5 entre Piller et
Récolter.

### 5.3 Autres

- Le y du joueur dépend du P qu'il dépense pendant le tic (§ 4.8 b) : entre la proposition (y calculé au tic de
  décision) et un `accepter` au tic suivant, un joueur dont le P est juste au seuil voit « y changé ». C'est la règle
  du cahier (« y changé » si y recalculé diffère) ; l'écran (I4) devra le montrer.

## 6. Au directeur

1. **satisfaction_k d'un organisme pour tout k** (§ 4.1) : la moyenne sur les cellules, décidée pour P (116 b), est
   prise aussi pour S dans v_k du Troc. **Choix** : l'adopter pour tout k ; ou une autre lecture pour S (le min des
   nutriments entretenus, comme la satisfaction d'entretien de revision3.md l. 1573). Proposition : l'adopter.
2. **La Retenue d'Azur ne pille jamais dans le lieu d'essai** (§ 5.2 : satisfaction moyenne 0,80 à 0,84, minimum 0,517
   sur 10 graines). La moyenne sur les cellules lisse les cellules affamées : la règle ne pille que quand Azur entière
   manque de P. Sous une colonie pauvre, elle pille 18 à 68 % des tics, et aux graines 2 et 6 elle bascule 6 fois et
   meurt, sans hystérésis entre les deux crans. **Choix** : la garder telle quelle ; ou lui donner une hystérésis (par
   exemple Piller sous 0,5, revenir à Récolter au-dessus de 0,6) ; ou lire la satisfaction en P sur le cœur, ou le
   quantile bas des cellules. Proposition : la garder et la remesurer à L'étau (R9) et aux lieux de l'acte II ; une
   hystérésis est une règle neuve, qui ne s'invente pas ici.
3. **Choix du lot**, § 4 : 2 (cœurs), 3 (contact, `accepter` sans contact revérifié), 4 (arrondis, gestes du joueur
   seul, acte II), 5 (acte I au chemin du J2), 6 (premier couple), 7 (codages, gain publié), 10 (aiguillage dans
   commandes.js, `accepterTroc`), 11 (une commande par pouls, première colonie), 12 (colonne 1 du champ 39 à 0).
4. **Écarts d'ordre** (§ 4.9) : deux essais refondus après le code, vus à la suite complète ; J3-20 (5) au lieu de
   l'acte II et non sur `duelMiroir` (§ 4.8 e).
5. **Non fait** (§ 3) : le Lichen à Récolter par défaut (décision 16).

## 7. Suite complète, vérificateur, registres

- `nice -n 19 node --test --test-concurrency=2 "tests/**/*.test.mjs"` sur l'arbre de travail d'avant 799096d (avant
  l'aiguillage de l'acte I et les deux refontes) : 2 219 essais, 2 210 passent, 9 échecs, 25 min 9 s sous charge (56 min 16 s de processeur). Six sont
  la dette connue. Les trois autres sont venus du lot : 120 (arène J2, ligne T5, § 4.5), 357 (table des raisons, §
  4.9), 1124 (modele.md) ; corrigés en 799096d, 333020a, 0e03aac, et rejoués seuls : 1 sur 1, 1 sur 1, 3 sur 3.
- `nice -n 19 node --test --test-concurrency=2 "tests/**/*.test.mjs"` (la commande de `npm test`, à 2 processus) sur
  77914a5, registres modifiés : 2 221 essais, 2 215 passent, 6 échecs, 28 min 38 s sous charge (50 min 37 s de
  processeur). Ce sont les six de la dette : 450 coupe de tronc contournée, 451 vraie boucle, 568 exploration
  clairsemée, 570 et 571 famines du tiers lointain, 2076 « trésor : à deux nutriments … base de non-régression prise à
  05807ab ». Aucun échec d'allocation R2.
- `nice -n 19 npm run verifier` : « vérification : 224 fichiers, syntaxe correcte », code 0.
- `node tools/verif-j3.mjs --taches` : sans violation du lot R6 ; attente : la contre-épreuve de R6-1. Une violation
  qui n'est pas du lot reste : « essais avant le code », L2-5, f68eda0 (présente sans la ligne R6).
- `node tools/verif-j3.mjs --registre --cahier <cahier du J3>` : ok, 114 critères ; criteres.md rendu par
  `--criteres-md`.
- Heures-cœur du lot, au conteneur (non comptées au plafond des runs) : environ 2,0 heures-cœur de processeur : deux suites
  complètes (0,94 et 0,84), mutations 0,07 (3 min 21 s) et un second passage, sondes 0,01 (11,7 s et 10,8 s), essais
  ciblés et copies jetables le reste. Aucune poussée vers `essais/**` ni `batteries/**`, 0 run de CI.
