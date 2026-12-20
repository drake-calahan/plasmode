# Lot L11, tâche 3 : relevé, Scripté et parade écrite du Noir (rapport)

Cahier du J4 : § 7.2 étape 3, § 4.1.2 (la règle des leviers), § 4.9.1 (fiche du Noir : le Scripté, la parade, les
contournements, les leviers) ; J4-44, J4-47 et la ligne du Noir des critères. Branche `j4`, partie de 2a5ddfe. Agent :
agent du lot L11, tâche 3.

**En une phrase** : le Scripté du Noir, sa parade écrite et l'outil du lieu sont faits et essayés (J4-47, 9 essais) ; le
Scripté **perd les dix graines** (verdict J4-47 : 0 sur 10) ; la cause est mesurée : **l'Œil n'existe pas dans la logique**
(point 4 de L11-1b, jamais fait), si bien que le bras « privé de l'Œil » joue la même partie au bit près (empreintes
finales identiques sur les dix graines), et le dessin du lieu met la calcite 9 hors de portée de tout cône d'Œil possible.
Un seul levier a été essayé (le 1, hors dépôt, 0 sur 10). Je m'arrête là et porte au directeur (§ 7 ci-dessous).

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
   de delta non mûr, une fois ; à 6 gisements vus (hors ceux du départ), tous les jetons libres vers la première calcite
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

**Œil nécessaire (J4-47, bras privé de l'Œil)** : non démontrable. `sansOeil` perd aussi 10 sur 10, mais parce que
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

Toutes les autres paires sont plus loin (de 202 à 464). **Aucune origine possible ne porte le cône jusqu'à la calcite 9** :
la phrase de la fiche « un Œil vers (42, 32) … les voit toutes deux » suppose un delta près de (42, 32), où il n'y a aucun
gisement. Le dessin contredit la fiche sous les règles écrites.

Avec le levier 1 (calcites rapprochées de 5 cellules du départ : 9 en (26, 33), 10 en (33, 18)) : calcite 9 couronne 121
(porte), disque 145 ; calcite 10 couronne 96, disque 120 (porte des deux).

## 5. Leviers (§ 4.1.2, § 4.9.1)

`--prochain` sur les relevés `complet` et `sansOeil` rend `{"prochain":{"levier":1},"levier":{"numero":1,"texte":"calcites
rapprochées de 5 cellules du départ"}}`.

**Levier 1, essayé seul, hors dépôt** (copie jetable de j4 à 85d97eb, src/logique/lieux/noir.json changé dans la copie
seule ; la donnée du dépôt n'a pas changé) : Scripté complet, graines 1 à 10, relevé docs/v2/j4/verif-noir-l11-3-levier1.jsonl
(en-tête `levier: 1`). **0 sur 10**. Les graines 1 à 3 et 5 à 10 finissent comme avant (mêmes cellules à la fin, mêmes
9 Appels ; les empreintes diffèrent, la carte ayant changé) ; graine 4 : calcite 9 révélée au tic 4969 (au lieu de 5355), 8 cellules dessus, D 25,9 à la fin.

**Pourquoi je n'essaie pas les leviers 2 à 4** : la cause mesurée n'est pas un réglage mais une règle absente. Tant que
l'Œil n'existe pas, `complet` et `sansOeil` sont la même partie ; si un levier faisait gagner le Scripté, le bras privé de
l'Œil gagnerait autant, et le levier 5 (calcites éloignées de toute odeur) défait le levier 1. Aucun ordre des leviers ne
peut tenir J4-47 sans l'Œil. Le cahier dit de s'arrêter proprement quand c'est trop grand : la tâche s'arrête ici.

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

## 8. Non fait

- L'Œil (règle, organe, éligibles, scores, trame) : hors de cette tâche (point 4 de L11-1b) ; sans lui, rien ne peut
  tenir J4-47.
- Leviers 2 à 5 : non essayés (§ 5).
- La sonde de mutations propre au Scripté : les mutations sont nommées en tête de l'essai (Appel à moins de 4 cellules du
  corps, vœu sous sansOeil, flocon sous sansCalibre, parade sous parade false, verdict sur 9 graines, levier sauté, coin
  de mur ouvert) ; elles sont à appliquer à la contre-épreuve.

## 9. Au directeur

1. **Faire l'Œil avant de rejouer l'étape 3** : ouvrir la tâche L11-1c que lot-l11-1b.md § 7 A5 proposait (vocation 7,
   cône de 25 cellules, ρ_ev, fait 24, `revelerCone`, éligibles et scores, la trame) ; la décision 54 a accepté L11-1b
   sans elle.
2. **Trancher le dessin** : sous § 3.12.2 et deltas.js, aucun Œil ne voit la calcite 9 (meilleure couronne 135 > 125,
   § 4). Trois voies, à choisir : (a) bouger les calcites (le levier 1 la met à 121) ; (b) poser un gisement odorant près
   de (42, 32), d'où la fiche pense ouvrir l'Œil ; (c) laisser l'Œil s'ouvrir d'un autre lieu que le delta. Chacune change
   une donnée ou une règle et passe par vous.
3. **Le Troc à l'étape 5** (E1) : dire si le Scripté doit lire le fantôme, ou si l'étape 5 reste « épargner ».
4. **Champs 61 et 64 à l'écran** (E3) : les inscrire aux grandeurs du J4, ou dire que le Scripté ne doit pas les lire.
5. **L'économie du Noir** : le M du trésor finit à 0 dans les dix parties, et D 7,6 à 25,9 sur le chemin d'une calcite tenue,
   loin des 100 de l'objectif ; à relire quand l'Œil existera.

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
