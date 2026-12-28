# Seconde contre-épreuve de la tâche S1-2a2, après ses corrections (décision 70 f)

Agent des contre-épreuves, qui n'a écrit aucun commit de S1-2a2. Tête éprouvée : `j3` = 1cba65ad, sept commits après 78f64db1 (`contre-s1-2a2.md`,
renvoyé). Copie propre : `/tmp/contre-s1-2a2-b` ; l'historique et les mutations se jouent dans deux autres copies jetables, ou à l'atelier de GitHub
(branche `essais/contre-s1-2a2-b`). Ici, tout est joué **sous charge** (4 cœurs partagés, `nice -n 19`).

**Verdict : tenu.** Les cinq corrections (D1, m1, m3, m4, m5) sont reproduites. Les deux refus (D2 et m2) sont justifiés : la décision 164 les tranche
et les confie à S1-2a3. Aucun défaut bloquant ni majeur ne reste ; deux mineurs neufs (n1, n2), proposés à S1-2a3.

## 1. Défaut par défaut

| Défaut | Avant, rejoué | Après, à 1cba65ad | Verdict |
|---|---|---|---|
| **D1**, une partie reprise pendant un Relier n'est plus la même | 10 reprises et 10 copies sur 13 s'écartent, 8 encore à 100 tics | **0 et 0 sur 13** ; au hasard, 0 reprise sur 1 190 (§ 2) | tenu |
| **D2**, utilité, tenue et S1-20 manqués | | inchangé ; tranché par 164 (f), confié à S1-2a3 | refus justifié |
| **m1**, relevés des variantes 2 et 4 d'avant la correction | | 836 lignes de tenue et 560 d'utilité rejouées : **0 différence** avec les relevés publiés | tenu |
| **m2**, l'ordre arrête la marche gratuite d'un cœur affamé | | mêmes pas qu'avant ; tranché par 164 (g), confié à S1-2a3 | refus justifié |
| **m3**, quatre gardes sans essai | X6, X11, X12 et X13 survivaient | les quatre **prises**, et X6b (l'aperçu) aussi | tenu, avec n2 |
| **m4**, dix commits hors tâche | | `verif-j3 --taches` : 71 violations, plus aucun commit de S1-2a2 | tenu |
| **m5**, la Poussée ne vise que le premier bout | facteur 1 au second bout | facteur 3 ; écart 9 du rapport et `modele.md` ; c'est la règle de 164 (f) | tenu, avec n2 |

**La reproduction de D1, mot à mot** (l'essai de 78f64db1, comparé aussi aux 60 premiers tics) : échec « sauvegarde, 0 » sur le code de 78f64db1,
aucun sur celui de 1cba65ad. L'auteur compte 7 copies sur 13, moi 10 : sa jumelle resservait d'une copie à l'autre et gardait le compte de la
précédente.

**m1, la cause des petits écarts.** L'auteur en donne deux possibles sans les séparer. J'ai rejoué les tenues en ôtant la seule correction de m5 :
- variante 2 (18 sur 28 ; 25 sur 57 à 1 fois ; 46 sur 60 sans refus) et variante 4 : mêmes lignes avec ou sans m5. Les écarts viennent du compte tenu
  par la sonde ;
- règle nue : les relevés d'avant reviennent tels quels sans m5. Ses trois lignes changées viennent de la Poussée à deux bouts. La part ne bouge pas,
  5 sur 33.

**m2, les cinq graines** (sans l'ordre, puis avec, 3 000 tics, l'ordre au tic 321 vers les cellules du § 10.3 du rapport) : 9 et 7, 15 et 15, 18 et 3,
14 et 2, 19 et 3.

**Les refus.** 164 (f) prend la variante 2, juge le passage et non la boucle, met le refus « de près » à 1 fois et juge S1-20 sur la durée de coupure.
164 (g) rend gratuits les pas ordonnés à un cœur affamé. La tâche qui les porte, S1-2a3, est écrite « sur `j3`, après les corrections de S1-2a2 » : ne
pas y toucher ici était juste. Les chiffres donnés à S1-2a3 (§ 10.3 du rapport), recalculés des relevés, sont exacts : passage ouvert 51 fois sur 57,
coupure 408 → 34, dépense 1 570 → 1 561, une victoire perdue, Dédale 31 ou 24 cas sur 248.

## 2. D1 sur des parties au hasard

Trente-deux parties, quatre lieux (Le détour, Premier contact, La lampe, Le dédale), graines 1 à 8, ordres tirés au sort : 4 133 Relier demandés, 923
jonctions, 56 ordres tombés, 1 110 Poussées. À des tics tirés au sort, presque toujours pendant un Relier (1 173 fois sur 1 190), je prends une
sauvegarde et une copie, et je les compare à la partie à chaque tic pendant 60 tics, avec les mêmes ordres. « [Continuer] » : une sauvegarde plus
vieille, sa queue de commandes rejouée, comme `enregistrement.js` l'écrit.

| Ce qui est comparé | À 78f64db1 (8 parties) | À 1cba65ad (32 parties) |
|---|---|---|
| Reprise d'une sauvegarde | 158 écarts sur 202 | **0 sur 1 190** |
| [Continuer], avec sa queue | 17 sur 200 | **0 sur 1 178** |
| Copie dans une jumelle qui a déjà servi | 11 sur 202 | 12 sur 1 190, **tous de forme** (n1) |

## 3. Essais avant le code, et mutations

| Essais → code | Échecs aux essais | Échecs au code |
|---|---|---|
| 4467d1a3 → bd3dd915 (D1, m5) | 3 sur 3 | 0 |
| 4467d1a3 → d3d647f2 (m1) | 1 sur 1 | 0 |
| 668da213 (m3) | nés verts, dits tels ; jugés par mutation | |

Aucun commit d'essais ne touche `src/` ni `tools/`. Les sept messages portent les deux lignes de fin. L'essai refondu cite sa forme d'avant et n'est
qu'élargi ; son titre gagne « à chaque tic ». L'essai de m1 échoue d'abord parce que `garderOrdre` n'est pas exportée, non par le défaut ; la mutation
M1 montre qu'il voit aussi le défaut.

**Celles de l'auteur** : `mutations-s2a2.mjs`, **77 sur 77 prises**, dont les dix neuves, chacune par l'essai de son défaut.

**Les miennes**, 12 sur les corrections : 6 prises, 5 survivent (n2), 1 équivalente.

| Mutation | Sort |
|---|---|
| Y2, Y3 (Poussée : second bout pris en (x2, y) ; le plus loin des deux bouts) | prises |
| Y5 (boucle dite fermée, premier bout mort) | prise |
| Y8, Y9 (le compte oublie le joueur ; il compte les Routes) | prises |
| Y11 (la sonde compte avant de poser) | prise |
| Y1, Y4, Y6, Y7, Y10 | **survivent** (n2) |
| Y12 (le compte n'est pas remis à zéro) | équivalente : une lecture de trop, puis le même état |

## 4. Suite complète

Lue par `gh api`, job 159699675956 du run 51663942254, à 1cba65ad : 3 201 essais, 3 195 passent, **6 échouent**, aucun sauté. Ce sont les six de la
dette nommée : coupe de tronc contournée, vraie boucle, exploration clairsemée, les deux famines du tiers lointain, trésor à deux nutriments
(05807ab). Aucun intermittent. Mêmes chiffres au run 51657064264 (7fc2cf3b). `npm run verifier`, ici : code 0, 247 fichiers.

L'essai « l'état d'un Relier se garde » prend 45 s à la CI, au lieu de 3.

## 5. Mineurs neufs

**n1, une jumelle qui a servi garde les champs d'une autre épingle.** `copierDansValeur` (`monde.js`, écrite au J2) recopie les champs de la source,
sans ôter ceux qu'elle n'a pas. Si la jumelle tenait un Relier au même rang qu'un Appel de la partie, cet Appel y garde `x2`, `y2` et `chemin` :
l'empreinte diffère.
- *Sans effet sur le jeu* : 12 copies sur 1 190, toutes rendues égales au bout de 60 tics par le seul retrait de ces champs. Chaque lecture de ces
  champs suit un test du type.
- *Pourquoi le dire* : S1-2a3 garde l'épingle après la jonction, donc ces copies peuvent devenir plus fréquentes, et un essai qui compare une jumelle
  réemployée échouerait sans défaut de règle.
- *Reproduire* : copier dans une jumelle une partie dont la première épingle est un Relier, puis la même partie quand cette épingle est un Appel ;
  comparer les empreintes.
- *Attendu* : rendre une copie neuve quand la source n'a pas les mêmes champs. Essayé dans une copie jetable (une ligne à la fin de
  `copierDansValeur`) : 0 écart sur 608 copies. Non éprouvé contre les essais d'allocation.

**n2, cinq gardes sans essai.** Le code est juste ; ces mutations changent le jeu et passent `tests/relier-s1.test.mjs` (24 sur 24).

| Mutation | Ce que l'essai ne voit pas | Attendu |
|---|---|---|
| Y10, le compte ne lit que la première épingle | D1 reviendrait dès qu'un Appel précède le Relier | un Appel posé avant le Relier dans l'essai des treize reprises |
| Y1, second bout de la Poussée pris en (x, y2) | les deux bouts de la scène ont le même x | un second bout décalé en x |
| Y4, la Poussée ne vise que le second bout | l'autre Appel est plus loin du premier bout que le second bout | un Appel plus près |
| Y6, boucle dite fermée quand le second bout est mort | seul le premier bout meurt | la même scène, l'autre bout |
| Y7, second bout mort repris près du premier | de même | de même |

Entre-temps, S1-2a3 a été rendue sur `j3` (tête 970f38d0). J'y ai rejoué ces cinq mutations, Y6 à sa forme nouvelle, sur quatre fichiers d'essais
(Relier, Route, commandes, format de la trame, 80 essais) : elles **survivent toutes**. `copierDansValeur` (n1) n'y a pas changé.

## 6. Au directeur

1. **n1 et n2** : proposés aux corrections de S1-2a3, qui a retouché ces mêmes lignes. Aucun des deux ne retient S1-2a2.
2. **L'ordre des tâches.** S1-2a3 a commencé (97fa9032) avant que cette contre-épreuve soit inscrite.
3. **Le registre.** `verif-j3 --taches` cite encore la première contre-épreuve (« renvoyé ») pour les deux tâches de S1-2a2. Même cause que pour
   S1-1d, S1-1f et S1-2a1, déjà dite dans `contre-s1-2a1-b.md` : l'outil lit « corrections (décision 70 f) » comme un second code. J'ai gardé cette
   forme.

## 7. Non vérifié

- La vraie page : ces corrections ne touchent que la logique et la sonde.
- La Poussée d'un corps à plusieurs cœurs vers un Relier : le cœur qui paie reste le plus proche du premier bout, comme l'auteur l'écrit et le renvoie
  au directeur.
- Les critères de 164 (f) et (g) sous leurs vraies règles : c'est l'objet de la contre-épreuve de S1-2a3.
