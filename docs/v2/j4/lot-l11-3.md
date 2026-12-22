# Lot L11, tâche 3 : relevé, Scripté et parade écrite du Noir (rapport)

Cahier du J4 : § 7.2 étape 3, § 4.1.2 (la règle des leviers), § 4.9.1 (fiche du Noir : le Scripté, la parade, les
contournements, les leviers) ; J4-44, J4-47 et la ligne du Noir des critères. Branche `j4`, partie de 2a5ddfe. Agent :
agent du lot L11, tâche 3.

**En une phrase** : le Scripté du Noir, sa parade écrite et l'outil du lieu sont faits et essayés (J4-47, 9 essais) ; le
Scripté **perd les dix graines** (verdict J4-47 : 0 sur 10) ; la cause est mesurée : **l'Œil n'existe pas dans la logique**
(point 4 de L11-1b, jamais fait), si bien que le bras « privé de l'Œil » joue la même partie au bit près (empreintes
finales identiques sur les dix graines), et, dans le dessin du lieu, un seul Œil ouvert d'un delta qui n'est pas une calcite
ne voit pas la calcite 9 (corrigé après contre-épreuve, § 11 D1 ; forme d'avant : « le dessin du lieu met la calcite 9 hors
de portée de tout cône d'Œil possible », faux : une calcite touchée porte un delta). Un seul levier a été essayé (le 1, hors
dépôt, 0 sur 10). Le critère « un levier à la fois ; après trois sans succès, au directeur » (§ 4.1.2) est **non atteint :
arrêté au premier levier**, et l'arrêt est porté au directeur, à qui il revient (§ 5, § 9, § 11 m4).

## 1. Commits

| Commit | Contenu |
|---|---|
| 9f255c5 | essai d'abord : tests/j4-scripte-noir.test.mjs (J4-47, 9 essais) ; vu échouer : politique-noir.js, scripte-noir.mjs, `porteeCone` absents |
| 6800d60 | essai corrigé avant le code : la fabrique des trames de J4-47 reçoit W et H (la fabrique les exige) ; forme d'avant citée dans l'essai (`({ proprio: …, coeurs: …, jetons: …, revele: true, tic: 59, ...extra })` à 9f255c5) |
| 85d97eb | le code : src/interface/automates/politique-noir.js, tools/automates/scripte-noir.mjs, tools/arene-actes34.mjs (automate `scripte`, options, relevé, `garder`), tools/verif-lieux-j4.mjs (variantes, relevé étendu, `--verdict`, `--prochain`, `--dessin`, `--levier`) |
| le commit « v2 : L11-3, Scripté du Noir, relevé, verdict et rapport » | les relevés docs/v2/j4/verif-noir-l11-3-{releve,complet,sans-oeil,levier1}.jsonl, ce rapport, la ligne du registre |

Avant 85d97eb, les essais (1) à (7) passaient déjà (politique écrite), (8) et (9) échouaient (« releve » inconnu,
`porteeCone is not a function`) ; à 85d97eb, 9 sur 9.

## 2. Fait

1. **Le Scripté du Noir** (src/interface/automates/politique-noir.js, lit la trame seule : LU champs 1, 3, 7, 9, 10, 11,
   15, 24, 30, 41, 61, 64 ; commandes `appeler`, `vouer`, `pioche`). Il décide à sa première trame (datée 1 200 : le
   départ est pré-simulé) puis aux fins de pouls, dans l'ordre de la fiche § 4.9.1 :
   pioche ; vouer l'Œil (vocation 7) sur un site mûr qui porte la carte, une fois, sauf sous `sansOeil` ; Soin d'un site
   d'Éventail non mûr (la classe lue au champ 15 depuis la correction m3, § 11 ; avant : tout site de delta), une fois ; à 6 gisements vus (hors ceux du départ), tous les jetons libres vers la première calcite
   non tenue ; la parade ; une calcite vue non tenue reçoit un Appel de gisement, puis le flocon vu le plus proche d'elle
   (sauf sous `sansCalibre`) ; sinon des Appels d'étendue sur les pics d'odeur (15, champ 61) des gisements non vus, le
   plus proche d'abord, à DISTANCE_MIN_APPEL = 20 cellules au moins et PORTEE_APPEL = 275 au plus du cœur, jamais près
   d'une cellule étrangère.
2. **La parade écrite** (`paradeNoir`, options `parade`) : quand une intention d'une autre souche (champ 24) tombe à 3
   cellules au plus du segment cœur → calcite (calcite tenue ou épinglée), un Appel d'étendue à 8 cellules du milieu du
   segment, du côté opposé, une fois par 600 tics. Essai (7) ; dans les dix parties, elle ne s'est jamais déclenchée
   (aucune calcite épinglée sous une intention d'Azur : `complet` et `releve` ont les mêmes empreintes, § 3).
3. **L'automate** tools/automates/scripte-noir.mjs (`creerScripteNoir(options, relever)`) et l'arène des actes III et IV
   (`AUTOMATES_ACTES34 = ['inerte', 'minimal', 'scripte']`, `SCRIPTES_ACTES34 = { noir }`, refus nommé pour un lieu sans
   Scripté).
4. **L'outil du lieu** tools/verif-lieux-j4.mjs : variantes `sansJoueur`, `minimal`, `releve` (Scripté sans parade),
   `complet`, `sansOeil`, `sansCalibre` (forme d'avant citée dans l'outil) ; le relevé par partie ajoute, pour le Scripté,
   le front par minute, les vus par ronde de 1 800 tics, l'Éventail et les sites de delta à la première trame, les
   calcites par minute (cellules tenues, D du chemin le plus large depuis le cœur), les revenus par pouls, le compte des
   commandes et les vœux d'Œil ; `--verdict` (J4-47 : graines 1 à 10, chacune gagnée avant 7 200, médiane des tics de
   victoire) ; `--prochain` (le levier suivant dans l'ordre du § 4.9.1, le directeur après trois leviers sans succès) ;
   `--dessin` (`porteeCone`, § 4).
5. **Les relevés** : Scripté sans parade (`releve`), Scripté complet, Scripté privé de l'Œil (`sansOeil`), graines 1 à 10 ;
   le levier 1 sur une copie jetable (§ 5).

## 3. Relevé (graines 1 à 10, porté type, 7 210 tics au plus)

Les trois variantes `releve`, `complet` et `sansOeil` donnent **les mêmes parties** : mêmes empreintes finales sur les dix
graines (commande au § 6). Une table vaut donc pour les trois :

| Graine | Issue | Tic du 6e vu | Vus (fin, liste de 8) | Calcite 9 / 10 (cellules à la fin) | Cellules (fin) | Azur (fin) | Commandes |
|---|---|---|---|---|---|---|---|
| 1 | perdu, finDatee 7199 | 2091 | 8 | 0 / 0 | 388 | 11 | 9 appeler |
| 2 | perdu, finDatee | 1863 | 8 | 0 / 0 | 503 | 17 | 9 appeler |
| 3 | perdu, finDatee | 2660 | 8 | 0 / 0 | 371 | 19 | 9 appeler |
| 4 | perdu, finDatee | 2795 | 8 | 4 / 0 (calcite 9 révélée au tic 5355, D 7,6) | 478 | 21 | 25 appeler, 1 pioche |
| 5 | perdu, finDatee | 2337 | 7 | 0 / 0 | 306 | 23 | 9 appeler |
| 6 | perdu, finDatee | 2223 | 7 | 0 / 0 | 316 | 16 | 9 appeler |
| 7 | perdu, finDatee | 2062 | 8 | 0 / 0 | 548 | 5 | 9 appeler |
| 8 | perdu, finDatee | 2238 | 8 | 0 / 0 | 557 | 6 | 9 appeler |
| 9 | perdu, finDatee | 3401 | 8 | 0 / 0 | 315 | 37 | 9 appeler |
| 10 | perdu, finDatee | 2647 | 8 | 0 / 0 | 396 | 17 | 9 appeler |

Lecture :

- **La moitié « voir » de l'objectif est tenue par le Scripté** : le 6e gisement vu tombe entre les tics 1863 et 3401
  (médiane 2 287,5), 7 ou 8 vus à la fin. Les Appels d'étendue sur les pics d'odeur suffisent : l'odeur est publiée à
  chaque cellule (champ 61), le Scripté voit tous les gisements odorants dès sa première trame.
- **La moitié « tenir les calcites » n'est jamais tenue** : sans odeur (odorat 0) et sans Œil, une calcite ne se révèle
  que si la croissance passe à 6 cellules d'elle ; c'est arrivé une fois (graine 4, calcite 9, tic 5355) ; le Scripté
  l'a alors appelée (16 Appels de plus), 4 cellules dessus à la fin, D 7,6 sur le chemin, loin des 100 demandés.
- **Aucun vœu d'Œil** (`voeuxOeil` vide partout) : la vocation 7 n'existe pas (VOCATIONS_SITE n'a que les codes 1 à 6),
  aucune carte 7 dans la pioche, aucun site de delta à la première trame (`eventail0` : aucun Éventail, aucun site).
- Le front (distance au départ de la cellule la plus loin, par minute) finit entre 46 et 55 cellules ; les calcites
  sont à 44,2 (9) et 50,8 (10) du départ, mais aucune odeur n'y mène.
- Le M du trésor est à 0 à la fin des dix parties (M du corps 16,3 à 22,1) ; l'économie du Noir n'a pas été relue ici.

Verdict (`--verdict`) : `{"critere":"J4-47","graines":[1,10],"ok":false,"gagnees":[],"perdues":[1,2,3,4,5,6,7,8,9,10],
"manquantes":[],"mediane":null}`.

**Œil nécessaire (J4-54, contournement `sansOeil` ; rangé sous J4-47 avant la contre-épreuve, § 11 m4)** : non démontrable. `sansOeil` perd aussi 10 sur 10, mais parce que
`complet` ne peut pas vouer l'Œil : les deux bras sont la même partie. Le critère « le Scripté privé de l'Œil perd » est
vrai à vide ; il ne dit rien de la notion.

## 4. Le dessin du lieu (relevé `--dessin`, porteeCone)

L'Œil de la fiche (§ 3.12.2 : cône de 25 cellules, Dial 125 en pas 5/7) s'ouvre d'un site de delta ; un delta n'existe
que sur la couronne ]r + 1,5 ; r + 4,5] d'un gisement touché (src/logique/deltas.js). `porteeCone` mesure, pour chaque
calcite et chaque autre gisement, la plus courte distance de Dial (murs et coins fermés) du disque du gisement et de sa
couronne à une cellule de la calcite ; `porte` si la couronne est à 125 au plus.

| Calcite | Meilleure origine | Disque | Couronne | Porte |
|---|---|---|---|---|
| 9 (22, 30) | gisement 3 (57, 28) | 159 | 135 | non |
| 9 | gisement 0 (57, 57), le départ | 209 | 185 | non |
| 10 (30, 14) | gisement 3 | 143 | 119 | oui, au meilleur cas seulement (un delta au bon endroit de la couronne) |
| 10 | gisement 0 | 249 | 225 | non |

Les autres paires d'une calcite et d'un gisement qui n'est pas une calcite sont plus loin : couronnes de 202 à 440, disques
de 226 à 464 (plages par colonne, corrigées après contre-épreuve, § 11 m6 ; forme d'avant : « de 202 à 464 », qui mêlait le
minimum des couronnes et le maximum des disques). Ce qui est mesuré : **un seul Œil, ouvert d'un delta qui n'est pas une
calcite, ne voit pas la calcite 9** (meilleure couronne 135 > 125), et la phrase de la fiche « un Œil vers (42, 32) … les voit
toutes deux » suppose un delta près de (42, 32), où il n'y a aucun gisement. **Une calcite touchée porte aussi un delta**
(deltas.js et etatSites de sites.js ne filtrent pas la nature du gisement) : de la calcite 10, le cône porte jusqu'à la
calcite 9 (disque 76, couronne 52), et réciproquement. Une chaîne de deux Œils, gisement 3 → calcite 10 (couronne 119, au
meilleur cas) puis calcite 10 → calcite 9 (couronne 52), est donc possible sous le § 3.12.2, données inchangées ; elle
n'est pas mesurée en partie (elle demande un Éventail sur la couronne de la calcite 10, une fois celle-ci touchée). Forme
d'avant de ce paragraphe, fausse (§ 11 D1) : « **Aucune origine possible ne porte le cône jusqu'à la calcite 9** […]. Le
dessin contredit la fiche sous les règles écrites. »

Avec le levier 1 (calcites rapprochées de 5 cellules du départ : 9 en (26, 33), 10 en (33, 18)) : calcite 9 couronne 121
(porte), disque 145 ; calcite 10 couronne 96, disque 120 (porte des deux) ; d'une calcite à l'autre, couronne 45, disque 69.
Après la contre-épreuve, ces chiffres se refont par `--dessin --levier 1`, sans toucher noir.json (§ 11 m6).

## 5. Leviers (§ 4.1.2, § 4.9.1)

`--prochain` sur les relevés `complet` et `sansOeil` rend `{"prochain":{"levier":1},"levier":{"numero":1,"texte":"calcites
rapprochées de 5 cellules du départ"}}`.

**Levier 1, essayé seul, hors dépôt** (copie jetable de j4 à 85d97eb, src/logique/lieux/noir.json changé dans la copie
seule ; la donnée du dépôt n'a pas changé) : Scripté complet, graines 1 à 10, relevé docs/v2/j4/verif-noir-l11-3-levier1.jsonl
(en-tête `levier: 1`). **0 sur 10**. Les graines 1 à 3 et 5 à 10 finissent comme avant (mêmes cellules à la fin, mêmes
9 Appels ; les empreintes diffèrent, la carte ayant changé) ; graine 4 : calcite 9 révélée au tic 4969 (au lieu de 5355), 8 cellules dessus, D 25,9 à la fin.

**Pourquoi je n'ai pas essayé les leviers 2 à 4** : la cause mesurée n'est pas un réglage mais une règle absente. Tant que
l'Œil n'existe pas, `complet` et `sansOeil` sont la même partie. Le critère du § 4.1.2 (« un levier à la fois […] ; après
trois leviers sans succès, le directeur tranche ») n'est donc **pas atteint : arrêté au premier levier** ; la décision de
l'arrêt revient au directeur (§ 9 point 6). Corrigé après contre-épreuve (§ 11 m4) ; forme d'avant : « si un levier
faisait gagner le Scripté, le bras privé de l'Œil gagnerait autant, et le levier 5 […] défait le levier 1. Aucun ordre des
leviers ne peut tenir J4-47 sans l'Œil. » Ce motif dépassait le texte : J4-47 ne demande que la victoire du Scripté complet
sur les graines 1 à 10 ; la défaite de `sansOeil` relève de J4-54 (≥ 18 graines sur 20), et le levier 5 ne vient que si
`sansOeil` gagne. Jouer les leviers 2 à 4 coûte peu (environ 3 minutes sous charge par levier, `--levier n` les applique
depuis la correction m6) ; je ne les joue pas sans la décision.

## 6. Mesures et commandes

Toutes au conteneur sous `nice -n 19`, au plus deux processus lourds à la fois ; les temps sont **sous charge** (la file
de j3 tournait, charge 1,9 à 4,6).

| Quoi | Valeur | Commande |
|---|---|---|
| Essais J4-47 | 9 sur 9 | `nice -n 19 node --test tests/j4-scripte-noir.test.mjs` |
| Essais touchés | 62 essais, 61 passent ; seul échec : J4-72 (a), le registre sans la tâche L11-3 avant ce commit | `nice -n 19 node --test tests/frontiere.test.mjs tests/j4-pilotage.test.mjs tests/automates.test.mjs tests/formes-etat.test.mjs tests/j4-scripte-noir.test.mjs tests/j4-noir.test.mjs tests/j4-porte-type.test.mjs` |
| Essais de l'arène des actes III et IV | 111 sur 111 (254 s sous charge) | `nice -n 19 node --test tests/j4-lieu-seul.test.mjs tests/j4-lieux.test.mjs tests/j4-objectifs.test.mjs tests/outils-diagnostic.test.mjs` |
| Relevé, Scripté sans parade | 0 sur 10 ; 141 s sous charge | `nice -n 19 node tools/verif-lieux-j4.mjs --lieu noir --variante releve --graines 1-10 --essai l11-3-releve` |
| Scripté complet | 0 sur 10 ; 148 s sous charge | `nice -n 19 node tools/verif-lieux-j4.mjs --lieu noir --variante complet --graines 1-10 --essai l11-3-complet` |
| Verdict J4-47 | ok false, perdues 1 à 10, médiane null | `nice -n 19 node tools/verif-lieux-j4.mjs --lieu noir --verdict docs/v2/j4/verif-noir-l11-3-complet.jsonl` |
| Privé de l'Œil | 0 sur 10 ; 118 s sous charge | `nice -n 19 node tools/verif-lieux-j4.mjs --lieu noir --variante sansOeil --graines 1-10 --essai l11-3-sans-oeil` |
| complet, releve et sansOeil identiques | empreintes finales égales sur les 10 graines | lecture des trois .jsonl, champ `empreinteFin` |
| Levier suivant | levier 1 | `node tools/verif-lieux-j4.mjs --lieu noir --prochain docs/v2/j4/verif-noir-l11-3-complet.jsonl docs/v2/j4/verif-noir-l11-3-sans-oeil.jsonl` |
| Dessin | § 4 | `nice -n 19 node tools/verif-lieux-j4.mjs --lieu noir --dessin` |
| Levier 1 (copie jetable) | 0 sur 10 ; 118 s sous charge | dans la copie : `nice -n 19 node tools/verif-lieux-j4.mjs --lieu noir --variante complet --graines 1-10 --essai l11-3-levier1 --levier 1` |
| Codes de la trame | ok | `nice -n 19 node tools/verif-j4.mjs --codes` |
| Vérificateur | 242 fichiers, syntaxe correcte | `nice -n 19 npm run verifier` |
| Suite complète | CI 50583100874, « Vérification » de la poussée de c96612d : 2619 essais, 2613 passent, les six de la dette nommée, aucun R2 ; § 10 | `gh api repos/…/actions/runs?branch=j4`, puis ses jobs et leurs journaux |

## 7. Écarts

- **E1, étape 5 de la fiche réduite à « épargner »** : le Troc demande la position du fantôme (champ y), que le Scripté ne
  lit pas ; noté en tête de politique-noir.js.
- **E2, étape 7 littérale** : les Appels d'étendue ne visent que les pics d'odeur des gisements non vus ; une fois tous
  vus, le Scripté n'appelle plus rien (9 Appels par partie). Une première version tenait aussi les gisements révélés ;
  ôtée, car hors de la fiche et contraire à l'essai de `sansCalibre`.
- **E3, champs 61 et 64 hors des grandeurs affichées** : le Scripté lit `marquesJ4` (odeur) et `gisementsJ4` (nature),
  absents de GRANDEURS_AFFICHEES et de GRANDEURS_J2 (src/interface/grandeurs-affichees.js) ; la règle « le Scripté ne lit
  que ce que l'écran montre » n'est pas tenue pour eux tant que l'écran du J4 ne les montre pas.
- **E4, vocation de l'Œil** : VOCATION_OEIL = 7 vient du § 3.12.1 ; la trame ne le connaît pas encore.
- **E5, chronique non recalée** : sans victoire, pas de médiane ; la chronique du § 4.9.1 n'est pas touchée.
- **E6, trois lectures de la fiche** (non dites avant la contre-épreuve, § 11 m5) : étape 3 tenue jusqu'à 6 gisements vus
  (fiche : 4) ; étape 6 vers la première calcite non tenue (fiche : « la plus maigre ») ; « les odeurs les plus fortes »
  lues au plus près.

## 8. Non fait

- L'Œil (règle, organe, éligibles, scores, trame) : hors de cette tâche (point 4 de L11-1b) ; sans lui, rien ne peut
  tenir J4-47.
- Leviers 2 à 5 : non essayés (§ 5).
- La sonde de mutations propre au Scripté : les mutations sont nommées en tête de l'essai (Appel à moins de 4 cellules du
  corps, vœu sous sansOeil, flocon sous sansCalibre, parade sous parade false, verdict sur 9 graines, levier sauté, coin
  de mur ouvert) ; elles sont à appliquer à la contre-épreuve. (Après la contre-épreuve : celles de la correction, et N1,
  sont appliquées au § 11.)

## 9. Au directeur

1. **Faire l'Œil avant de rejouer l'étape 3** : ouvrir la tâche L11-1c que lot-l11-1b.md § 7 A5 proposait (vocation 7,
   cône de 25 cellules, ρ_ev, fait 24, `revelerCone`, éligibles et scores, la trame) ; la décision 54 a accepté L11-1b
   sans elle.
2. **Trancher le dessin** (récrit après contre-épreuve, § 11 D1) : sous § 3.12.2 et deltas.js, **un seul Œil**, ouvert
   d'un delta qui n'est pas une calcite, ne voit pas la calcite 9 (meilleure couronne 135 > 125, § 4) ; l'Œil vers (42, 32)
   de la fiche n'a pas de delta. Quatre voies, à choisir : (a) bouger les calcites (le levier 1 la met à 121) ; (b) poser un
   gisement odorant près de (42, 32), d'où la fiche pense ouvrir l'Œil ; (c) laisser l'Œil s'ouvrir d'un autre lieu que le
   delta ; (d) **deux Œils en chaîne, données inchangées** : un Œil sur un Éventail du gisement 3 voit la calcite 10
   (couronne 119, au meilleur cas), puis, la calcite 10 touchée, un Œil sur un Éventail de sa couronne voit la calcite 9
   (couronne 52). La voie (d) ne change ni donnée ni règle, mais elle n'est pas mesurée (elle suppose un Éventail mûr sur
   la couronne d'une calcite, et deux vœux d'Œil) ; elle se mesurera quand l'Œil existera. Les voies (a) à (c) changent
   une donnée ou une règle et passent par vous. Forme d'avant : « aucun Œil ne voit la calcite 9 […]. Trois voies ».
3. **Le Troc à l'étape 5** (E1) : dire si le Scripté doit lire le fantôme, ou si l'étape 5 reste « épargner ».
4. **Champs 61 et 64 à l'écran** (E3) : les inscrire aux grandeurs du J4, ou dire que le Scripté ne doit pas les lire.
5. **L'économie du Noir** : le M du trésor finit à 0 dans les dix parties, et D 7,6 à 25,9 sur le chemin d'une calcite tenue,
   loin des 100 de l'objectif ; à relire quand l'Œil existera.
6. **L'arrêt au premier levier** (ajouté après contre-épreuve, § 11 m4) : dire si l'arrêt est accepté, ou si les leviers
   2 à 4 se jouent maintenant (environ 3 minutes chacun) ou après l'Œil ; et si les leviers se cumulent (le § 4.1.2 dit
   « un à la fois », sans dire si le précédent reste).
7. **Le départ pré-simulé ne donne aucun Éventail** (porté par la contre-épreuve, § 7 point 2 ; dit au § 3, non porté
   ici avant) : à la première trame (tic 1 200), aucun Éventail ni site de delta, sur les dix graines (`eventail0`,
   relevés de la correction, § 11). La chronique (« 0:00 … Éventail maturité 8 sur 10 ») et la nécessité (carte Œil avant
   2:00, J4-55) le supposent ; même l'Œil fait, le Scripté n'aurait rien à vouer. Proposition : relever, dès que l'Œil
   existe, la naissance du premier Éventail sans pré-simulation plus longue, puis choisir entre allonger le départ
   pré-simulé (`departSimule.tics`) et changer ses deux Appels ; l'un et l'autre changent une donnée du lieu.
8. **Les écarts du Scripté à la fiche** (dits après contre-épreuve, § 11 m5) : étape 3 tenue jusqu'à 6 gisements vus et non
   4 ; étape 6 vers la première calcite non tenue et non « la plus maigre » ; « les odeurs les plus fortes » lues au plus
   près. Proposition au § 11.
9. **Les leviers 4 et 5 en données** (§ 11 m6) : le levier 4 abaisse n à l'objectif et à sa variante (Choix de la
   correction) ; le levier 5 (« calcites éloignées de 5 cellules de toute odeur ») est refusé par l'outil : la fiche ne dit
   pas dans quelle direction ; à écrire si `sansOeil` venait à gagner.

## 10. La CI de la poussée (décision 53)

- Run 50583100874 (« Vérification », événement push, c96612d), job 156080390210 : `# tests 2619`, `# pass 2613`,
  `# fail 6` ; les six échecs sont ceux de la dette nommée : coupe de tronc contournée (526) et vraie boucle (527),
  exploration clairsemée (646), les deux famines du tiers lointain (648, 649), « trésor : à deux nutriments … base de
  non-régression prise à 05807ab » (2424). Aucun R2.
- Run 50583105003 (même commit, événement pull_request, donc sur un commit de fusion) : les mêmes six, plus J4-72 (a)
  (le registre refuse le commit de fusion que la CI fabrique, « Merge c96612d… into 61ab479… », déjà vu sur le run
  50580443614 de 2a5ddfe) et J2-43 b (allocation de duelMiroir : 532 600 octets pour un seuil de 45 836) ; J2-43 b rejoué
  seul au conteneur : `nice -n 19 node --test --test-name-pattern="J2-43 b" tests/perf-j2.test.mjs`, 4 passent, 0 échoue.
  Je ne touche ni l'un ni l'autre ; le run de la poussée est celui que la décision 53 nomme.

Commande : `gh api "repos/drake-calahan/plasmode/actions/runs?branch=j4"`, puis `…/runs/<id>/jobs` et
`…/actions/jobs/<id>/logs`.

## 11. Corrections après contre-épreuve

Contre-épreuve : docs/v2/j4/contre-l11-3.md (2beca0a), verdict « renvoyé » : un majeur (D1), le critère du § 4.1.2 non
reproduit au sens littéral (m4), cinq autres mineurs (m1, m2, m3, m5, m6). Chaque défaut est rejoué avant d'être corrigé ;
l'essai précède le code (règle 1 du § 8). Commits : essai **f34dffd** (tests/ seul), code **bb8feb9**, puis le commit
« v2 : L11-3, corrections après contre-épreuve, rapport et registre » (docs/ seul). Tous les temps sont **sous charge**
(file de j3 en cours ; charge d'une minute de 1,9 à 5,1 par `uptime`), sous `nice -n 19`, au plus deux processus lourds.

### 11.1 Reproductions

| Défaut | Reproduction (commande, à 2beca0a) | Constat |
|---|---|---|
| D1 | `porteeCone` sur les murs du Noir (partieSeuleActes34, graine 1), la calcite 10 sans sa nature (script hors dépôt) | `{"calcite":9,"gisement":10,"disque":76,"couronne":52,"porte":true}` : **réel**. deltas.js (l. 17 : `if (!gVivant[g] \|\| !gTouche[g] …) continue;`) et etatSites (sites.js l. 83 à 101 : vivant si une cellule a une réserve positive d'un des K nutriments, touché si une cellule est à l'organisme) ne regardent pas la nature |
| m1 | `d >= DISTANCE_MIN_APPEL &&` ôté de `cibleValable`, `node --test tests/j4-scripte-noir.test.mjs` | 9 sur 9 passent : **réel** |
| m2 | `Math.min(b, D)` remplacé par `Math.max(b === Infinity ? 0 : b, D)` dans `cheminLePlusLarge`, même essai | 9 sur 9 passent : **réel** |
| m3 | `grep structures` dans politique-noir.js : la seule occurrence est dans LU | **réel** |
| m4 | registre et relevés : un seul relevé sous levier (`levier1`) ; `--prochain` sur les trois rend `{levier: 2}` | **réel** (lecture du § 4.1.2 et de J4-47, J4-54, citée au § 5) |
| m5 | § 4.9.1 « Scripté pas à pas » contre politique-noir.js, l. 179 (`calcites.find(g => !g.tenu) ?? calcites[0]`) et l. 219 (`nVus < VUS_CALCITE`) | **réel** |
| m6 | `lireOptions` et `principal()` : `o.levier` n'allait qu'à l'en-tête ; `--dessin` : couronnes de 185 à 440, disques de 76 à 464 ; `garder` : `...(garder ? { automate: A } : {})` après la clé `automate` | **réel** |

### 11.2 Corrections

- **D1 (majeur).** `porteeCone` prend désormais pour origine tout autre gisement, calcites comprises, et jamais la calcite
  visée (forme d'avant citée dans l'outil : `if (g.nature === CALCITE) continue;`). Essai J4-47 (10) : deux calcites sur
  une maille fabriquée, chacune origine de l'autre (disque 40, couronne 20), aucune d'elle-même, quatre lignes. Le
  rapport est réduit à ce qui est mesuré (§ 4, « En une phrase », § 9 point 2, chaque fois avec la forme d'avant citée) :
  **un seul Œil, ouvert d'un delta qui n'est pas une calcite, ne voit pas la calcite 9**, et l'Œil vers (42, 32) de la
  fiche n'a pas de delta ; la voie **« deux Œils en chaîne, données inchangées »** (gisement 3 → calcite 10, couronne 119 ;
  calcite 10 → calcite 9, couronne 52) s'ajoute aux voies du § 9 point 2, non mesurée. `--dessin` (bb8feb9) :

  | Calcite | Origine | Disque | Couronne | Porte |
  |---|---|---|---|---|
  | 9 | gisement 3 | 159 | 135 | non |
  | 9 | gisement 0 (départ) | 209 | 185 | non |
  | 9 | **calcite 10** | 76 | 52 | **oui** |
  | 10 | gisement 3 | 143 | 119 | oui (au meilleur cas) |
  | 10 | gisement 0 | 249 | 225 | non |
  | 10 | **calcite 9** | 76 | 52 | **oui** |

  Les seize autres paires (gisements 1, 2, 4 à 8 et 11) : couronnes de 202 à 440, disques de 226 à 464. Sous le levier 1
  (`--dessin --levier 1`) : C9 depuis le gisement 3, couronne 121 ; C10, 96 ; d'une calcite à l'autre, 45.
- **m4 (critère § 4.1.2).** Le critère est dit **« non atteint, arrêté au premier levier, au directeur »** (« En une phrase »,
  § 5, § 9 point 6) ; le motif « aucun ordre des leviers ne peut tenir J4-47 sans l'Œil » est retiré (forme d'avant citée
  au § 5) ; « l'Œil nécessaire » est rattaché à J4-54 (contournement `sansOeil`, ≥ 18 sur 20), non à J4-47 (§ 3). Aucun
  levier de plus n'est joué : la décision de l'arrêt revient au directeur.
- **m1.** Essai J4-47 (11) : une trame fabriquée met un pic d'odeur à 3 cellules du corps (distance d'écran 15), un à 4 (20)
  et un loin ; la borne (4 cellules, 20 cinquièmes) est écrite dans l'essai, non lue au module. Les Appels sont
  `[['etendue', 10, 26], ['etendue', 30, 30]]` ; le pic proche seul ne reçoit aucun Appel. N1 de la contre-épreuve est
  prise (« (15, 20) à 15, sous la borne de 4 cellules »), ainsi que `>=` changé en `>`.
- **m2.** `cheminLePlusLarge` est exporté ; le front est sorti dans `frontDuCorps(org, L, x0, y0)`, exporté, que le relevé
  appelle (même calcul). Essai J4-47 (12) : un anneau fabriqué (arêtes du champ 5 posées une à une : un goulet de 2 en
  haut, un minimum de 5 en bas) : D 5 vers (10, 10) et vers (7, 10), 9 vers (6, 10), null hors du corps, 2 l'arête du bas
  coupée ; front 5 (hypot(3, 4)), les seules n premières cellules, 0 sans organisme. C6 de la contre-épreuve est prise.
- **m3.** Le Scripté **lit le champ 15** au lieu d'ôter le champ de LU : l'étape 1 de la fiche dit « Nourrir d'abord
  **l'Éventail** », et l'Œil n'est éligible que sur un Éventail (§ 3.12.1) ; le soin ne va plus qu'à un site de delta dont
  la structure (la ligne du champ 15 de même numéro que la piste du site, ST_NUMERO = P_NUM de la piste, selection.js
  l. 66, comme S_NUM du site, sites-organe.js l. 300) a le code delta de classe Éventail (`coderStructure(1, 1)`). LU
  déclare ST_NUMERO et ST_TYPE. Essai J4-47 (4) refondu (forme d'avant citée : 6800d60, l. 115 et 124 ; le champ 15
  s'ajoute à la scène, les assertions d'avant restent, trois cas neufs sans soin : classe delta, autre numéro, aucune
  ligne) et essai neuf J4-47 (13), l'enveloppe de la vue comme J3-90 sur quatre vues (pioche ouverte ; sites Œil et
  Éventail ; parade ; trame du tic 0 du Noir, graine 1) : chaque clé lue est un champ de LU, chaque champ de LU est lu.
  Limite : l'enveloppe ne juge pas « la grandeur est dans observer() » (E3, champs 61 et 64, reste au directeur).
- **m5.** Les trois écarts sont **déclarés**, non ramenés à la fiche (E6 au § 7, § 9 point 8, en tête de politique-noir.js) :
  (a) étape 3 tenue jusqu'à 6 gisements vus (fiche : 4) : à 4, plus rien ne pousserait à voir les 5e et 6e, que la
  fiche ne dit pas comment voir ; (b) étape 6 vers la première calcite non tenue (fiche : « la plus maigre ») : la
  maigreur (le D du chemin, champ 5) n'est pas lue ; (c) « les odeurs les plus fortes » lues au plus près : le champ 61
  plafonne à 15 sur chaque pic, la force n'y départage rien. (b) est sans effet sur les relevés : aucune partie ne voit
  deux calcites (la calcite 10 n'est jamais vue, § 3). (a) en a un : mesuré dans une copie jetable (bb8feb9, étape 7 bornée à 4 vus au lieu de VUS_CALCITE, `--variante complet --graines
  1-10`, 158 s sous charge, hors dépôt) : 0 sur 10 aussi ; le 6e gisement vu au même tic sur 7 graines, plus tard sur les
  graines 1 (2226 au lieu de 2091) et 9 (5254 au lieu de 3401), plus tôt sur la 3 (2592 au lieu de 2660) ; vus à la fin :
  8, 7, 7, 7, 7, 7, 7, 7, 6, 7 au lieu de 8, 8, 8, 8, 7, 7, 8, 8, 8, 8 ; calcite 9 révélée sur la graine 4 au tic 4927
  (5355 au relevé). La lecture du lot (6) voit donc un peu plus, sans changer l'issue. Proposition au directeur : écrire (a) et
  (c) comme Choix au § 4.9.1, et lire (b) comme « la calcite dont le chemin a le plus petit D » quand l'Œil existera (le
  champ 5 entre alors dans LU).
- **m6.** `--levier n` **applique** le levier : `appliquerLevier(d, n)` (exporté) sur une copie des données ; `lieuDesOptions`
  le fait pour les parties et pour `--dessin` ; noir.json n'est jamais touché. Leviers 1 (calcites à 5 cellules du départ,
  sur la droite, arrondies : 9 en (26, 33), 10 en (33, 18)), 2 (flocon 3 à 55 par cellule, 715 S), 3 (vue 8), 4 (n à 5,
  objectif et variante ; Choix, au directeur) ; le 5 est refusé (la fiche ne dit pas où). `garder` range l'automate sous
  `automateGarde` (forme d'avant citée). Plages du § 4 par colonne. Essai J4-47 (14).

### 11.3 Mutations (copie de travail rendue à bb8feb9 après chacune ; script hors dépôt)

| Mutation | Résultat |
|---|---|
| N1 Appel à moins de 4 cellules (`d >= DISTANCE_MIN_APPEL &&` ôté) | prise, J4-47 (11) |
| N1b borne stricte (`>=` devient `>`) | prise, (11) |
| X1 calcites sautées comme origines (forme d'avant) | prise, (10) |
| X2 une calcite origine d'elle-même (`if (g === c) continue;` ôté) | prise, (10) |
| C6 D du chemin pris au max | prise, (12) |
| X3 front sur un seul axe (`Math.abs(x - x0)`) | prise, (12) |
| X4 front sur toute la liste (au-delà de n) | prise, (12) |
| X5 soin d'un delta qui n'est pas un Éventail (`eventail(…)` ôté) | prise, (4) et (13) |
| X6 Éventail par la classe seule (piste non comparée) | prise, (4) |
| X7 champ 15 ôté de LU | prise, (1) et (13) |
| X8 levier lu sans être appliqué | prise, (14) |
| X9 levier appliqué aux données lues (sans copie) | prise, (14) |
| X10 levier 1 dans le mauvais sens (signe) | prise, (14) |
| X11 levier 4 sans la variante | prise, (14) |
| X12 clé `automate` écrasée par l'objet | prise, (14) |

15 prises sur 15 ; `nice -n 19 node --test tests/j4-scripte-noir.test.mjs` : 14 sur 14 à bb8feb9.

### 11.4 Les relevés, rejoués après la correction

Dans une copie (git worktree à bb8feb9, retirée ensuite), sous `nice -n 19`, sans `--essai` (lignes à la sortie, hors dépôt),
comparées ligne à ligne aux relevés commis, hors `temps` et `variante` :

| Relevé | Commande | Constat |
|---|---|---|
| complet | `node tools/verif-lieux-j4.mjs --lieu noir --variante complet --graines 1-10` (176 s) | 10 lignes égales à verif-noir-l11-3-complet.jsonl |
| sansOeil | `--variante sansOeil` (173 s) | 10 égales à verif-noir-l11-3-sans-oeil.jsonl |
| releve | `--variante releve` (168 s) | 10 égales à verif-noir-l11-3-releve.jsonl |
| levier 1 | `--variante complet --levier 1` (177 s), **noir.json non touché** | 10 égales à verif-noir-l11-3-levier1.jsonl : le relevé du levier se refait par l'outil seul (m6) |

Le changement de l'étape 1 (m3) ne change donc aucune partie : aucun site de delta à la première trame (`eventail0` :
aucun Éventail, aucun site, au tic 1 200, sur les dix graines et les quatre relevés), et aucun soin émis. Verdict
(`--verdict`) inchangé : 0 sur 10, perdues 1 à 10, médiane null.

### 11.5 Essais touchés et vérificateur

- `nice -n 19 node --test tests/j4-scripte-noir.test.mjs` : 14 sur 14.
- Essais touchés (`frontiere`, `j4-pilotage`, `automates`, `formes-etat`, `j4-scripte-noir`, `j4-noir`, `j4-porte-type`) :
  67 essais, 66 passent avant la ligne du registre, seul échec J4-72 (a) (« commit hors tâche » f34dffd, la ligne de la
  tâche n'étant pas encore étendue) ; après la ligne du registre étendue (cette tâche, Dernier
  commit bb8feb9) : **67 sur 67** (18 s sous charge) ; `node tools/verif-j4.mjs --taches` : ok, une attente (la contre-épreuve
  de ces corrections) ; `--codes` : ok.
- Arène des actes III et IV (`j4-lieu-seul`, `j4-lieux`, `j4-objectifs`, `outils-diagnostic`, touchés par
  arene-actes34.mjs et verif-lieux-j4.mjs) : 111 sur 111, 382 s sous charge.
- `nice -n 19 npm run verifier` : 242 fichiers, syntaxe correcte.

### 11.6 Au directeur (en plus du § 9)

1. D1 : la voie « deux Œils en chaîne, données inchangées » existe sous les règles écrites ; à mesurer quand l'Œil existera.
2. m4 : l'arrêt au premier levier, et le cumul des leviers.
3. Le départ pré-simulé sans Éventail (§ 9 point 7).
4. m5 : les trois écarts (§ 9 point 8) et leur proposition.
5. m6 : le levier 4 sur la variante (Choix) et le levier 5 non situé (§ 9 point 9).

### 11.7 La CI de la poussée (décision 53)

Poussée 2beca0a..2bf19f7 (essai f34dffd, code bb8feb9, rapport et registre 2bf19f7). Relue par `gh api
"repos/drake-calahan/plasmode/actions/runs?branch=j4"`, puis `…/runs/<id>/jobs` et `…/actions/jobs/<id>/logs` :

- run 50591700811 (« Vérification », événement push, job 156106841648, `git checkout --progress --force -B j4
  refs/remotes/origin/j4`, sha 2bf19f73…) : `# tests 2624`, `# pass 2618`, `# fail 6` ; les six échecs sont ceux de la dette
  nommée : coupe de tronc contournée (526) et vraie boucle (527), exploration clairsemée (646), les deux famines du tiers
  lointain (648, 649), « trésor : à deux nutriments … base de non-régression prise à 05807ab » (2429). Aucun R2. J4-47 (1)
  à (14) : 14 « ok ».
- run 50591703491 (même commit, événement pull_request, « HEAD is now at 956823ba Merge 2bf19f73… into 61ab479… ») : 2624
  essais, 2617 passent, les mêmes six plus J4-72 (a) (1105 ; le registre refuse le commit de fusion que la CI fabrique,
  comme aux runs 50580443614 et 50583105003). Le run de la poussée est celui que la décision 53 nomme.
