# Lot C0 du J4 : référence de coût à K = 3, base du lot O4, verdict de la réserve du téléphone

Cahier du J4 : § 7.3 (rang 3), § 3.19 (point 2), J4-14 (point de départ) ; décisions ouvertes 7 et 8 telles que
tranchées au § 0.5. Le lot ne change aucune règle : il mesure la tête de départ (61ab479, dont `src/logique/` est celui
de `j4` au lot K4 : `git diff --stat 61ab479 HEAD -- src/` ne touche que `src/jeu/porte-type.js` et
`src/logique/trame-format.js`, les codes du § 3.4).

Toutes les durées sont **« sous charge »** (voie 4 du § 2.1, conteneur de 4 cœurs partagé avec la file de `j3`) ; seuls
les rapports pris dans un même processus sont à l'abri de la charge. Les mesures sont passées par
`tools/verrou-mesure.mjs` (règle 16), voie 3 (entrelacé), sous `nice -n 19`.

## 1. Ce qui est fait

- `tools/cout-c0.mjs` (neuf, outil de mesure, jamais dans `npm test`) et son essai `tests/c0-cout.test.mjs` (essai d'abord,
  vu échouer sur l'absence de l'outil, commis seul en 572919c ; code en 9dd3690) :
  - `--sonder <arbre>` : pose une sonde de mesure dans une **copie jetable** de 61ab479 (`git archive 61ab479 | tar -x`),
    jamais dans ce dépôt (refus vérifié) : trois points dans `transporterOrganisme` (début et fin du corps de la boucle des
    nutriments, chaque résolution du DIC), qui n'écrivent que dans `globalThis.__c0` ; chaque ancre doit se trouver une
    fois exactement, sinon refus (le source aurait changé) ;
  - `--une` : `sceneGrandCorps` de l'arbre sondé, 600 tics de chauffe, la part q du réseau D ≥ 100 au tic 600, puis 600
    tics mesurés : temps de chaque tic, et par nutriment k le temps du corps de sa boucle, le temps de ses résolutions,
    leurs itérations et leur nombre ;
  - `--serie` : la série entrelacée (chaque réglage une fois par essai, l'ordre tourne d'un cran et s'inverse d'un essai à
    l'autre ; un processus neuf par mesure) ; un réglage « n:K » est le tic de `tools/cout-tic.mjs` (outil existant du
    lot C4 du J3) sur l'arbre de base 61ab479, une sonde « n:K » est `--une` sur l'arbre sondé ; la charge est relevée
    avant chaque mesure ;
  - `--resumer` : refait le résumé depuis un relevé.
- Deux séries de 5 essais (8 réglages chacune : 6 tics, 2 sondes), puis J3-105 et J4-14 (a) par `tools/perf.mjs`
  (inchangé) ; relevés bruts sous `docs/v2/j4/c0/`.
- Ligne C0-1 du registre (`docs/v2/j4/taches.md`) ; la dette « Référence de coût à K = 3 » de `docs/v2/j4/dette.md` est
  dite payée par ce lot.

## 2. Commandes et charge relevée

Arbres : `/home/user/c0-base-61ab479` (`git archive 61ab479`) et `/home/user/c0-sonde-61ab479` (le même, puis
`node tools/cout-c0.mjs --sonder /home/user/c0-sonde-61ab479`). Préfixe commun :
`PLASMODE_J3=/home/user/plasmode-j3 nice -n 19 node tools/verrou-mesure.mjs --voie 3 --releve docs/v2/j4/c0/verrou.jsonl --`.

| Mesure | Commande (après le préfixe) | Verrou (docs/v2/j4/c0/verrou.jsonl) | Charge relevée |
|---|---|---|---|
| Série 1 | `node tools/cout-c0.mjs --serie --base /home/user/c0-base-61ab479 --sonde /home/user/c0-sonde-61ab479 --essais 5 --releve docs/v2/j4/c0/serie.jsonl` | attente 722 s (un `npm test` de j3 tournait), 12:48:32 à 13:03:51 UTC, 918 s | avant chaque mesure : médiane 5,78 [1,41 ; 7,17] (40 mesures) ; début 1,83, fin 5,40 |
| Série 2, J3-105, J4-14 (a) | `bash /home/user/c0-chaine.sh` (hors du dépôt, recopié ci-dessous : le même `--serie` vers `serie-2.jsonl`, puis `node tools/perf.mjs --fil --scene grandCorps --K 3 --cellules 5000 --executions 5`, la même à 7 000 cellules, puis `node tools/perf.mjs --j1 --K 3 --cellules 5000 --executions 5`, chacune sous `nice -n 19`) | attente 0,01 s, 13:04:48 à 13:42:33 UTC, 2 265 s | série 2 : médiane 5,84 [3,54 ; 6,89] ; `--fil` 5 000 : 3,05 puis 1,28 ; `--fil` 7 000 : 1,28 puis 2,00 ; `--j1` : 2,00 puis 1,81 |

Le script du second passage (aucun script n'est commis sous `docs/`, essai « plus rien d'exécutable sous docs/ » de
tests/outils-diagnostic.test.mjs) :

```
#!/bin/bash
# lot C0 : seconde série entrelacée (garde de la voie 3 : charge > 3), puis J3-105 au conteneur et J4-14 (a)
cd /home/user/plasmode-j4
R=docs/v2/j4/c0
echo "== série 2 $(date -u +%T)"; nice -n 19 node tools/cout-c0.mjs --serie --base /home/user/c0-base-61ab479 --sonde /home/user/c0-sonde-61ab479 --essais 5 --releve $R/serie-2.jsonl > /dev/null; echo "code $?"
echo "== fil 5000 K3 $(date -u +%T)"; nice -n 19 node tools/perf.mjs --fil --scene grandCorps --K 3 --cellules 5000 --executions 5 > $R/fil-5000-k3.json; echo "code $?"
echo "== fil 7000 K3 $(date -u +%T)"; nice -n 19 node tools/perf.mjs --fil --scene grandCorps --K 3 --cellules 7000 --executions 5 > $R/fil-7000-k3.json; echo "code $?"
echo "== j1 K3 5000 $(date -u +%T)"; nice -n 19 node tools/perf.mjs --j1 --K 3 --cellules 5000 --executions 5 > $R/j1-k3-5000.json; echo "code $?"
echo "== fin $(date -u +%T)"
```

La charge vient des essais de `j3`, relancés pendant la mesure (le verrou ne vérifie qu'au départ, § 0.5, décision 49) :
les processus relevés sont des `node` en `ni 19` à 60 à 130 % d'un cœur. Coût du lot : environ 3 200 s de processus de
mesure (un processus lourd à la fois, plus le fil d'un Worker) et 2 minutes d'essais à vide, soit un peu moins d'une
heure-cœur.

## 3. Mesures

### 3.1 Tic de `sceneGrandCorps` (61ab479), ms, 600 tics mesurés après 600 de chauffe, graine 1

Tic moyen de `tools/cout-tic.mjs` (un `avancer(monde)` par tic, sans trame) : médiane [plus petit ; plus grand], écart
= (plus grand − plus petit) / médiane. Aucune mesure n'a perdu de cellules (le plus petit nombre de cellules vivantes en
fin de mesure est le nombre de départ dans chaque réglage).

| Réglage | Série 1 (5 essais) | Série 2 (5 essais) | Les 10 essais | p99, 10 essais |
|---|---|---|---|---|
| 3 000 cellules, K = 3 | 8,69 [7,71 ; 9,15] | 12,04 [10,74 ; 14,36] | 9,95 [7,71 ; 14,36], écart 67 % | 16,02 [13,37 ; 18,16] |
| 4 000 cellules, K = 3 | 13,04 [11,99 ; 15,57] | 15,15 [11,98 ; 17,07] | 14,10 [11,98 ; 17,07], écart 36 % | 21,68 [18,28 ; 23,29] |
| 5 000 cellules, K = 2 | 10,51 [10,05 ; 14,02] | 13,80 [10,62 ; 19,62] | 13,28 [10,05 ; 19,62], écart 72 % | 18,92 [16,14 ; 30,11] |
| 5 000 cellules, K = 3 | 17,81 [14,38 ; 18,24] | 18,80 [15,24 ; 20,43] | 17,91 [14,38 ; 20,43], écart 34 % | 26,79 [23,64 ; 32,23] |
| 7 000 cellules, K = 2 | 15,36 [14,94 ; 18,33] | 20,20 [14,46 ; 21,49] | 17,10 [14,46 ; 21,49], écart 41 % | 26,78 [22,75 ; 30,69] |
| 7 000 cellules, K = 3 | 22,12 [20,89 ; 26,26] | 29,46 [24,63 ; 32,92] | 25,44 [20,89 ; 32,92], écart 47 % | 42,16 [32,90 ; 50,22] |

Rapports par essai (même essai, mesures voisines) :

| Rapport | Série 1 | Série 2 | Les 10 essais | Garde de la voie 3 |
|---|---|---|---|---|
| K = 3 / K = 2 à 5 000 cellules (J4-14 b, départ) | 1,400 [1,300 ; 1,773] | 1,226 [1,041 ; 1,453] | 1,385 [1,041 ; 1,773] | séries à 0,174 l'une de l'autre (> 0,05) : sans verdict |
| K = 3 / K = 2 à 7 000 cellules | 1,469 [1,151 ; 1,710] | 1,532 [1,404 ; 1,703] | 1,482 [1,151 ; 1,710] | à 0,063 : sans verdict |
| 5 000 / 7 000 cellules à K = 3 (J4-14 d, départ) | 0,689 [0,682 ; 0,844] | 0,621 [0,562 ; 0,682] | 0,682 [0,562 ; 0,844] | à 0,068 : sans verdict |
| 5 000 / 7 000 cellules à K = 2 | 0,703 [0,548 ; 0,843] | 0,734 [0,659 ; 0,958] | 0,719 [0,548 ; 0,958] | à 0,031 |
| 4 000 / 5 000 cellules à K = 3 | 0,861 [0,657 ; 0,906] | 0,786 [0,682 ; 0,972] | 0,852 [0,657 ; 0,972] | à 0,075 |
| 3 000 / 5 000 cellules à K = 3 | 0,502 [0,433 ; 0,598] | 0,660 [0,560 ; 0,849] | 0,585 [0,433 ; 0,849] | à 0,158 |

Lecture : sous une charge de 5 à 7 sur 4 cœurs, un rapport entre deux processus varie de 20 à 70 % d'un essai à l'autre,
et les deux séries s'écartent de plus de 0,05 (la garde de `tools/cout-entrelace.mjs` et de `tools/perf-fil.mjs`) : ces
rapports sont publiés comme **point de départ**, sans verdict. Ce qui tient sous la charge, ce sont les parts mesurées
dans un même processus (§ 3.2).

### 3.2 Base du lot O4 : parts de la boucle des nutriments, p3, q (arbre sondé, 10 essais par taille)

`node tools/cout-c0.mjs --une` dans la série (relevés `serie.jsonl` et `serie-2.jsonl`, lignes `"genre":"sonde"`). Une
part est rapportée au temps total des 600 tics mesurés du même processus. La sonde ne ralentit pas le tic : 18,24 ms
[14,83 ; 20,78] sondé contre 17,91 ms non sondé à 5 000 cellules, K = 3.

| | 5 000 cellules, K = 3 | 7 000 cellules, K = 3 |
|---|---|---|
| Corps de la boucle, k = 0 (S) | 0,228 [0,223 ; 0,235] | 0,230 [0,219 ; 0,238] |
| Corps de la boucle, k = 1 (P) | 0,230 [0,225 ; 0,231] | 0,232 [0,229 ; 0,234] |
| **Corps de la boucle, k = 2 (M) : p3** | **0,225 [0,221 ; 0,230]** | **0,230 [0,226 ; 0,233]** |
| Résolutions seules, k = 0, 1, 2 | 0,153, 0,154, 0,153 | 0,154, 0,158, 0,158 |
| Itérations par résolution, k = 0, 1, 2 (une résolution par tic et par k) | 9,55, 9,35, 9,53 | 9,73, 9,66, 9,67 |
| **q** : sommets des arêtes de D ≥ 100 / cellules, au tic 600 (graine 1, déterministe) | **0,694** (3 470 sur 5 000) | **0,711** (4 975 sur 7 000) |
| q au tic 1 200 | 0,698 | 0,705 |
| Arêtes de D ≥ 100 / arêtes du graphe de transport (qAretes) | 0,182 (3 563 sur 19 528) | 0,186 (5 102 sur 27 432) |

Avant la mesure, un script d'essai hors du dépôt (`partReseauM` tous les 100 tics, même scène, 5 000 cellules, K = 3, non sondée) a suivi q pendant la chauffe :
0,053 au tic 100, 0,39 au tic 200, 0,68 au tic 300, puis 0,67 à 0,69 jusqu'au tic 600 : le réseau de troncs se forme
dans les 300 premiers tics et ne bouge plus.

Gains chiffrés du lot O4 (§ 7.3, rang 14 bis), avec les médianes ci-dessus :

| Levier | Formule du cahier | 5 000 cellules | 7 000 cellules | Le cahier attendait |
|---|---|---|---|---|
| (1) M résolu sur V_M seul | p3·(1 − q) | **6,9 %** | 6,7 % | « environ 0,26 × 0,5 = 13 % avec les chiffres du J1 et q ≤ 0,5 » |
| (2) M résolu un tic sur deux | p3·q/2 | 7,8 % | 8,2 % | — |

Le cahier supposait q ≤ 0,5 ; sur `sceneGrandCorps`, q vaut 0,69 à 0,71, d'où un gain (1) de moitié. Mais q compte les
**sommets** : V_M porte 69 % des cellules et seulement 18 % des arêtes. Une **estimation** (pas une mesure), qui fait
suivre l'assemblage et les transferts au nombre de cellules et la résolution au nombre de cellules et d'arêtes du
système, donne (p3 − p3,rés)·(1 − q) + p3,rés·(1 − (|V_M| + |E_M|)/(n + n_E)) = 0,072 × 0,306 + 0,153 × 0,713 ≈ 13,1 %
à 5 000 cellules (13,3 % à 7 000), sans compter le changement du nombre d'itérations sur un graphe plus pauvre. Seule la
mesure de L11 (le code de M sur V_M) dira lequel des deux chiffres vaut.

Écart à couvrir (§ 7.3, rang 14 bis : rapport ≤ 0,73 contre r × 1,05, r le rapport 5 000 / 7 000 de départ) : gain requis
g = 1 − 0,73 / (1,05·r). Avec r = 5/7 (le cahier) : 2,6 % ; avec le r mesuré, 0,682 (10 essais) : aucun gain requis ;
avec le r des sondes (18,24 / 24,19 = 0,754) : 7,8 %. Le levier (1) au chiffre du cahier (6,9 %) couvre tout r ≤ 0,747.
Le r de départ étant sans verdict (§ 3.1), la base de (d) se refait au calme au lot O4 (§ 6).

### 3.3 J3-105 au conteneur et J4-14 (a)

`tools/perf.mjs --fil` (lot C4 du J3) : `sceneGrandCorps` créée par `partie.js` (trame comprise), dans un Worker de
`node:worker_threads` et au fil principal, paires entrelacées, 600 tics de chauffe et 600 mesurés (`docs/v2/j4/c0/fil-*.json`).

| | Worker : tic moyen | Worker : p99 | Fil principal : tic moyen | Fil principal : p99 | Rapport Worker / fil (médiane des paires) | Verdict de l'outil |
|---|---|---|---|---|---|---|
| 5 000 cellules, K = 3 (J3-105), 10 paires (deux séries : charge 3,05 au départ) | 21,67 [20,36 ; 26,42] | 36,81 | 20,93 [17,88 ; 22,60] | 34,44 | 1,066 et 1,030 (écart 0,037) | tenu sous charge |
| 7 000 cellules, K = 3 (J4-14 a), 5 paires | 33,00 [29,65 ; 38,48] | 56,88 | 30,55 [21,81 ; 32,94] | 52,48 | 1,013 | tenu sous charge |

Aucune paire n'a perdu de cellules (5 000 et 7 000 vivantes en fin de chaque mesure). J3-105 demande aussi 3 000 et
4 000 cellules : `perf.mjs --fil` refuse sous 4 900 cellules vivantes (seuil écrit dans l'outil et dans son essai de
fumée, `tests/outils-diagnostic.test.mjs`) ; ces tailles sont donc mesurées au fil principal par la série (§ 3.1 :
9,95 et 14,10 ms, `cout-tic.mjs`, sans trame). L'outil n'est pas changé (aucun essai ne se refond sans décision).

`tools/perf.mjs --j1 --K 3 --cellules 5000 --executions 5` (disque, 3 000 tics, `docs/v2/j4/c0/j1-k3-5000.json`) : tic
moyen 10,80 ms, p99 15,81, pire 20,37 ; **7,55 itérations du DIC par résolution** ; le disque finit à 2 263 cellules
(il rétrécit, comme au J1 : J4-14 le récuse pour 7 000 cellules tenues) ; charge 2,00 puis 1,81 (au-dessus de 1,5 :
`valide: false` au sens de la voie 2, publié sous charge).

Point de départ de J4-14 : (a) itérations par résolution 9,35 à 9,73 sur `sceneGrandCorps` et 7,55 sur le disque, sous le
seuil de 10 ; tic et p99 ci-dessus. (b) 1,385 [1,041 ; 1,773] mesuré, sans verdict ; 1/(1 − p3) = 1,29 lu dans le même
processus ; après le levier (1) on attend (1 − 0,069)/(1 − 0,225) ≈ 1,20 (13,1 % : 1,12), sous le seuil de 1,35 dans les
deux cas — à mesurer à L11. (c) au banc, absent. (d) départ 0,682 [0,562 ; 0,844], sans verdict, contre 0,73 après O4.

### 3.4 Rapport ρ du substitut

**Absent.** Le substitut est le PC du banc bridé par CDP (`Emulation.setCPUThrottlingRate` à 4, 823 × 707, densité 2 :
`tools/banc/substitut.mjs`), lancé par `tools/banc.ps1` sous PowerShell ; ce conteneur n'a ni le PC ni PowerShell
(`which pwsh powershell` ne rend rien). ρ n'est donc pas mesuré : J4-15 (volet 1, c) reste daté au banc, comme le
cahier le prévoit (« sans substitut à C0, (c) est daté au banc »), et la mesure au substitut va au lot BC4.

## 4. Verdict de la décision 7 (réserve du téléphone)

**Le substitut manque ; par l'arbitrage du § 0.5 (décision 7, adoptée et précisée), les lieux des actes III et IV sont
dessinés pour un pic de 4 000 cellules, et la mesure au substitut est datée au lot BC4.**

Ce que les mesures disent à côté (aucune ne remplace le substitut) :

- le bridage × 4 fait à lui seul un tic au moins quatre fois celui du PC ; au J1, le PC faisait 24,6 ms par tic à
  5 000 cellules et K = 3 (`?mesure`, « 5k3:24.6 », docs/v2/j1/lot-c.md) et le substitut 116,7 ms (J1-23, même fichier),
  soit 4,74 fois ; J3-15 dit 61ab479 plus lent que le J1. Le seuil de 30 ms demanderait un tic de 7,5 ms au PC : la
  réserve jouerait donc aussi avec le substitut présent ;
- au conteneur, sous charge, le tic du Worker à 5 000 cellules et K = 3 est de 21,7 ms, soit environ 87 ms une fois
  multiplié par 4 ; à 4 000 cellules, 14,1 ms au fil principal (environ 56 ms par 4) : même le pic de 4 000 cellules
  resterait au-dessus de 30 ms au téléphone, et sous 100 ms (au-delà, même × 1 ne tient plus 10 tics par seconde) ;
  ce sont des estimations, non des mesures au substitut.

## 5. Écarts

1. **J3-105 à 3 000 et 4 000 cellules hors du Worker.** `perf.mjs --fil` refuse sous 4 900 cellules ; changer ce seuil
   demandait de refondre son essai de fumée. Ces deux tailles sont au fil principal (`cout-tic.mjs`), où le rapport
   Worker / fil vaut 1,03 à 1,07 à 5 000 cellules.
2. **Rapports entre processus sans verdict.** Les deux séries s'écartent de plus de 0,05 sur les rapports K = 3 / K = 2
   et 5 000 / 7 000 (§ 3.1) ; la charge de la file `j3` (5 à 7 sur 4 cœurs) en est la cause relevée. Ils sont publiés
   comme point de départ ; la base de J4-14 (d) se refait au calme (§ 6, point 2).
3. **q mesuré sur `sceneGrandCorps` seule.** C'est la scène que le cahier nomme pour O4 ; un lieu réel (Le noir) aura
   son propre q, qu'on relèvera à L11 avec `node tools/cout-c0.mjs --une` sur l'arbre de L11 sondé.
4. **La sonde est une copie modifiée de 61ab479**, hors du dépôt : la tête de `j4` n'a reçu aucune ligne de mesure ;
   l'outil refuse de sonder ce dépôt, et l'essai vérifie que la sonde ne change rien d'autre que ses trois points.

## 6. Au directeur

1. **Décision 7 : 4 000 cellules.** Appliqué tel qu'arbitré (substitut absent). Question : la seconde moitié de la
   réserve, « × 1 à K = 3 au téléphone », s'applique-t-elle dès L11 elle aussi ? Le § 0.5 ne la nomme que pour le cas où
   le substitut mesure > 30 ms. **Proposition** : oui, par la même prudence (le tic estimé au téléphone est de l'ordre
   de 56 à 87 ms, § 4), et datée au lot BC4 avec la mesure au substitut.
2. **Base de J4-14 (d) et du lot O4.** Le rapport de départ 5 000 / 7 000 à K = 3 est sans verdict sous la charge du
   conteneur (0,682 sur 10 essais, 0,754 par les sondes). **Proposition** : la première tâche d'O4 refait ce rapport
   seul sous le verrou, en voie 2 (charge ≤ 1,5), 9 essais, avant de juger le gain requis.
3. **Le gain (1) du lot O4 vaut 6,9 %, non 13 %.** q = 0,69 à 0,71 sur `sceneGrandCorps` (le cahier supposait q ≤ 0,5) ;
   avec r = 5/7, le gain requis est de 2,6 % et (1) le couvre. L'estimation qui compte les arêtes donne 13 % (§ 3.2).
   **Proposition** : garder l'ordre du cahier (le levier (2) seulement si (1) ne suffit pas), en jugeant (1) sur sa
   mesure à L11, et noter au cahier que q compte les sommets (V_M) et non les arêtes.
4. **J3-105 à 3 000 et 4 000 cellules au Worker** : si le directeur veut ces tailles au Worker, une décision permet de
   rendre le seuil de refus de `perf.mjs --fil` relatif (0,98 fois les cellules demandées) en refondant l'essai de fumée
   cité ; sans cela, les chiffres du fil principal (§ 3.1) restent ceux du conteneur.

## 7. Fichiers

- `tools/cout-c0.mjs` (neuf), `tests/c0-cout.test.mjs` (neuf, 4 essais).
- `docs/v2/j4/c0/serie.jsonl`, `serie-2.jsonl` (chaque mesure avec sa charge, puis le résumé), `fil-5000-k3.json`,
  `fil-7000-k3.json`, `j1-k3-5000.json`, `verrou.jsonl` (les deux passages du verrou : début, fin, attente, charge,
  commande, code).
- `docs/v2/j4/lot-c0.md` (ce rapport), `docs/v2/j4/taches.md` (ligne C0-1), `docs/v2/j4/dette.md` (dette de C0 payée).

## 8. Vérifications

- `nice -n 19 npm test` sur 632aa8d (la tête après le rapport) : 2 556 essais, 2 549 passent, 7 échouent : les six de la
  dette nommée (les deux contournements de coupe, l'exploration clairsemée, les deux famines du tiers lointain, « trésor :
  à deux nutriments … base de non-régression prise à 05807ab ») et « fumée : tools/bilan-t4.mjs … plus rien d'exécutable
  sous docs/ », que ce lot avait cassé en commettant `docs/v2/j4/c0/chaine.sh` ; le script est retiré du dépôt et recopié
  au § 2, et l'essai rejoué seul passe
  (`nice -n 19 node --test --test-name-pattern="plus rien d'exécutable" tests/outils-diagnostic.test.mjs` : 1 passe).
  Aucun intermittent R2. Les quatre essais de `tests/c0-cout.test.mjs` passent.
- `nice -n 19 npm run verifier` : code 0 (« vérification : 233 fichiers, syntaxe correcte »).
- `node tools/verif-j4.mjs --taches` : ok, la contre-épreuve de C0-1 en attente ; `--codes`, `--registre`, `--livraisons` :
  ok.
