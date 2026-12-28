# Allèles de la première pioche — chiffres d'arène, signature, distinction

Cahier du jalon 2, § 3.10.14 et J2-27 ; lot E, tâche 6. **Statut : provisoire, sans verdict.** Les parties de J2-27 (b)
et (c) doivent être jouées par l'expert du lot L, qui n'existe pas encore sur cette branche : tous les chiffres
ci-dessous viennent du joueur scripté de la scène de référence (celui de J1-06 et J1-20), que le cahier publie « à côté,
sans valeur de verdict ». Ils seront rejoués avec l'expert par le lot L ; la distinction de Rythme et de Largeur (J2-27 d)
ne dépend pas du joueur et vaut telle quelle sur l'état actuel du code.

Toutes les parties tournent dans le conteneur partagé (4 cœurs), sous `nice -n 19`, trois à la fois : 32 sorties JSON en
672 s de mur, **sous charge**.

## Commandes

```
node tools/alleles.mjs parties --locus L --allele A --graines 1-10 --sortie d/parties_L_A_1-10.json   (et 11-20 ; locus −1 : sauvage)
node tools/alleles.mjs rythme  --allele A --graines 1-20 --sortie d/rythme_A.json                     (A de 0 à 3)
node tools/alleles.mjs largeur --allele A --graines 1-20 --sortie d/largeur_A.json                    (A de 0 à 3)
node tools/alleles.mjs assembler --dossier d          → assets/pioche/chiffres.json et le résumé (signatures, distinction)
node tools/alleles.mjs planches                       → assets/pioche/<locus>-<allele>-A.png et -B.png
```

Les parties : place de référence, objectif ouvrage, l'allèle exprimé dès le tic 0 (génome porté), 9 000 tics, graines 1
à 20 appariées avec le sauvage. Intervalles : à 95 %, de la moyenne des écarts appariés (allèle − sauvage), t de Student
à n − 1 degrés, rapportés à la moyenne du sauvage.

## (c) Chiffres d'arène des cartes

Allèle moins sauvage, moyenne des 20 graines ; cellules / matière du corps (Σ des nutriments) / nourriture laissée
(Σ des restes des gisements). Les mêmes valeurs, non arrondies, sont dans assets/pioche/chiffres.json (clé locus, puis
allèle, puis t300, t600, t900).

| Allèle | 300 s | 600 s | 900 s |
|---|---|---|---|
| Maillée | -67.8 / -155.2 / 92.1 | -11.8 / -191.6 / -274.8 | -39.5 / -419.9 / -341.6 |
| Fidèle | -17.6 / -47.8 / 15.0 | 44.7 / -45.5 / -153.8 | 13.8 / -175.2 / -169.2 |
| Tranchante | -53.5 / -105.0 / 182.4 | -182.9 / -151.5 / 615.7 | -130.4 / 167.5 / 760.4 |
| Tachycarde | -7.4 / -20.2 / 13.5 | -20.1 / -60.6 / 95.4 | -21.6 / -18.3 / 90.1 |
| Bradycarde | 3.9 / 17.9 / -16.1 | 18.0 / 22.4 / -45.8 | 0.8 / -3.5 / -29.1 |
| Arythmie | -20.8 / -41.1 / -3.5 | -33.8 / -99.1 / -31.2 | -75.0 / -114.0 / -33.5 |
| Filamenteuse | -55.8 / -110.5 / 230.2 | 19.2 / 43.3 / 140.1 | 27.4 / 52.6 / 23.9 |
| Nappe | 13.3 / -111.4 / 208.7 | -87.4 / -94.3 / 375.0 | 15.9 / 103.6 / 256.2 |
| Éclaireuse | 16.1 / 29.5 / -41.2 | 267.8 / 63.1 / -656.1 | -169.7 / -301.8 / -344.3 |
| Fermentation | -62.6 / -192.2 / 418.8 | -77.1 / -119.8 / 990.9 | 65.3 / 225.3 / 817.1 |
| Charognard | 0.0 / 0.0 / 0.0 | 0.0 / 0.0 / 0.0 | 0.0 / 0.0 / 0.0 |

Charognard est identique au sauvage, graine pour graine : la place de référence n'a pas de détritus de proie, et le
paramètre de Charognard n'est lu par aucune règle du J1 (voir le rapport du lot, § écarts).

## (b) Signature à 300 s, joueur scripté (publiée sans verdict)

Écart = |allèle − sauvage| / |sauvage| sur les moyennes des 20 graines ; entre crochets, l'intervalle apparié de
l'écart signé. La teinte de paroi (src/peau/) n'est pas calculée par cet outil (hors du verdict, § 0.5 décision 11).
Largeur des fronts : moyenne sur les graines où au moins une Avancée est visible à 300 s (n donné).

| Allèle | Longueur/ACM | Largeur des fronts | Période | Part de mucus | Une composante ≥ 15 % |
|---|---|---|---|---|---|
| Maillée | 1,9 % [−5,7 ; 2,0] | 19,6 % (n 2) | 0 | 62,0 % [−73,0 ; −51,0] | oui (mucus) |
| Fidèle | 2,8 % [−6,4 ; 0,8] | 21,0 % (n 5) | 0 | 34,1 % [−46,8 ; −21,3] | oui (mucus) |
| Tranchante | 1,8 % [−4,3 ; 0,7] | 19,3 % (n 9) | 0 | 0,4 % [−20,2 ; 19,4] | oui (fronts, n 9, intervalle [−14,2 ; 32,9]) |
| Tachycarde | 0,5 % | 1,8 % (n 4) | 50 % (30 contre 60 tics) | 1,2 % | oui (période) |
| Bradycarde | 1,1 % | 12,7 % (n 8) | 100 % (120 contre 60) | 1,7 % | oui (période) |
| Arythmie | 2,5 % | 29,6 % (n 8) | 0 (période de base 60) | 1,4 % | oui (fronts, intervalle [−21,3 ; 34,9]) |
| Filamenteuse | 3,5 % [0,3 ; 6,6] | aucune Avancée visible (n 0) | 0 | 13,4 % [−25,4 ; −1,4] | non |
| Nappe | 2,2 % | 16,4 % (n 9) | 0 | 35,7 % [17,6 ; 53,7] | oui (mucus) |
| Éclaireuse | 0,7 % | 3,6 % (n 4) | 0 | 4,4 % | non |
| Fermentation | 2,6 % | 3,9 % (n 4) | 0 | 7,2 % | non |
| Charognard | 0 | 0 | 0 | 0 | non |

Sauvage : Longueur/ACM 1,049 ; largeur des fronts 2,779 (n 12) ; période 60 tics ; part de mucus 0,133.

Les écarts de largeur des fronts portent sur peu de graines (2 à 9) et leurs intervalles contiennent 0 : ils ne
distinguent rien de façon sûre. La période d'Arythmie est publiée à sa valeur de base (org.P.periodePouls) : la période
tirée battement par battement n'est pas lue par la mesure (voir le rapport du lot).

## (d) Distinction

| Locus | Allèle | Mesure | Allèle | Sauvage | Écart signé [IC 95 %] | Seuil 15 % |
|---|---|---|---|---|---|---|
| Plasticité | Maillée | Longueur/ACM à 300 s (sur b, scripté) | 1,030 | 1,049 | −1,9 % [−5,7 ; 2,0] | manque (provisoire) |
| Plasticité | Fidèle | idem | 1,020 | 1,049 | −2,8 % [−6,4 ; 0,8] | manque (provisoire) |
| Plasticité | Tranchante | idem | 1,030 | 1,049 | −1,8 % [−4,3 ; 0,7] | manque (provisoire) |
| Rythme | Tachycarde | revenu cumulé 150–300 s après la coupe (disqueNourri) | 416,2 | 329,6 | +26,3 % [26,2 ; 26,3] | tenu |
| Rythme | Bradycarde | idem | 299,1 | 329,6 | −9,3 % [−9,3 ; −9,2] | manque |
| Rythme | Arythmie | idem | 339,9 | 329,6 | +3,1 % [3,0 ; 3,2] | manque |
| Largeur | Filamenteuse | tics jusqu'à gisementAtteint (avancee), 20/20 atteints | 1 060 | 1 117,5 | −5,1 % [−14,4 ; 4,1] | manque |
| Largeur | Nappe | idem, 20/20 atteints | 2 132 | 1 117,5 | +90,8 % [80,1 ; 101,5] | tenu |
| Largeur | Éclaireuse | idem, 20/20 atteints | 1 117,5 | 1 117,5 | 0 (identique graine à graine) | manque |
| Métabolisme | Fermentation | critère des 900 s (décision 47) : gain apparié ≥ 15 % de cellules ou de matière (§ ci-dessous) | matière 1 370,9, cellules 884,2 | matière 1 145,6, cellules 818,95 | matière +19,7 % [4,6 % ; 39,2 %], cellules +8,0 % [−12,0 % ; 24,4 %] | tenu (matière) |
| Métabolisme | Charognard | idem | identique au sauvage graine à graine | | 0 % | manque |

Notes de lecture :
- Rythme : disqueNourri n'a pas de Pont visible à 150 s ; dans les 80 parties, l'arène coupe la cellule de la veine de
  plus grand Q (9 cellules coupées par couperSegment), le repli que le cahier prévoit. La scène est sans aléa de joueur :
  les graines donnent des revenus presque égaux, d'où les intervalles très étroits.
- Largeur : dans la scène avancee, le gisement de (52, 20) n'est pas révélé au tic 0 ; l'Appel de gisement est refusé
  (« invalide ») dans les 80 parties, et l'arène pose au tic suivant l'Appel sans type sur la même case (Choix, au
  rapport). Éclaireuse donne exactement le sauvage : ses paramètres (rayons d'exploration, coût d'exploration) ne sont
  lus par aucune règle du J1 (au rapport, écarts).
- Plasticité : la distinction sur Longueur/ACM manque pour les trois allèles avec le joueur scripté ; la Plasticité se
  voit en revanche sur la part de mucus (Maillée, Fidèle) et dans les chiffres (c). Verdict au lot L, avec l'expert.

Ligne Allèles du § 2.4 (« recalibré ou retiré ») : candidats, sous réserve du rejeu par l'expert : Bradycarde, Arythmie,
Filamenteuse, Éclaireuse (d) ; Maillée, Fidèle, Tranchante (d, provisoire) ; Filamenteuse, Éclaireuse, Fermentation,
Charognard (b, provisoire). Le retrait est arrêté par le directeur.

## Planches

assets/pioche/<locus>-<allele>-A.png (sauvage) et -B.png (allèle), graine 1, 300 s, place de référence, objectif
ouvrage, joueur scripté, même échelle (4 pixels par cellule), rendu de tools (image de la maille, pas la peau). Les onze
planches A sont la même image (le sauvage de la graine 1), copiée sous chaque nom pour que chaque paire se lise seule.

## Critère des 900 s de Métabolisme (second passage du J2, 08/12 ; décision 47)

Décision 47 du directeur : « gain d'au moins 15 % de cellules ou de matière à 900 s, allèle contre sauvage, 20 graines
appariées ». Lecture codée (tools/alleles.mjs, `critereMetabolisme`, essai tests/alleles-metabolisme.test.mjs) : pour
chaque grandeur, gain = moyenne des différences appariées (allèle − sauvage, graine par graine) / moyenne du sauvage ;
entre crochets, le plus petit et le plus grand écart relatif d'une graine ((a − s)/s). Le critère vaut si l'un des deux
gains atteint 0,15 sur 20 graines appariées.

Parties rejouées sur 8ea22e7 (place de référence, objectif ouvrage, joueur scripté, 9 000 tics, graines 1 à 20) :
`nice -n 19 node tools/alleles.mjs parties --locus L --allele A --graines 1-10|11-20 --tics 9000 --sortie …` pour le
sauvage (L = −1), Fermentation (4, 1) et Charognard (4, 2), six tranches lancées ensemble : environ 2 min de mur, **sous
charge** (4 cœurs partagés). Le jugement vient de `critereMetabolisme` sur ces sorties ; il est écrit dans
assets/pioche/chiffres.json (clé `critere900` de 4/1 et 4/2 ; les clés t300, t600, t900 restent celles du premier passage).

| Allèle | cellules : gain [min ; max] | matière : gain [min ; max] | Verdict |
|---|---|---|---|
| Fermentation | +7,97 % [−11,99 % ; +24,44 %] | **+19,67 %** [+4,58 % ; +39,20 %] | tenu (matière) |
| Charognard | 0 [0 ; 0] | 0 [0 ; 0] | manque |

Charognard donne exactement le sauvage sur les 20 graines (comme au premier passage). Cause non mesurée ici ;
hypothèse à vérifier : son effet (la richesse des détritus) ne s'exerce pas sur cette place pendant ces parties. Chiffres du joueur scripté, à rejouer avec
l'expert du lot L ; aucun seuil n'est recalé.


## Chiffres et planches de l'arène de l'expert (décision 92 d, lot d92)

assets/pioche/chiffres.json et les 22 planches sont refaits par `tools/pioche-cartes.mjs` sur l'arène de J2-27 avec
l'expert (place de référence, objectif ouvrage, 9 000 tics, graines 1 à 20 ; run GitHub Actions 48710017245, relevés
docs/v2/j2/batteries/d92-J2-27-run48710017245.jsonl, 0,76 heure-cœur) : les tables (c) et les planches ci-dessus, tirées
du joueur scripté, sont remplacées, et la clé `critere900` (décision 47, joueur scripté) n'est plus dans la table : son
jugement reste écrit plus haut, dans ce document. Rapport : docs/v2/j2/lot-d92.md.
(Refaits le 26 décembre, lot T2b-1a : la Poussée de l'expert fait son chemin, décision 182 a du J3 ; run 51910856121,
docs/v2/j2/batteries/t2b1a-J2-27-run51910856121.jsonl, mêmes parties ; remplacés depuis.)
(Refaits le 27 décembre, lot T3-2 : l'expert rend un bras par le bout, décision 242 b du J3 ; run 52122184346,
docs/v2/j2/batteries/t32-J2-27-run52122184346.jsonl, mêmes parties ; les cartes lisent ceux-là.)
