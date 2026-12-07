# Jalon 1 : correction du corps (lots 0a et 0b)

Mesures que les arbitrages du directeur demandent de publier (cahier du jalon 1, fin du § 7.3 et fin du § 7.4), et tri
des essais laissés en échec. Chaque valeur vient d'une commande citée.

## 1. J1-06 : grains tournés (arbitrage 1 du lot 0b)

La partie de référence se joue avec ses grains tournés autour du départ (60, 45) de θ = graine × 137,507 764°
(mod 360°), rayon et quantité inchangés : `sceneReference({ grains })` (GRAINS9 par défaut) et
`node tools/anisotropie.mjs --tourner --graines 1-20 --duree 3000 --json` (b = 0,15, avec le joueur scripté). La
trigonométrie reste dans l'outil (`grainsTournes`).

| graine | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| A4 | 0,379 | 0,791 | 0,494 | 0,653 | 0,341 | 0,537 | 0,120 | 0,455 | 0,247 | 0,383 |
| A8 | 0,329 | 0,573 | 0,199 | 0,667 | 0,775 | 0,471 | 0,547 | 0,682 | 0,552 | 0,497 |
| tronçons | 9 | 9 | 11 | 8 | 10 | 8 | 6 | 10 | 7 | 9 |

| graine | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 |
|---|---|---|---|---|---|---|---|---|---|---|
| A4 | 0,349 | 0,358 | 0,485 | 0,388 | 0,402 | 0,201 | 0,903 | 0,622 | 0,891 | 0,570 |
| A8 | 0,247 | 0,322 | 0,879 | 0,378 | 0,395 | 0,363 | 0,678 | 0,048 | 0,730 | 0,327 |
| tronçons | 6 | 11 | 7 | 9 | 9 | 7 | 9 | 10 | 9 | 8 |

- **Tronçons des 20 parties réunis** (172 tronçons, 1 745 cellules) : **A4 = 0,126**, A8 = 0,411.
- **Plancher de bruit** (`plancherBruit` : les mêmes 172 longueurs, directions tirées au hasard, 20 000 tirages fixés) :
  A4 = 0,069, A8 = 0,069 ; A4 ≤ 0,15 dans 97,7 % des tirages.
- **J1-06 (A4 ≤ 0,15 sur l'ensemble) : tenu.** Les troncs ne préfèrent ni les axes ni les diagonales une fois la
  disposition des grains retirée de la mesure. A8 reste six fois au-dessus du plancher : les tronçons suivent les huit
  directions de la maille (la croix), ce que J1-06b traite (cap continu, lot 0b, § 3).
- Par graine, A4 reste au-dessus de 0,15 sauf pour la graine 7 : 6 à 11 tronçons par partie ne mesurent pas une
  direction (plancher de 0,316 à 8 tronçons, lot 0b, § 3).

## 2. Sans coupe, le corps se défait-il ? (arbitrage 3 du lot 0a)

Boîte de la partie de référence (b = 0), graines 1 à 5, 600 s, sans joueur puis avec le joueur scripté du prototype ;
code du jeu à 59bc60c (refuge compris). Script : une copie de travail qui compte les `delie` publiés, la matière perdue
par les corps déliés (`cumul.pertesDelie`) et la part des secondes (tics ≡ 9) où le corps de coeurs[0] tient au moins la
moitié des cellules de l'organisme.

| | graine 1 | graine 2 | graine 3 | graine 4 | graine 5 |
|---|---|---|---|---|---|
| sans joueur : delie | 19 | 27 | 22 | 20 | 17 |
| sans joueur : matière perdue par les déliés | 55,6 | 75,1 | 43,2 | 50,2 | 43,8 |
| sans joueur : secondes sous la moitié | 0 % | 0,8 % | 0 % | 0 % | 0 % |
| avec joueur : delie | 2 | 1 | 2 | 0 | 2 |
| avec joueur : matière perdue par les déliés | 104,3 | 0,9 | 34,6 | 0 | 2,2 |
| avec joueur : secondes sous la moitié | **24,5 %** | 0 % | 0 % | 0 % | 0 % |

**Défaut du jeu sur la graine 1 avec joueur** (24,5 % des secondes, au-dessus de 10 %).

Cause, établie par une trace des 40 tics qui précèdent le délié :
- au tic 2 709, un morceau de 287 cellules se détache sans coupe ; le corps du cœur garde 40 cellules sur 327 (cœur en
  (52, 39), sans faim, trésor 160,5) ;
- le col qui reliait les deux morceaux meurt de maigreur : ses cellules ((45, 32), (46, 33)…) n'ont plus d'usage
  (0,0002 à 0,0004 : aucun flux ne passe), leur cible est la protection de l'empreinte, 0,075, sous mMort = 0,08 ; elles
  se résorbent et meurent ;
- le cœur se nourrit dans son petit morceau, le joueur fait pousser l'autre. Le morceau délié reçoit un cœur provisoire au
  tic 2 889 et le fond au tic 4 179, quand les deux morceaux se rejoignent : 147 s sous la moitié ;
- les autres déliés sans coupe (sans joueur surtout) sont de petits morceaux (1 à 15 cellules) laissés par des morts de
  maigreur (toujours au moins une dans les 30 tics avant chaque délié).

**Le cahier ne permet pas de le corriger** : « un corps coupé en deux garde son cœur dans son morceau, même petit, et
l'autre morceau devient délié » et « un corps délié a ses pointes gelées et hK = 0 » (§ 7.3, tâche 2) ; le passage du
cœur dans le plus grand morceau est une règle retirée (§ 7.3, table des règles retirées).

**Propositions chiffrées** (graine 1 avec joueur, même script) :
1. Rendre au jeu le passage du cœur dans le plus grand morceau quand un corps se défait sans coupe (interrupteur
   `coeurMorceau` = 1, déjà dans le code) : secondes sous la moitié 24,5 % → **0 %**, matière perdue par les déliés
   104,3 → 12,5 ; le morceau de 40 cellules devient le délié (cœur provisoire au tic 2 889, fondu au tic 4 009). Il rend
   aussi à l'essai de coupe sa graine 1 (à 420 s, 9 gisements reliés et un pont, contre 1 gisement relié).
2. Monter la protection de l'empreinte au-dessus de mMort (pEmpreinte 0,7 au lieu de 0,6) : 19,3 %, **insuffisant**.

## 3. Tri des quatre essais en échec (arbitrage 2 du lot 0a)

Bases mesurées : ac0e1e2 où seules les règles retirées sont coupées (loi du minimum au prélèvement du cœur,
renaissance du cœur ; copie de travail, deux lignes) ; les commits du lot 0a et du lot 0b par bissection.

### 3.1 Coupe de tronc contournée (tests/coupe.test.mjs)

- Échec : graine 1, à 420 s, aucune coupe de pont possible (1 gisement relié par des veines épaisses ; 9 à 450 s).
- Cause : le délié sans coupe du § 2 (plage 2 709 à 4 169). Avec la proposition 1, la graine 1 a de nouveau une boucle
  et un pont à 420 s. Les graines 2 à 5 ont une boucle et un pont de 360 à 600 s.
- L'essai ne vérifie aucune règle retirée : il reste tel quel, en échec, jusqu'à la décision du directeur sur le § 2.

### 3.2 Exploration sans cible (tests/emergence.test.mjs)

- Échec : graine 2 à 300 s, 57 cellules pour 76 au prototype (écart permis 15 %).
- Mesures (cellules à 300 s / 600 s, graines 1 à 5) : prototype 63/162, 76/145, 52/15, 61/115, 52/95 ; base aux règles
  retirées coupées 68/253, 77/212, 51/16, 59/115, 52/100 (l'essai passe) ; jeu 70/17, 57/9, 45/14, 63/16, 49/17.
- Bissection : a7ef05d (tâche 1 du lot 0a) 77/212 sur la graine 2 ; 05807ab (tâche 2 : coeurs[], corps délié, cœur
  provisoire) 57/13. Ni la migration de faim (faimCoeur −1 : mêmes valeurs) ni le passage au plus grand morceau
  (coeurMorceau 1 : mêmes valeurs) n'en sont la cause : sans joueur, l'exploration se défait en morceaux (17 à 27 déliés,
  § 2) dont les pointes sont gelées (règle du cahier), et le corps finit à 9 à 17 cellules.
- L'essai ne vérifie aucune règle retirée : il reste tel quel, en échec. Décision du directeur.

### 3.3 Famine, graines 1 à 5 (tests/emergence.test.mjs)

- Échec : à +180 s, le tiers lointain survit plus que le proche sur les graines 2 (0,425 contre 0,391), 4 (0,379 contre
  0,356) et 5 (0,439 contre 0,353).
- Base aux règles retirées coupées (distance au cœur à 420 s, comme l'essai de la base) : lointain sous le proche sur les
  cinq graines (0,368/0,417, 0,364/0,410, 0,393/0,460, 0,356/0,430, 0,352/0,432) : l'essai y passe. L'échec ne vient donc
  pas de la renaissance retirée mais des règles du J1 (corps délié, morts en deux phases).
- L'essai reste tel quel, en échec. Décision du directeur.

### 3.4 Trésor à deux nutriments (tests/tresor.test.mjs)

- Échec : graine 1, trésor 5,25 et 276,75 pour 5,4 et 404,1.
- Le seuil vient de ac0e1e2 sans la loi du minimum, mais la renaissance (retirée aussi) y joue encore. La base où les deux
  règles retirées sont coupées donne 5,44/404,10, 43,89/0,93 et 4,33/277,10 (graines 1 à 3) ; le jeu donne 5,25/276,75,
  79,50/74,46 et 62,68/105,21.
- La qualité tient : sous la loi du minimum, le trésor était de 0,2 à 1,0 et 0,1 à 0,4 (cahier, § 7.3).
- Bissection, cœur fixe (faimCoeur −1, graine 1, second nutriment) : 257,3 jusqu'à 51a6446 ; 192,5 dès dca19e5 (tâche 6
  du lot 0b : ordre du tic, pointes servies par tic de naissance, croissance et morts en deux phases, que l'arbitrage 2
  du lot 0b garde).
- Aucun seuil tiré de la base ne passe sous les règles du J1 : l'essai reste tel quel, en échec. Décision du directeur.

## 4. Arbitrages du directeur sur ce rapport (07/12, 10 h 50 ; cahier, fin du § 7.4)

### 4.1 Un corps qui se défait sans coupe garde son cœur dans le plus grand morceau (arbitrage 1)

Règle appliquée (coeur.js, `morceauCoeurs`, appelée par `composerCorps` ; `coeurMorceau` = 1 par défaut ; modele.md,
§ 3.9) :
- les morceaux d'un cœur sont les corps du calcul présent qui contiennent des cellules de son corps du calcul précédent
  (une fois par seconde) ; le plus grand en cellules (départage par biomasse, puis par plus petite cellule) reçoit le
  cœur s'il n'est pas le sien et n'a pas de cœur, sur sa cellule aux plus grosses veines ; l'autre morceau devient
  délié ; trésor suivi, matière exacte ; `coeurDeplace` { coeur, de, vers, cause : 'morceau' } (la cause 4 de la trame
  revient au lot A) ;
- « sans coupe du joueur ni de rivale ce tic » se lit sur la seconde, puisque les corps ne se recalculent qu'au tic ≡ 9 :
  `couperSegment` note `org.etat.ticCoupe` quand une coupe ôte des cellules, et une séparation constatée au calcul qui
  suit une coupe (ticCoupe > tic − 10) garde la règle écrite, le cœur reste dans son morceau, même petit ;
- l'ancienne règle des outils (`rassemblerCoeurs`, rapport 1,5) n'est plus une étape du tic.

Essais (tests/morceau.test.mjs, vus en échec avant la règle : 24,5 % sur la graine 1) :
- morts de maigreur qui coupent une bande en deux : le cœur passe dans le grand morceau au calcul suivant, trésor suivi,
  matière à 1e-12, le petit morceau annoncé délié ; coupe au tic 1, au tic 9 (celui du calcul) et coupe directe
  (`couperSegment`) : le cœur reste ; `coeurMorceau` 0 : il reste ; départage par biomasse puis par plus petite cellule ;
- partie de référence avec joueur, b = 0, 600 s, sans coupe, graines 1 à 5 : secondes sous la moitié **0 %** sur chaque
  graine (graine 1 : 1 passage de morceau, 2 delie ; graines 2 à 5 : aucun passage) ; au tic 2 709 de la graine 1, le
  corps du cœur tient au moins la moitié des cellules.
- Sans joueur (boîte ronde, 600 s), le cœur ne change jamais de morceau : les 17 à 27 delie sont de petits débris
  détachés du corps du cœur, qui reste le plus grand (cellules à 300 s et 600 s inchangées, avec `coeurMorceau` 1 et 0).

Désoptimisation : une première version avec des branches désoptimisait `composerCorps` au premier passage (graine 1, tic
2 700, « Insufficient type feedback for call », tests/tic.test.mjs) ; la règle est écrite sans branche et la comparaison
`morceauAvant` est essayée à chaque tic par la migration de faim. Les essais d'allocation et de désoptimisation passent.

### 4.2 Les quatre essais rejoués (arbitrage 2), seuils inchangés

| Essai | Avant le point 1 | Après le point 1 | Issue |
|---|---|---|---|
| Coupe de tronc contournée (tests/coupe.test.mjs) | graine 1 : ni boucle ni pont à 420 s | graine 1 passe ; **graine 3** : livraison / témoin 1,003 / 1,004 / 0,999 / **0,966** (seuil 0,97 sur chaque fenêtre) | en échec |
| Exploration sans cible (tests/emergence.test.mjs) | graine 2 : 57 cellules à 300 s | inchangé : 70/17, 57/9, 45/14, 63/16, 49/17 (cellules à 300/600 s, graines 1 à 5) | en échec |
| Famine, graines 1 à 5 | graines 2, 4, 5 : lointain au-dessus du proche | **graines 1**, 2, 4, 5 : 0,397/0,392, 0,425/0,391, 0,379/0,356, 0,439/0,353 ; moyennes 0,387/0,373 | en échec |
| Trésor à deux nutriments (tests/tresor.test.mjs) | graine 1 : 5,25 et 276,75 | inchangé | en échec |

Pourquoi chacun tient aux règles du J1 et non à un défaut du code :
- **Coupe** : la graine 3 échouait déjà sous la graine 1 (l'essai s'arrête à la première graine en échec) ; elle donne
  0,966 avec `coeurMorceau` 1 comme avec 0. La seule différence entre la partie coupée et le témoin est le morceau de
  15 cellules que la coupe délie au tic 4 209 (règle écrite : le cœur reste dans son morceau, le reste est délié, pointes
  gelées) ; à la base (ac0e1e2), la même graine coupe ailleurs et donne 0,990 sur la dernière fenêtre.
- **Exploration** et **trésor** : inchangés par le point 1 ; cause au § 3.2 et au § 3.4 (corps déliés aux pointes
  gelées sans joueur ; ordre du tic, pointes par tic de naissance et morts en deux phases de la tâche 6 du lot 0b).
- **Famine** : la base aux règles retirées coupées met le lointain sous le proche sur les cinq graines (§ 3.3). La
  graine 1 bascule avec le point 1 (0,322/0,388 → 0,397/0,392) : pendant la famine, le corps se défait par des morts de
  maigreur et le cœur suit désormais le plus grand morceau, comme la règle le demande.

Ces quatre essais restent **tels quels, en échec**, pour le contrôle du lot A. L'essai de la famine des graines 1 à 20
perd sa marque TODO (l'arbitrage refuse la marque), seuil inchangé ; il échoue aussi (graine 1 : 0,397/0,392 ; moyennes
sur 20 graines 0,390/0,379).

### 4.3 Coût (arbitrage 3 : +2,6 % et +4,2 % acceptés)

tools/perf.mjs (disques nourris de 2 000 et 8 000 cellules, corps seul), 9 tours entrelacés, chaque arbre dans un
processus neuf, ordre alterné, machine partagée (charge 0,16 à 1,08) :
- contre ac0e1e2 : 2 000 cellules, médianes 1,281 → 1,529 ms (1,194), meilleurs 1,271 → 1,443 (1,135), rapport tour par
  tour 1,186 [0,923 ; 1,679], pire tic médian 1,95 → 2,81 ms ; 8 000 cellules, médianes 5,932 → 6,467 ms (1,090),
  meilleurs 5,449 → 5,912 (1,085), rapport tour par tour 1,090 [0,934 ; 1,339], pire tic médian 10,21 → 13,13 ms ;
- la règle du point 1 seule (94bf66b contre l'état final) : 2 000 cellules, médianes 1,767 → 1,604 ms, meilleurs 1,459
  → 1,494 (1,024), rapport tour par tour 0,933 [0,732 ; 1,183] ; 8 000 cellules, médianes 6,211 → 6,561 ms, meilleurs
  5,667 → 5,622 (0,992), rapport tour par tour 1,086 [0,779 ; 1,386] : dans le bruit de la machine.

Les écarts tour par tour vont de 0,73 à 1,68 : à cette charge, la mesure ne sépare pas quelques pour cent.

## 5. Défauts mineurs du contradicteur non corrigés

- **sceneBarre ne dépend pas de la graine** : le cahier (§ 2.2, table des scènes de partie) fixe bruitLongueur = 0 pour
  `barre` ; seul `disqueNourri` est passé à 0,15 (arbitrage 6 du lot 0a). La scène reste à b = 0 : J1-09 se juge sur une
  partie, ce que le cahier fixe ; le changer demande un arbitrage.
- **Mise en place de trois essais changée au lot 0b** (rayonCoupe posé sur org.P dans les deux essais de coupe ; distance
  au cœur le plus proche dans la famine) : `regler` ne règle plus rayonCoupe depuis la tâche 10 du lot 0b (notions
  fermées) et la valeur est posée avant le tic de la coupe, comme la commande le faisait au début de ce tic ; la distance
  au cœur le plus proche évite une survie NaN quand un corps séparé a reçu un cœur provisoire (graine 16). Seuils
  inchangés ; au directeur de les reprendre.
- **Biais de position** (déjà à la base) : à b = 0, scène miroir de l'essai d'équité, tolérance 1e-9, le jeu reste
  symétrique 300 tics (|Δφ| ≤ 1,1e-10, aucune cellule non miroir) avec `wBruit` = 0, et perd la symétrie au tic 2
  (|Δφ| = 6,1e-3) avec le bruit fixe ; le préconditionneur (Jacobi ou IC) et la tolérance n'y changent rien au tic 300. La
  dissymétrie part donc du bruit fixe des pointes, propre à chaque organisme ; la cause du biais moyen (0,693 à l'ouest)
  n'est pas localisée. Une piste non mesurée : les blocs d'inhibition latérale (16 × 16) sont pavés depuis x = 0, et
  leur pavage n'est pas symétrique autour de x = 60 dans une maille de 121 de large. L'écart est à accepter et à écrire
  avant le J2 (décision du directeur).
