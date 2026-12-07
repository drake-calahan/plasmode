# Jalon 1, lot A « lieu et partie » : rapport

Branche `j1-lieu`. Cahier : `travail/cahiers/jalon1.md`, § 7.5 (tâches 1 à 7), § 2.1 à § 2.4, § 3.3, § 4.

Machine de mesure : machine cloud partagée, 4 cœurs, Node v22.23.5 (V8 12.4.254.21-node.57). Chaque chiffre ci-dessous
vient d'une commande lancée sur la branche, donnée avec lui. Les temps portent la charge sur une minute, relevée au début
et à la fin de la mesure (`os.loadavg()[0]`). Toutes les charges relevées sont sous le plafond de 1,5 du protocole D10.

## 1. Ce qui est livré

| Tâche | Commit | Contenu |
|---|---|---|
| 1 | 0960b53 | `src/logique/lieux/eveil.json`, `lieux/charger.js` (chargerLieu, controlerStabilite), goutte de 40, numéros des gisements |
| 2 | 2779ad6 | `lieux/regle.js` : objectifs, défaites, débits, premier Tronc (étape 14) |
| 3 | 8c5734b | `src/logique/trame.js` (écriture de la trame, § 3.5), tronçons épais rangés par la passe, `docs/v2/trame.md` |
| 4 | d839ec5 | `src/jeu/partie.js` (contrat du § 3.3), `src/jeu/creux.js` (sauvegarde creuse, § 3.8) |
| 5 | f47e2ea | Automates `tools/automates/` (inerte, eveil, minimal, chronique) ; scènes `appel` et `disque` (scenes.js) ; crans |
| 6 | 4826591 | Outils : arène, morceaux 7 et 8, perf, alloc et desopt sur la scène disque, harnais des moteurs, workflows |
| 7 | 5dcb0c0 | Réglage d'Éveil : F4 en (30, 74) |
| — | 6f9a1ee | `tools/perf.mjs --copie`, `--brut`, `--combiner` |

## 2. API exacte de `src/jeu/partie.js`

Toutes les fonctions prennent la partie `P` rendue par `creerPartie`.

| Fonction | Ce qu'elle rend |
|---|---|
| `creerPartie(source, { graine, journal = [], bruitLongueur } = {})` | La partie. `source` est l'objet d'un lieu (§ 4.2) ou une scène `{ scene: 'reference' \| 'barre' \| 'disqueNourri' \| 'appel' \| 'disque', ... }` ; `disque` prend `cellules` (2 000 par défaut) et `K` (1 à 3) ; `reference` prend `cran` (1, 2 ou 4) et `joueur`. `graine` vaut 1 par défaut (7 pour reference) ; `journal` est `[{ tic, commande }]`, à rejouer ; `bruitLongueur` vaut 0,15 pour un lieu et pour reference, 0 ailleurs. Rien n'est publié avant le premier tic. |
| `soumettreJoueur(P, commande)` | Rien. La commande (§ 3.4, sans `org`) prend effet au prochain tic et va au journal. Ne lève jamais. |
| `avancerPartie(P, n, { auDela = false } = {})` | Le nombre de tics joués. Chaque tic publie sa trame. Sans `auDela`, la partie s'arrête après le tic où l'issue est décidée. |
| `prendreTrame(P)` | `{ buffer, tic }`, la trame publiée non prise, dont le tampon est prêté, ou `null`. Lève une RangeError si le lecteur tient déjà 2 tampons. |
| `rendreTrame(P, buffer)` | Rien : le tampon redevient libre. Lève une RangeError pour un tampon non prêté. |
| `etatPartie(P)` | `{ etat: 'enCours' \| 'gagne' \| 'perdu', tic, cause, pic }`. `tic` vaut −1 avant le premier tic. |
| `tableau(P)` | Ce que donne la dernière trame (lue par le lecteur), ou `null` avant le premier tic : `{ tic, pouls, cellules, pic, flocons, taches, coeur, epingles, jetons: { libres, pris, verrouilles, fins, attentes }, delie: { n, x }, bilan, objectif: { id, progres, cible, finTics } }`. |
| `evenements(P)` | Les événements publiés depuis l'appel précédent, complets et dans l'ordre. Les gisements y portent leur numéro du lieu. |
| `journal(P)` | Une copie de `[{ tic, commande }]`. |
| `instantanePartie(P)` | `{ version: 1, lieu, graine, monde: instantane(monde), journal, pic }`. |
| `tailleEtat(P)` | Le nombre d'octets que `copierEtat` écrit au plus. Il est fixe pour une maille. |
| `copierEtat(P, tampon)` | Le nombre d'octets écrits au format creux (§ 3.8) dans un ArrayBuffer d'au moins `tailleEtat` octets. N'alloue rien une fois chaud. |
| `restaurerPartie(source, sauvegarde, { queue = [] } = {})` | Une partie reprise au tic d'une sauvegarde (tampon creux ou instantané), avec `queue` au journal. Refuse une sauvegarde d'un autre lieu (Error nommée `ErreurSauvegarde`). |
| `empreintePartie(P)` | `empreinteMonde` du monde. |
| `mesuresPartie(P)` | `{ tramesSautees, evenementsReportes, structuresTronquees }`. |
| `mondeDe(P)` | Le monde, pour les outils de mesure seulement. Interdit à l'interface et à la peau. |

## 3. Réglage d'Éveil (tâche 7)

Le cahier donne un ordre de replis (§ 2.4, ligne « Éveil ») : d'abord les distances et quantités des flocons, puis
curiositeDepart 0. Chaque essai a joué la politique du scripté d'Éveil sur les graines 1 à 10, partie arrêtée à la
victoire ou au tic 2 400. L'outil d'essai est resté dans le brouillon ; les chiffres retenus sont ensuite rejoués par
l'arène (§ 4).

| Essai | Victoires (tic) | Graines au-delà de 2 400 |
|---|---|---|
| Données du § 4.2 | 1 390 à 1 600 ; graine 1 à 3 430, graine 3 à 2 550 | 2 |
| F1 à 30 S par cellule (au lieu de 18) | graine 1 à 2 390, graine 3 à 2 380, le reste inchangé | 0, sans marge |
| F1 à 40 ou 55 S, ou F1 à 30 et F2 à 55 | mêmes tics, à 10 près | 0, sans marge |
| F3 en x = 20, 16 ou 14 (au lieu de 10) | d'autres graines échouent | 1 à 3 |
| curiositeDepart 0 | 9 graines sans victoire | 9 |
| **F4 en (30, 74) (au lieu de (27, 77))** | **1 380 à 1 690** | **0** |

Raison : sur les graines 1 et 3, la politique gagne par F3 (à 42 cellules), révélé tard. Rapprocher F4 de 35 à 31
cellules lui fait atteindre le troisième flocon par F4 sur toutes les graines. La quantité de F1 n'y change rien. Elle
reste donc celle du § 4.2.

- **Changement des données** : F4 passe de (27, 77) à (30, 74), seul écart avec le § 4.2.
- **Tests suivis** :
  - `tests/lieu.test.mjs` : l'empreinte de la grille est recalculée à part d'après le § 4.1 et le § 4.2. Le même calcul
    redonne l'ancienne valeur 1 980 263 045 avec (27, 77) ; la nouvelle est 1 334 378 773.
  - `tests/automates.test.mjs` et le repère F4 de la chronique suivent le nouveau centre.
- **Journal réenregistré** : `tests/donnees/j1-01-g1.json`, par
  `node tools/arene.mjs --critere 1 --graines 1-1 --enregistrer tests/donnees/j1-01-g1.json` (victoire au tic 1 450).
- **Graines hors du plan** : sur les graines 11 à 20, la graine 16 ne gagne pas avant 2 400. Elle est hors du plan de
  J1-01 (graines fixes 1 à 10).
- **Inerte sans fin datée** : en 6 000 tics, il ne tient jamais 3 flocons (graines 1 à 10).
- **Aucun défaut du corps n'a changé** pour ce réglage.

## 4. Tables de l'arène

**Règle D13** (`tools/arene.mjs`, `regleD13`) :
- elle prend l'intervalle de Wilson à 95 % de la part k/n ;
- « passe » s'il est entièrement au-dessus du seuil, « echoue » s'il est entièrement au-dessous ;
- sinon « porter a 240 » tant que n < 240, puis la décision se prend sur l'estimation à 240 ;
- pour les touchers de J1-18, le plafond est de 2 400.

Les critères du lot A jouent des graines fixes (1 à 10 ou 1 à 5) et se jugent graine par graine. Seul J1-28 joue
100 graines par cran, jugées sur la moyenne. D13 ne s'applique donc à aucune batterie de ce lot. Elle sert à
`--agreger` et à `batteries.yml`, et elle est testée par `tests/arene.test.mjs`.

Les batteries ont tourné sous `nice -n 19`, par tranches, au plus 3 processus à la fois, chaque processus sous 2 minutes.
La commande de chaque ligne, lancée dans un dossier de travail :
`nice -n 19 node tools/arene.mjs --critere n --graines a-b --sortie j1-n-a-b.jsonl`, puis
`node tools/arene.mjs --agreger j1-n-*.jsonl`. J1-07 et J1-08 passent par `tools/morceaux.mjs`, avec les mêmes options.

| Critère | Graines | Mesure | Valeur | Seuil | Tenu | Calcul (s) |
|---|---|---|---|---|---|---|
| J1-01 Scripté | 1 à 10 | tic de lieuGagne | 1 380 à 1 690 (moyenne 1 516) | < 2 400 sur chaque graine | oui | 17,9 |
| J1-02 Inerte | 1 à 10 | issue à 4 800 ; 3 flocons avant 6 000 sans fin | défaite datée partout ; jamais 3 flocons | les deux | oui | 16,8 |
| J1-03 Appel | 1 à 10 | t_A, t_E | t_A absent sur les 10 graines | aucun contact sans Appel avant 2·t_A | **non** | 12,5 |
| J1-04b Matière | 1 à 10 (parties de J1-01, Appel, barre) | invariant ; identité ; arrondi | ≤ 5,8e-15 ; ≤ 2,6e-15 ; \|arrondi\| ≤ 1,30 | 1e-12 ; 1e-12 ; ≤ 2 | oui | 24,6 |
| J1-07 Minimal | Éveil 1 à 10, boîte 1 à 5 | mort avec ≥ 1 S de sol à 20 cellules | aucune mort de ce genre (15 parties) | aucune | oui | 72,7 |
| J1-08 Cœur relié | Éveil 1 à 10, référence 1 à 5, boîte 1 à 5 | part des secondes reliées | Éveil 0,940 à 1 ; référence 1 ; boîte 1 ; 0,496 ; 0,677 ; 0,693 ; 0,619 | ≥ 0,90 sur chaque graine | **non** (boîte 2 à 5) | 64,1 |
| J1-09 Fragment (rejoué) | 1 à 5, coupes A et B | délai de l'annonce | 51 tics | < 300 | oui | 1,7 |
| J1-10 Premier Tronc | 1 à 10 | observé encore après l'annonce | 1 130 à 1 300 tics | ≥ 300 | oui | 19,9 |
| J1-25 Chronique | 1 à 5 | écarts aux instants de la chronique | F1 : −10 % à +16 % ; F2 : +56 % à +268 % ; repu : −31 % à −42 % ; affamé : −80 % à +80 % ; victoire : 1 sur 5 (+7 %) | 30 % sur chaque instant et chaque graine | **non** | 6,3 |
| J1-28 Cadran | 1 à 100 par cran (300 parties) | moyenne ponts ; boucles | Calme 0,999 ; 0,01. Franc 0,997 ; 0,01. Fort 0,995 ; 0,03 | Calme ponts ≥ 0,95 ; Franc ≥ 1 boucle ; Fort ≥ 3 boucles et ponts ≤ 0,85 | Calme oui ; Franc et Fort **non** | 234,7 |

Part du temps repu (J1-08) : Éveil 0,35, référence 0,85, boîte 0,95.

### Lecture des échecs

- **J1-03.** La goutte de 40 cellules ne survit pas sans F0 : elle meurt de faim vers le tic 2 500, avant tout contact,
  avec ou sans Appel (tâche 5, graine 1 suivie tic par tic). Le repli du § 2.4 (gPointe 3) ne traite pas cette cause.
  Le chiffre est publié, et la décision revient au directeur.
- **J1-08.** Dans la boîte sans joueur (graines 2 à 5), le cœur décroche : la partie finit sur `plusDeCoeur` (défaite
  par perte du cœur). Les secondes sans cœur ne sont pas comptées. Les replis du § 2.4 (migration de faim, puits éteint)
  sont des règles du lot 0a.
- **J1-25.** F2 est révélé bien après le tic 700 de la chronique (1 095 à 2 575), et le cœur est repu tôt (702 à 831
  contre 1 200). La chronique ne gagne qu'une fois sur 5. Le délai de remplacement de 100 tics est posé sans mesure (§ 2.4).
- **J1-28.** Le joueur de référence ne fait pas de boucles, à aucun cran : 0,01 à 0,03 en moyenne. Le cahier date ce
  critère du J2, et son repli s'y construit.

## 5. Coût (protocole des temps, D10)

Le témoin est la version étiquetée v2-j0 (commit b9f8fce), jouée dans une copie jetable
(`git worktree add --detach /tmp/temoin-j0 v2-j0`, retirée après les mesures). Il joue sa propre scène disque : graine 11,
structures comprises, sans trame, qu'il n'avait pas. Chaque mesure fait 3 exécutions ; on prend la médiane de chaque tic
sur les exécutions, puis la moyenne, le p99 et le pire de ces médianes.

| Mesure | Commande | Valeur | Charge | Seuil | Tenu |
|---|---|---|---|---|---|
| J1-13a tic, disque 2 000, K = 1, graine 1, 3 000 tics | `node tools/perf.mjs --j1 --cellules 2000 --K 1 --tics 3000 --executions 3 --temoin /tmp/temoin-j0` | moyenne 1,388 ms ; p99 2,485 ms (1,79 × moyenne) ; pire 5,546 ms ; 6,33 itérations du DIC par résolution ; 1 221 cellules à la fin. Témoin : 1,037 ; 2,251 ; 3,246 ms | 0,77 à 0,85 | moyenne ≤ 2 ; p99 ≤ 3 × moyenne ; pire ≤ 10 | oui |
| J1-13a allocations, même scène, 2 000 tics de chauffe, 3 000 mesurés | `node --expose-gc tools/alloc.mjs --scene disque --chauffe 2000 --tics 3000` | 0 ramassage ; tic seul 52,3 octets par tic ; partie entière 81 octets par tic. Au profil, 65,3 octets par tic, dont 40,4 pour l'objet `{ buffer, tic }` de prendreTrame (le lecteur) | — | ≤ 256 octets par tic ; aucun ramassage | oui |
| J1-13a désoptimisations | `node tools/desopt.mjs --scene disque --tics 3000` (et `--tics 10000`) | 0 après le tic 1 000 (0 aussi sur 10 000 tics) | — | aucune | oui |
| J1-13c remplir une trame, disque 7 000 (118 × 118, N = 13 924, 6 921 vivantes) | `node tools/perf.mjs --trame --cellules 7000 --executions 3` | moyenne 0,187 ms ; p99 0,251 ; pire 0,330 | 0,77 à 0,80 | ≤ 0,2 ms | oui en moyenne ; p99 et pire au-dessus |
| copierEtat à Éveil (§ 3.8), scripté d'Éveil, graine 1, une copie par seconde | `node tools/perf.mjs --copie` | moyenne 1,442 ms ; p99 1,590 ; pire 1,892 ; 174 683 octets écrits sur 5 185 266 | 0,87 à 0,92 | publié | — |
| Distances du § 0 à b = 0,15, par source, bornée à 60 | `node tools/perf.mjs --distances` | moyenne 0,055 ms ; p99 0,098 ; pire 0,138 | 1,05 | publié | — |
| Distances, recherche complète | idem | moyenne 1,074 ms ; p99 1,183 ; pire 1,503 | 1,05 | publié | — |

**J1-23, K = 3** : tic sur la scène disque, graine 1, 3 000 tics, 3 exécutions. Les deux premières lignes viennent de
`node tools/perf.mjs --j1 --K 3 --cellules c --tics 3000 --executions 3`. À 8 000 et 10 000 cellules, chaque exécution
a tourné dans son propre processus pour rester sous 2 minutes (`--executions 1 --brut e.json`, puis
`--combiner e1.json e2.json e3.json`). Le disque se résorbe pendant la mesure ; le nombre de cellules à la fin est donné.

| Cellules au départ | À la fin | Moyenne (ms) | p99 | Pire | Itérations du DIC | Charge |
|---|---|---|---|---|---|---|
| 2 000 | 1 521 | 3,73 | 7,02 | 10,26 | 8,79 | 0,68 à 1,01 |
| 5 000 | 1 597 | 7,53 | 11,57 | 18,90 | 8,33 | 1,00 à 1,01 |
| 8 000 | 1 577 | 11,33 | 21,08 | 125,30 | 8,19 | 0,72 à 1,00 |
| 10 000 | 1 512 | 14,05 | 28,67 | 140,04 | 8,22 | 1,00 à 1,33 |

**Coût par étape** (`node tools/perf.mjs --regles --temoin /tmp/temoin-j0`, disque 2 000, 300 tics de chauffe et 2 000
mesurés, 3 exécutions, médianes, charge 0,98 à 1,05) :

| | Total | transport | veines | tissu | structures | coeurs | croissance | pointes | bilans |
|---|---|---|---|---|---|---|---|---|---|
| Mesurée (ms par tic) | 1,205 | 0,614 | 0,296 | 0,078 | 0,071 | 0,034 | 0,020 | 0,057 | 0,011 |
| Témoin v2-j0 | 1,162 | 0,572 | 0,312 | 0,105 | 0,069 | 0,006 | 0,016 | 0,057 | 0,009 |

Les règles nouvelles du J1 se lisent dans l'écart des étapes qui les portent :
- Lobe gras, migration de faim et composerCorps dans « coeurs » : +0,028 ms ;
- pénombre dans « croissance » : +0,004 ms.

L'étape « morceaux » du témoin (0,010 ms) a été fondue dans « coeurs ».

## 6. Déterminisme entre moteurs (J1-05a)

Le harnais `tools/moteurs/harnais.js` n'utilise aucune API de Node ni du navigateur ; un test le vérifie dans
`npm test`. Il joue Éveil avec le scripté d'Éveil, graines 1 à 3, 4 800 tics, et charge le lieu deux fois.

- **Node v22.23.5** (`node tools/moteurs/node.mjs --sortie m-node22.json`) : 480 empreintes par graine, chargements
  identiques. Dernières empreintes : 3 709 658 613, 765 838 339 et 1 097 633 648.
- **Chromium 158** (Chrome installé, canal de Playwright) :
  `PLAYWRIGHT_MODULE=… node tools/moteurs/navigateurs.mjs --navigateurs chromium --canal chrome --sortie m`.
- **Comparaison** (`node tools/moteurs/node.mjs --comparer m-node22.json m-chromium.json`) : identiques, aucun écart.
- **Firefox, WebKit et Node 24** (la majeure paire suivante depuis la correction, § 11.5 ; 23 avant) n'ont tourné que
  dans le workflow `.github/workflows/moteurs.yml`, à la demande et la nuit. Ce rapport n'a pas de résultat pour eux.
- Depuis le retrait des bilans à 1 Hz (§ 11.4), l'état déclaré a changé : les dernières empreintes de Node 22 sont
  786 727 820, 3 171 519 475 et 1 842 159 648 (même commande).

## 7. Images

Les images sont faites par `tools/voir.mjs` (image, mosaique), depuis une partie jouée par l'arène :
- `docs/v2/j1/lot-a/eveil-scripte-g1.png` : partie gagnée, graine 1, aux tics 60, 720 et 1 449 ;
- `docs/v2/j1/lot-a/eveil-inerte-g1.png` : partie inerte, graine 1, aux tics 60, 2 400 et 4 799.

Partie gagnée :
- au tic 60, la goutte est sur F0, les épingles sont sur F1 et sur la tache de F2 ;
- au tic 720, le corps est un cordon F0–F1 avec une avancée vers F2 (95 cellules) ;
- au tic 1 449, une chaîne relie F2, F1, F0 et F4, avec le cœur entre F0 et F1 (154 cellules). Le corps reste mince,
  sans boucle.

Partie inerte :
- jusqu'au tic 2 400, l'exploration rayonne autour de F0 et F1 (90 cellules) ;
- au tic 4 799, F0 et F1 sont épuisés (anneaux gris) et le corps se défait en traits sans débit (75 cellules) ; défaite
  datée.

Ces deux lectures sont les miennes. Aucun critère d'image n'est porté par le lot A.

## 8. Écarts

1. **F4 en (30, 74)** au lieu de (27, 77) du § 4.2 : réglage de la tâche 7 (repli 1 du § 2.4). Voir le § 3.
2. **J1-04b à l'arène** : il contrôle l'invariant à 1e-12, l'identité du transport (`travail.identite`), et le surplus
   égal à la somme des termes avec |arrondi| ≤ 2 à chaque pouls. Il ne refait pas le recalcul indépendant des lignes
   du bilan, qui reste dans les tests du lot 0a.
3. **Arbitrage 10 du § 7.3** : fait par la correction (§ 11.4).
4. **Changements dans des fichiers du corps**, pour J1-13a (aucune désoptimisation après le tic 1 000) :
   - `intention.js` range les cibles des jetons et des épingles en entiers (`x | 0`). Une commande qui portait 10.0
     changeait la forme des jetons au premier remplacement. Les valeurs sont inchangées, les essais des jetons passent.
   - Une branche sans saut dans `coeur.js` (crediterTresor) a été essayée puis retirée : elle faisait allouer le tic
     (186 Ko contre 57 Ko sur 5 000 tics, essai des allocations avec structures).
5. **Désoptimisations restantes dans Éveil** (hors de la scène de J1-13a) : `node tools/desopt.mjs --scene eveil`
   en compte 2 après le tic 1 000 (graine 1), au tic de la victoire (`evaluer` et `etapeObjectifs`, un chemin pris une
   seule fois par partie), et 1 (graine 2), au même endroit.
6. **Workflow moteurs** : la « majeure suivante » de Node, lue comme 23 au lot A, est lue comme 24 depuis la correction
   (§ 11.5).

## 9. Limites

- `zonesCachees` est lu mais n'est pas appliqué : Éveil n'en a aucune.
- Aucun événement de débordement des structures n'est publié. `structuresTronquees` compte les trames tronquées, pas les
  structures.
- **File des événements** : au-delà de FILE_MAX, la file de la trame oublie les plus anciens et les compte dans
  `perdus`.
- **Sauvegarde creuse** :
  - un état simple au-delà de ETAT_SIMPLE_MAX lève une RangeError ;
  - copierEtat compile ses écrivains avec `new Function`, et repasse par le chemin générique si la page le refuse ;
  - ses quelque 3 000 premiers appels allouent (environ 3 Ko chacun) avant que le moteur optimise les écrivains.
- Les murs sont tenus pour fixes : leur liste est faite avec l'écrivain de trame.
- **Scène disque** : le disque se résorbe (2 000 cellules, 1 221 à la fin de J1-13a), donc le coût mesuré est celui
  d'un corps qui diminue. Le témoin joue la graine 11 de son propre perf.mjs.
- **J1-13c** : le seuil de 0,2 ms est tenu en moyenne (0,187 ms) mais pas au p99 (0,251) ni au pire (0,330).
- **J1-23** : à 8 000 et 10 000 cellules, le pire tic (125 et 140 ms, médiane de 3 exécutions) dépasse de loin le p99.
  Je ne l'ai pas analysé.
- J1-11, J1-14, J1-15, J1-16 et J1-18 sont des lots B et C. J1-05b est du lot C.

## 10. Tests

- `npm test` : 490 essais, 485 passent. Les 5 échecs étaient tous rangés par arbitrage avant ce lot :
  - les quatre essais d'émergence (coupe contournée, exploration clairsemée, famine sur 5 puis sur 20 graines) ;
  - le trésor à deux nutriments (tresor.test).
- `npm run verifier` : 94 fichiers, syntaxe correcte.
- Les batteries ne sont pas dans `npm test`. Les commandes sont dans les tables ci-dessus et dans
  `.github/workflows/batteries.yml`.

## 11. Correction (arbitrages du directeur du 07/12, 12 h 15 ; cahier, fin du § 7.5)

Un commit par point, « v2 : correction du lot A, … ». Chaque chiffre vient d'une commande lancée sur la branche, sous
`nice -n 19` ; les tables de l'arène et `tools/morceaux.mjs` sont relancés en entier après chaque point qui peut les
toucher. Après tous les points : `npm test` 495 essais, 490 passent ; `npm run verifier` 94 fichiers, syntaxe correcte.

### 11.1 J1-03 : F0 d'Éveil sous la goutte (arbitrage 1 ; commit 5ef75b9)

- `sceneAppel` (scenes.js) pose F0 d'Éveil (§ 4.2, mêmes données : (52, 52), rayon 2, 23 S par cellule, richesse 1,5,
  odorat 6) sous la goutte, numéro 0 du lieu, puis le flocon cible en (92, 52), numéro 1, inchangé. `cibleAppel(monde)`
  rend le numéro du flocon cible ; le contact de J1-03 (arène) se lit sur lui seul.
- Essai (tests/automates.test.mjs, scène appel), vu en échec avant le changement : deux gisements, F0 aux données
  d'Éveil, ses 13 cellules sous la goutte, le flocon cible à 13 cellules et 715 S.
- **Remesure** (`--critere 3 --graines 1-10`), parties A et E et seuil inchangés :

| graine | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| t_A | 765 | 755 | 758 | 803 | 765 | 784 | 775 | 752 | 1 014 | 874 |
| t_E | — | — | — | — | — | — | — | — | — | — |

  Sans Appel, aucun contact avant 4·t_A sur les 10 graines (t_E/t_A plafonné à 4). **J1-03 tenu, sans le repli gPointe.**
- J1-04b, qui joue cette scène (`--critere 4 --graines 1-10`) : tenu, invariant ≤ 5,8e-15, identité ≤ 2,6e-15,
  |arrondi| ≤ 1,33.

### 11.2 J1-08 : la boîte sans joueur (arbitrage 2 ; commit 891ec55)

**Le diagnostic, vérifié avant d'être suivi.** Rejoué dans une copie jetable (`git worktree add --detach /tmp/diag-a`,
retirée), avec ses scripts : les valeurs se reproduisent exactement. Sur les graines 2 à 5 :

| graine | 2 | 3 | 4 | 5 |
|---|---|---|---|---|
| part reliée | 0,496 | 0,677 | 0,693 | 0,619 |
| première seconde non reliée (tic) | 4 729 | 6 829 | 6 849 | 6 189 |
| cellules du corps du cœur à cet instant | 90 | 93 | 88 | 88 |
| sol à 20 cellules du seul corps du cœur | 6 655 S | 5 664 S | 6 851 S | 7 585 S |
| gisements-secondes manquants tenus par un débris délié (< 30 cellules) | 958 | 326 | 303 | 762 |
| … vides, ou tenus par un gros corps | 0 | 0 | 0 | 0 |

La lecture du rapport (« le cœur décroche ») est donc fausse. **Le cœur n'est jamais délié ni isolé** : un filament
exploratoire touche un gisement lointain, qui devient « atteint » pour toujours (drapeau de sol.js) ; son col meurt de
maigreur dans les 30 tics ; la pointe posée sur le gisement devient un débris délié de 1 à 6 cellules, pointes gelées, qui
absorbe sur place et ne meurt pas. Il tient le gisement « atteint » sans qu'aucune cellule du corps du cœur y soit, et le
corps du cœur ne le rejoint jamais. Ce n'est ni une famine, ni un cœur isolé par des morts de maigreur, ni la règle de
morceau (0 à 2 passages par partie, sans effet).

**Ce qui est corrigé** : la mesure, comme l'arbitrage le demande. Une famine réelle (moins de 1 S de sol, détritus
compris, à 20 cellules ou moins d'une cellule vivante, distance du § 0 : le seuil de J1-07) termine la mesure à son tic,
publié dans `famine` (`tools/morceaux.mjs`, partie08). Essai vu en échec d'abord (tests/morceaux.test.mjs) : sans sol,
famine à la première seconde et mesure close ; dans la boîte, aucune famine dans les 600 premiers tics.

**Remesure** (`node tools/morceaux.mjs --critere 8`, rejouée aussi après le point 4, identique) :

| Scène | Graines | Part des secondes reliées | Repu | Famine |
|---|---|---|---|---|
| Éveil, scripté d'Éveil | 1 à 10 | 1 ; 1 ; 1 ; 1 ; 0,940 ; 1 ; 1 ; 1 ; 1 ; 1 | 0,20 à 0,45 (moyenne 0,35) | aucune |
| Référence et son joueur | 1 à 5 | 1 partout | 0,82 à 0,87 (moyenne 0,85) | aucune |
| Boîte sans joueur | 1 à 5 | **1 ; 0,496 ; 0,677 ; 0,693 ; 0,619** | 0,94 à 0,95 | aucune avant la perte du cœur |

Aucune famine n'est constatée dans la boîte : quand le cœur se perd (plusDeCoeur, graines 2 à 5 ; tics 9 512, 10 089,
9 870 et 9 995 au diagnostic), il reste plus de 1 S à portée. Une famine ne raccourcirait d'ailleurs rien : les secondes
non reliées commencent entre 4 729 et 6 849, avec 5 600 à 7 600 S à 20 cellules du corps du cœur.

**J1-08 reste manqué** (boîte, graines 2 à 5). Aucune règle du code n'est fautive : la cause tient à deux règles écrites
(« un corps délié a ses pointes gelées », § 7.3, tâche 2 ; « atteint » une fois pour toutes, dans la définition de J1-08)
et à la physique du col (morts en deux phases). Aucune règle n'est inventée. Propositions au directeur, chiffrées par le
diagnostic (graines 1 à 5) :
1. dégeler les pointes de tout corps délié : 0,799 / 0,915 / 0,647 / 0,837 / 0,930 ; dégeler celles des débris de moins
   de 30 cellules : 0,661 / 0,915 / 0,677 / 0,836 / 0,930. Insuffisant seul : les débris qui repoussent reçoivent des
   cœurs provisoires et tiennent les gisements hors du corps de coeurs[0] ;
2. ne compter dans J1-08 que les gisements atteints par le corps de coeurs[0] (un gisement touché seulement par un débris
   délié n'y entre pas) : c'est changer la mesure, donc un arbitrage ; non mesuré ;
3. sinon, publier la boîte telle quelle avec la lecture ci-dessus. Les replis du § 2.4 ne corrigent rien (pasFaim 30 :
   1 / 0,473 / 0,667 / 0,677 / 0,630 ; plafondActeI 120 : 0,687 / 1 / 0,687 / 0,705 / 0,668).

Écart : le cahier mesure J1-08 « avec coeurMorceau = 0 », écrit avant l'arbitrage 1 du corps qui a fait de 1 la valeur
du jeu. L'outil mesure le jeu (coeurMorceau = 1). *Phrase corrigée (correction 2, § 12.4)* : « sans effet dans
la boîte » était faux ; à b3adc1a, la boîte donne 1 / 0,496 / 0,788 / 0,843 / 0,715 à coeurMorceau = 0 contre
1 / 0,496 / 0,677 / 0,693 / 0,619 à 1, avec 0 à 2 passages « morceau » par partie.

### 11.3 J1-25 : la chronique (arbitrage 3 ; commit a5f697b)

**Levier (b), la politique de la chronique** (`tools/automates/chronique.mjs`), d'après le diagnostic :
- au tic 0, Appel de F1 (inchangé) ;
- 200 tics après l'intentionAtteinte de F1 (la décision « où reposer le jeton » de 0:30), Appel « étendue » vers le centre
  de la tache de F2 lu dans la trame ;
- au gisementRevele de F2, cette épingle est remplacée par F2 (gisement) et la tache de F4 est appelée avec le jeton libre
  (si l'épingle n'est pas posée, F2 et la tache de F4 sont appelés comme avant) ;
- le remplacement de F4 par la tache de F3 vient au gisementAtteint de F4, non plus 100 tics après F2 (levier (a)) ; si
  l'épingle de F4 est déjà atteinte, la tache de F3 est appelée avec le jeton libre.

C'est un **écart avec le § 2.2** (« au gisementRevele de F2, il appelle F2 et la tache de F4 ; 100 tics plus tard, il
remplace ») : le délai seul ne suffit pas (diagnostic : 0 à 1 victoire sur 5 de 50 à 500 tics), et un délai fixe ne tient
que s'il tombe après l'atteinte de F4 (900 tics : 5 sur 5 ; de 600 à 800 : 2 à 4 sur 5). Les leviers (c) (curiositeDepart,
odorat) et (d) (prélèvement de 4 à 40, plafond 120) ne ramènent pas le repu dans les 30 % (diagnostic) : non adoptés.

L'arène exige maintenant l'ordre des événements (`ordreChronique` ; champs `ordre` et `victoire` de chaque ligne). Essais
vus en échec d'abord : tests/automates.test.mjs (la chronique, commande par commande, graine 1) et tests/arene.test.mjs
(l'ordre).

**Remesure** (`--critere 25`, graines 1 à 5 ; puis 6 à 10, hors plan) :

| graine | F1 (300) | F2 (700) | repu (1 200) | affamé (1 500) | victoire (2 100) | ordre |
|---|---|---|---|---|---|---|
| 1 | 269 (−10 %) | 628 (−10 %) | 3 030 (+153 %) | 659 (−56 %) | 1 560 (−26 %) | non |
| 2 | 349 (+16 %) | 660 (−6 %) | 2 548 (+112 %) | 359 (−76 %) | 1 520 (−28 %) | non |
| 3 | 319 (+6 %) | 720 (+3 %) | 2 789 (+132 %) | 359 (−76 %) | 1 680 (−20 %) | non |
| 4 | 349 (+16 %) | 703 (+0 %) | 3 281 (+173 %) | 359 (−76 %) | 1 970 (−6 %) | non |
| 5 | 289 (−4 %) | 676 (−3 %) | 2 804 (+134 %) | 299 (−80 %) | 1 670 (−20 %) | non |
| 6 à 10 | 299 à 389 | 654 à 740 | 2 087 à 2 539 | 359 à 659 | 1 490 à 1 840 | non |

- **Victoire du joueur de la chronique : 5 sur 5 avant 2 400** (1 520 à 1 970 ; graines 6 à 10 : 5 sur 5, 1 490 à 1 840).
  Avant la correction : 1 sur 5.
- F1, F2 et la victoire sont dans les 30 % sur chaque graine.
- **Hors des 30 % et hors de l'ordre** : le repu (2 548 à 3 281, après la victoire) et l'affamé (299 à 659, au premier
  épisode de faim, juste après F1, avant F2 sur 4 graines sur 5). **J1-25 reste manqué** sur ces deux instants.

**Chronique recalée proposée** (le directeur l'arrête) : F1 vers 300 ; affamé vers 400 (premier épisode de faim, après
F1) ; F2 vers 700 ; remplacement de F4 par F3 à l'atteinte de F4 (vers 1 500) ; victoire vers 1 700 ; repu après la
victoire (vers 2 900), ou retiré de J1-25 et laissé au seul J1-27. L'ordre devient F1, affamé, F2, victoire, repu.

### 11.4 Arbitrage 10 : bilans à 1 Hz retirés (commit 233fbf4)

- **Retiré** : `bilanOrganisme` et le compte rendu de chaque seconde dans `org.etat.bilan` (différences des cumuls,
  `brule`, stocks `mobile`, `provision`, `chantier`, `tissu`, `tresor`, `total`, `cellules`, `biomasse`, `nees`, `mortes`,
  `tic`), les cumuls « vus » `org.etat.vu`, et la constante `STOCKS` de corps.js. `org.etat.bilan` ne porte plus que le
  bilan du pouls. `matiereOrganisme` (bilan.js) calcule à chaque tic `bilan.matiere`, que l'arrondi du pouls lit (mêmes
  sommes, dans le même ordre).
- **Lecteurs repris** :
  - scenes.js, joueur à intentions : réserve et stock mobile relevés par le joueur à la fin de chaque seconde, mêmes
    sommes et mêmes instants que le bilan retiré (ses décisions sont inchangées : l'essai du trésor à deux nutriments
    donne les mêmes trésors, 5,25 et 276,75) ;
  - tools/voir.mjs : la légende montre l'extrait cumulé au lieu de l'extrait de la dernière seconde ;
  - essais : bilan (conservation seconde par seconde recomptée depuis l'état et les cumuls, même tolérance 1e-9 ; nouvel
    essai, vu en échec d'abord, qui vérifie qu'aucun bilan à 1 Hz ne reste), modele (§ 3.11, recompté, même tolérance),
    etat (la liste des champs jamais écrits), minimum (stock de sucre recompté, même seuil), émergence à deux nutriments
    (extrait de la dernière seconde par différence des cumuls, mêmes seuils).
- **Journal enregistré** : `tests/donnees/j1-01-g1.json` réenregistré par
  `node tools/arene.mjs --critere 1 --graines 1-1 --enregistrer tests/donnees/j1-01-g1.json`. Le journal et l'issue
  sont identiques à l'ancien fichier (victoire au tic 1 450) ; seules les empreintes changent, avec l'état déclaré.
- modele.md, § 3.11, § 2 et la liste des champs de l'état : mis à jour.
- **Critères rejoués** : J1-01 1 380 à 1 690 (moyenne 1 516) ; J1-02 tenu ; J1-03 tenu (mêmes t_A) ; J1-04b tenu ;
  J1-07 tenu (aucune mort, 15 parties) ; J1-08 identique au § 11.2 ; J1-10 1 130 à 1 300 ; J1-25 mêmes instants qu'au
  § 11.3. Aucune valeur n'a bougé.

### 11.5 Workflow moteurs : la majeure suivante (arbitrage 6 ; commit de1fad0)

- **Ce que j'ai lu.** Le cahier (J1-05a, § 2.3) : « deux Node (V8 ; la version de verification.yml et la majeure
  suivante) ». verification.yml joue Node 22. Le workflow lisait 23, la majeure de numéro suivant. Node 23 est une
  version impaire : elle n'a jamais eu de suivi long et n'est plus maintenue depuis juin 2025. La majeure publiée qui suit
  22 parmi les versions suivies est 24 (version paire, suivi long depuis octobre 2025).
- **Corrigé** : la matrice de `.github/workflows/moteurs.yml` joue 22 et 24 ; la comparaison lit `moteurs-node24.json`.
  Essai (tests/moteurs.test.mjs), vu en échec sur l'ancien workflow : la matrice vaut [v, v + 2], v étant la version
  paire de verification.yml.
- Firefox, WebKit et Node 24 se jugent au premier passage du workflow (arbitrage 6) ; ce rapport n'a pas leur résultat.

### 11.6 Coût du tic (J1-13a), entrelacé contre 82f3899

Copie jetable de 82f3899 (`git worktree add --detach /tmp/perf-82f 82f3899`, retirée ensuite). Scène disque,
2 000 cellules, K = 1, graine 1, 3 000 tics.

| Protocole | Version | Moyenne (ms) | p99 | Pire | p99 / moyenne | Charge |
|---|---|---|---|---|---|---|
| `--executions 3` par processus, ordre base, corrigée, corrigée, base | 82f3899 | 1,194 ; 1,231 | 2,118 ; 2,190 | 2,837 ; 3,336 | 1,77 ; 1,78 | 1,03 à 1,07 |
| idem | corrigée | 1,220 ; 1,208 | 2,149 ; 2,126 | 3,147 ; 3,344 | 1,76 ; 1,76 | 1,03 à 1,05 |
| une exécution par processus, ordre alterné, 3 de chaque, médianes par tic (`--brut`, `--combiner`) | 82f3899 | 1,396 | 6,220 | 31,25 | 4,46 | 1,31 à 1,48 |
| idem | corrigée | 1,389 | 5,978 | 28,77 | 4,30 | 1,31 à 1,44 |

- Le coût du tic ne change pas (écart dans le bruit, de −1 % à +2 %). **J1-13a tenu** au protocole du lot A (moyenne
  ≤ 2 ms, p99 ≤ 3 × moyenne, pire ≤ 10 ms), comme à 82f3899.
- Dans un processus neuf par exécution, le p99 et le pire montent pour les deux versions de la même façon : ce sont les
  premiers tics, non optimisés, de chaque processus. Ce protocole n'est pas celui de J1-13a.
- Allocations (`node --expose-gc tools/alloc.mjs --scene disque --chauffe 2000 --tics 3000`) : 0 ramassage, 52,3 octets
  par tic pour le tic seul. Désoptimisations (`node tools/desopt.mjs --scene disque --tics 3000`) : 0 après le tic 1 000.

### 11.7 Ce qui reste en échec

- **Essais** (`npm test`, 5 sur 495), tous rangés avant ce lot et inchangés :
  - émergence : une coupe de tronc est contournée s'il existe une boucle (graine 3) ;
  - émergence : l'exploration sans cible reste clairsemée ;
  - émergence : famine, graines 1 à 5 ;
  - émergence : famine, graines 1 à 20 ;
  - trésor : à deux nutriments (graine 1 : 5,25 et 276,75 contre 5,4 et 404,1).
- **Critères manqués** :
  - J1-08, boîte sans joueur, graines 2 à 5 (§ 11.2) : au directeur ;
  - J1-25, repu et affamé hors des 30 % et hors de l'ordre, sur les 5 graines (§ 11.3) : chronique recalée proposée ;
  - J1-28 Franc et Fort : daté du J2 (arbitrage 4), non rejoué ;
  - J1-13c au p99 et au pire (§ 9), non rejoué : la correction ne touche pas l'écriture de la trame.


## 12. Correction 2 (arbitrages du directeur du 07/12, 14 h 30 ; cahier, fin du § 7.5)

Un commit par point, « v2 : correction 2 du lot A, … », sur b3adc1a. Chaque chiffre vient d'une commande lancée sur la
branche sous `nice -n 19`, critères joués graine par graine en parallèle (4 processus) ; tables de l'arène et
`tools/morceaux.mjs` rejouées en entier après chaque point. État final : `npm test` 505 essais, 500 passent (les 5
échecs du § 12.6) ; `npm run verifier` 94 fichiers, syntaxe correcte.

### 12.1 Point 1 a : un corps sans cœur n'absorbe pas (commit 5873746)

- Règle (transport.js, absorption) : une cellule d'un corps délié (`tDelie ≥ 0`, posé par composerCorps au tic ≡ 9) ne
  puise plus dans le sol (`rs = tDelie[i] >= 0 ? 0 : sol[i]`). Le cœur provisoire (délié de 180 tics ou plus, 30 cellules
  ou plus, sur un gisement non vide) rend l'absorption, puisque son corps n'est plus délié. La matière reste exacte (le
  terme est seulement nul).
- Essais vus en échec d'abord (tests/delie.test.mjs, bande de x = 2 à 40 coupée en x = 9 au tic 1) : le délié ne puise
  pas dans le gisement B ; le cœur provisoire naît au tic 189 et l'absorption revient. Le recalcul indépendant de
  tests/lignes.test.mjs suit la règle.
- Mesure : J1-08 boîte 1 / 0,490 / 0,710 / 0,626 / 0,638 (coeurMorceau = 0 : 1 / 0,508 / 0,710 / 0,711 / 0,638),
  encore manqué ; J1-01, 02, 03, 07, 10, 25, 27 inchangés. Nouveau : l'essai « coupe d'une vraie boucle » échoue
  (graine 1) ; « coupe de tronc contournée » passe.

### 12.2 Point 1 b : tenir un gisement (commit 9ba46bb)

- `gisementTenu(monde, org, numero, lab = 0)` (coeur.js, lecture hors du tic) : vrai si une cellule vivante d'un corps
  qui porte un cœur de l'organisme est sur le gisement (et de ce corps-là si `lab` est donné). « Atteint » (drapeau de
  sol.js) reste à la révélation et à `gisementAtteint`.
- J1-08 compte les gisements tenus et non épuisés (`cibleJ108`, tools/morceaux.mjs) ; un gisement relié est tenu par le
  corps de coeurs[0]. Essais vus en échec d'abord (tests/delie.test.mjs) : A tenu, B atteint par le délié mais non tenu
  ({ cibles 1, reliés 1 }) ; après le cœur provisoire { 2, 1 } ; un gisement épuisé ne compte pas.
- Mesure : **J1-08 boîte 1 / 1 / 1 / 1 / 1** (coeurMorceau = 0 : idem), Éveil 0,977 à 1, référence 1 partout. Le
  dégel des pointes (point 1 c) n'a donc pas été fait.

### 12.3 Point 2 : chronique recalée (commit a71c827)

- Arène (tools/arene.mjs) : F1 300, F2 700, lieuGagne 1 750, chacun à 30 % près, dans cet ordre (`ordreChronique`) ;
  coeurRepu et coeurAffame publiés sans seuil ; coeurRepu avant lieuGagne sur au moins 4 graines sur 5
  (`repuAvantVictoire`, `repuRequis(5) = 4`).
- Levier : le plafond de l'acte I (`plafondActeI`) passe de 60 à **15 S** (valeurs permises 15, 60, 120). Le prélèvement
  du cœur est inchangé. J1-27 se juge toujours à 60 S (surcharge dans tests/tresor.test.mjs, comme le cahier l'écrit) et
  passe aussi à 15 S (information).
- Exploration (J1-25, graines 1 à 5, repu avant victoire) : prélèvement 16, 24, 40 à plafond 60 : au plus 1 sur 5 ;
  plafond 50, 40, 30 : repu vers 2 100 à 2 900 tics, après la victoire ; 25 : 1 sur 5 ; 20, 15, 10 : repu de 400 à
  600 tics, avant la victoire sur les graines 1 à 10. Le goulot est le trésor qui se remplit pendant la croissance.
  Entre 20, 15 et 10, J1-08 Éveil graine 5 décide : 0,890 à 20 (manqué), **0,965 à 15**, 0,919 à 10 (et référence
  graine 3 à 0,892 à 10).
- J1-25 au plafond 15 (`node tools/arene.mjs --critere 25 --graines g-g`, g = 1 à 5) :

| graine | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| intentionF1 (300) | 269 | 349 | 319 | 349 | 289 |
| revelationF2 (700) | 649 | 682 | 737 | 712 | 699 |
| coeurRepu (publié) | 418 | 523 | 508 | 531 | 470 |
| coeurAffame (publié) | 659 | 359 | 359 | 359 | 299 |
| lieuGagne (1 750) | 1 580 | 1 650 | 1 720 | 1 920 | 1 780 |
| repu avant la victoire | oui | oui | oui | oui | oui |

  **J1-25 tenu, 5 sur 5.** Graines 6 à 10 (information) : repu 455 à 576, victoire 1 560 à 1 830.
- Le journal de J1-01 graine 1 est réenregistré (le jeu diverge après le tic 2 400 ; victoire au tic 1 450 inchangée).
  Essais adaptés au plafond du jeu : coeurs (fonte bornée par `plafondCoeur`), partie (plafond 15). modele.md : table des
  paramètres régénérée (`node tools/modele.mjs --ecrire`).
- **Cahier** (hors dépôt, mis à jour) : § 2.3 J1-08 (règles du jeu, « tenus », coeurMorceau = 0 caduc) et J1-25
  (chronique recalée, politique, seuils, levier) ; § 4.5 (acte I [15, 0, 0], J1-27 à 60 S) ; § 4.7 (repu « avant la
  victoire », trésor 15 / 15 S, affamé sans instant, victoire 3:30 → 2:55). **Restent à reprendre par le rédacteur**,
  non touchés : § 1 (« 60 / 60 S », repu « vers 2 min ») ; § 2.2 (scènes à l'acte I « plafond [60, 0, 0] » ; Éveil
  « plafond 60 S ») ; § 5.1 (bandeau « 60 / 60 S ») ; § 7.3 (plafond [60, 0, 0] à l'acte I ; « coeurMorceau = 0 en
  jeu », contraire à l'arbitrage du 07/12, 10 h 50).

### 12.4 Point 3 : mineurs de l'arbitrage 5 (commit 5308ec9)

- **J1-08 mesuré sous les règles du jeu** : fait aux points 1 a et 1 b ; coeurMorceau = 0 publié pour information. La
  phrase « sans effet dans la boîte » du § 11.2 est corrigée : à b3adc1a (copie jetable), la boîte donne
  1 / 0,496 / 0,788 / 0,843 / 0,715 à coeurMorceau = 0 contre 1 / 0,496 / 0,677 / 0,693 / 0,619 à 1.
- **La passe de J1-25 exige la victoire** (`jugerChronique`, `victoireChronique` : lieuGagne avant le tic 2 400). Essai
  dans tests/arene.test.mjs. Avec les seuils actuels la condition est redondante (1 750 × 1,3 = 2 275 < 2 400) : retirer
  `&& victoire` ne fait échouer aucun essai ; elle est écrite pour qu'un recalage ne la perde pas.
- **Le joueur à intentions recompte ses stocks depuis le monde** à la décision (scenes.js, `stockLibre`), sans relevé
  gardé d'une seconde à l'autre. Essai tests/joueur-intentions.test.mjs vu en échec d'abord : un joueur neuf posé sur
  un monde restauré lit le monde à sa première décision et appelle le gisement du nutriment manquant.
- **Mutation « remise à zéro à la famine »** : tests/morceaux.test.mjs, lieu d'essai à un petit gisement (rayon 2,
  2 S par cellule) tenu sous la goutte : famine au tic 129, 12 secondes comptées, part 1. Le mutant
  (`vues = 0; reliees = 0` à la famine, appliqué puis retiré) fait échouer l'essai.

### 12.5 Mesures finales (HEAD 5308ec9)

| Critère | Résultat | Tenu |
|---|---|---|
| J1-01 victoire (tic), graines 1 à 10 | 1 450 1 530 1 380 1 660 1 690 1 590 1 450 1 400 1 530 1 480 | oui |
| J1-02 | 10 sur 10 | oui |
| J1-03 tA, graines 1 à 10 ; tE | 765 755 758 803 765 784 775 752 1 014 874 ; aucun | oui |
| J1-07 Éveil (10) et boîte (5) | tous vivants | oui |
| J1-08 Éveil, graines 1 à 10 | 1 1 1 1 0,965 1 1 1 1 1 (coeurMorceau = 0 : graine 5 à 0,946) | oui |
| J1-08 référence, graines 1 à 5 | 1 1 1 0,993 1 (coeurMorceau = 0 : graine 4 à **0,875**, information) | oui |
| J1-08 boîte, graines 1 à 5 | 1 1 1 1 1 (coeurMorceau = 0 : idem) | oui |
| J1-10 premier tronc ; tenu | 341 à 441 ; 1 130 à 1 300 | oui |
| J1-25 | § 12.3, 5 sur 5 | oui |
| J1-27 (60 S) | essai tresor 4 | oui |
| J1-04b | 30 parties ; invariant ≤ 4,48e-15 ; identité ≤ 2,90e-15 ; arrondi ≤ 1,41 | oui |
| J1-09 | délai 51 partout | oui |

**Coût du tic (J1-13a), entrelacé contre b3adc1a** (copie `git worktree add --detach`, retirée ensuite ;
`node tools/perf.mjs --j1 --cellules 2000 --K 1 --tics 3000 --executions 3`, ordre base, corrigée, corrigée, base, base,
corrigée, base, corrigée, corrigée, base) :

| Version | Moyennes (ms) | Médiane | p99 / moyenne | Pire (ms) |
|---|---|---|---|---|
| b3adc1a | 1,279 ; 1,266 ; 1,241 ; 1,357 ; 1,182 | 1,266 | 1,77 à 2,16 | 3,38 à 6,12 |
| corrigée | 1,219 ; 1,339 ; 1,258 ; 1,215 ; 1,308 | 1,258 | 1,71 à 1,97 | 3,62 à 5,61 |

Écart dans le bruit (−0,6 % sur les médianes). Les charges relevées vont de 1,4 à 5,2 (machine partagée, mes propres
mesures en fin de file) : au-dessus du plafond de 1,5 du protocole D10 sauf la dernière, mais égales pour les deux
versions puisque entrelacées. **J1-13a tenu** (moyenne ≤ 2 ms, p99 ≤ 3 × moyenne, pire ≤ 10 ms). Allocations
(`node --expose-gc tools/alloc.mjs --scene disque --chauffe 2000 --tics 3000`) : 0 ramassage, 53,3 octets par tic pour
le tic seul. Désoptimisations (`node tools/desopt.mjs --scene disque --tics 3000`) : 0 après le tic 1 000.

**Cas stables de J1-06b** (une règle du corps a changé : absorption du délié ; `node tools/convergence.mjs
--tolerances 1e-3 --graines g --json`, graines 1 à 20 appariées, b3adc1a contre la branche) :

| grandeur | b3adc1a | corrigée | écart des moyennes | pire écart par graine | seuil 5 % |
|---|---|---|---|---|---|
| cordon : une seule veine | 91 s | 91 s | 0 % | 0 % | tenu |
| cordon : largeur à 60 s | 5 | 5 cellules | 0 % | 0 % | tenu |
| livraison au cœur, 360 à 420 s | 2,1781 S/s | 2,1768 S/s | −0,06 % | −1,02 % (graine 16) | tenu |
| famine : moitié perdue | 163,80 s | 163,75 s | −0,03 % | −1,23 % (graine 3) | tenu |

### 12.6 Ce qui reste en échec

- **Essais** (`npm test`, 5 sur 505) :
  - émergence : la coupe d'une vraie boucle est contournée, celle d'un pont ne l'est pas (graine 1 ; **nouveau depuis le
    point 1 a** : le débris délié n'absorbe plus) ;
  - émergence : l'exploration sans cible reste clairsemée (graine 2 : 57 cellules, prototype 76) ;
  - émergence : famine, graines 1 à 5 (graine 1 : lointain 0,402, proche 0,395) ;
  - émergence : famine, graines 1 à 20 ;
  - trésor : à deux nutriments (graine 1 : 5,25 et 276,75 contre 5,4 et 404,1).
  « Une coupe de tronc est contournée s'il existe une boucle » passe désormais.
- **Critères manqués** : aucun parmi ceux rejoués. J1-08 référence à coeurMorceau = 0 (graine 4, 0,875) est publié
  pour information seulement. J1-28 Franc et Fort (daté du J2) et J1-13c au p99 et au pire ne sont pas rejoués.

## 13. Correction 3 (arbitrages du directeur sur la correction 2, 07/12, 14 h 50 ; cahier, fin du § 7.5)

Un commit par point, « v2 : correction 3 du lot A, … », sur 642c15a, dans l'ordre de l'arbitrage (2, 3, 4, 1, 6, 5, 7,
8), plus une suite du point 2 (allocation). Chaque chiffre vient d'une commande lancée sur la branche sous `nice -n 19`,
critères joués graine par graine en parallèle (4 processus). Après chaque point qui touche une règle (2, 3, 1), J1-01,
02, 03, 07, 08 (Éveil, référence, boîte), 10, 25, 27 et `npm test` ont été rejoués. État final (HEAD d4d71da) :
`npm test` 513 essais, 508 passent, 0 skip ni todo (les 5 échecs du § 13.11) ; `npm run verifier` 95 fichiers, syntaxe
correcte.

### 13.1 Point 2 : un cœur repu n'affame plus sa propre cellule (commit 39ad05c, suite d4d71da)

- Règle (tissu.js) : le puits éteint (hK = 0) ne coupe que le prélèvement vers le trésor ; la cellule d'un cœur repu
  d'au moins un nutriment garde au moins la cible d'une empreinte pleine (`pEmpreinte`). Marque `coeurRepuIci` (tableau
  de travail, veines.js), posée et effacée par l'étape du tissu, sans branche.
- Essai tests/coeur-repu.test.mjs vu en échec d'abord (référence, graine 1, plafond 15, 12 000 tics) : avant, la cible de
  la cellule du cœur restait sous `pEmpreinte` pendant 362 s, m tombait à 0,082 au tic 6 500, coeurPerdu au tic 6 692,
  partie perdue ; après, cœur de départ vivant au tic 12 000. Recalcul indépendant de la cible (tests/modele.test.mjs)
  et modele.md § 3.5, § 3.9.
- Plafond de l'acte I remesuré : **15 S reste** (J1-25 5 sur 5 ; J1-08 référence 1 partout). Journal de J1-01 graine 1
  réenregistré (journal et victoire au tic 1 450 inchangés, pic 378 → 377).
- **Suite (d4d71da) : allocation.** La mesure 2 de `tools/alloc.mjs` (scène disque, tic seul) donnait 683 octets par tic
  depuis 39ad05c, contre 53,3 à 642c15a. Cause : la nouvelle trajectoire porte vers le tic 6 400 un premier segment du
  squelette sans aucune cellule à section ; `sectionSegment` (structures/extraction.js) prenait une branche jamais
  parcourue, se désoptimisait (« Insufficient type feedback for generic keyed access ») et mettait en boîte 42 Kio par
  passe (profil : 1,63 Mo sur 400 tics, tous là). Elle calcule désormais ses deux voies et ses deux prolongements, puis
  choisit, à valeurs identiques (journal de J1-01 rejoué à l'identique, batterie identique). Essai tests/tic.test.mjs vu
  en échec d'abord : aucune désoptimisation après le tic 1 000, scène disque graine 1, 7 000 tics, structures comprises.
  Après : **56,7 octets par tic**, 0 ramassage.

### 13.2 Point 3 : droit au cœur provisoire lu à la naissance du délié (commit 7ece20b)

- Champ déclaré `droitProvisoire` (coeur.js) : composerCorps donne le droit à un corps qui devient délié avec 30 cellules
  ou plus, et le garde tant qu'il a au moins 15 cellules ; coeursProvisoires lit ce droit au lieu de la taille du moment.
- Essais tests/delie.test.mjs vus en échec d'abord : né à 30 et réduit à 20, cœur au tic 189 ; réduit à 14, aucun ; né
  à 25, aucun ; scène de la contre-épreuve (référence, graine 2, coupe au tic 4 200 de (56, 38) à (56, 42)) : délié de
  31 cellules sur le gisement 1, passé sous 30, cœur provisoire au tic 4 389 (avant : aucun).
- modele.md (§ 1, § 3.9, § 5, § 11). Journal de J1-01 réenregistré (nouveau champ dans l'empreinte ; issue identique).

### 13.3 Point 4 : un délié n'absorbe ni gisement ni détritus (commit 794b6aa)

- La règle du code (transport.js, `rs = tDelie ≥ 0 ? 0 : sol`) la tenait ; rien ne l'essayait hors gisement. Essai :
  détritus (2 S par cellule) sous 27 cellules du délié et 3 du corps du cœur ; du tic 9 au tic 99 le délié n'en reprend
  rien, le corps du cœur les reprend, matière exacte. Il tue les deux mutations « le délié absorbe hors gisement » (sans
  branche et avec `&&`), qui passaient toute la suite. modele.md § 3.3.

### 13.4 Point 1 : J1-08 boîte (commit fbf0fcb)

- `compteurJ108` (tools/morceaux.mjs) publie sans seuil `sansGisement`, les secondes où le corps de coeurs[0] ne tient
  aucun gisement alors que du sol reste ; `jouer` (tools/arene.mjs) arrête toute partie à l'issue « perdu ».
- Essais vus en échec d'abord : un provisoire tient deux gisements que coeurs[0] ne tient pas ({ 3, 1 }, 18 secondes
  reliées sur 21, puis sansGisement 1) ; une partie tuée au tic 100 s'arrête au tic de la défaite (avant : 599). Le
  mutant « reliées++ sans condition » fait échouer ces essais.
- Boîte, graines 1 à 5 : part 1 partout, 1 200 secondes comptées, sansGisement 29, 494, 490, 497, 494, parties en cours
  au tic 12 000 ; référence : sansGisement 176, 141, 162, 138, 137.

### 13.5 Point 6 : J1-27 aussi à la valeur du jeu (commit aa385ee)

- tests/tresor.test.mjs : disque nourri sans surcharge (15 S), graines 1 à 5, mêmes seuils qu'à 60 S : trésor plein au
  tic 121, repu aux tics 179 à 180, Lobe à 83,0 à 83,1 % de ΣRc, prélevé 0 pendant le repu, matière ≤ 1,28e-15. À 60 S
  inchangé (plein au tic 320, repu 423 à 466, Lobe 81,5 à 82,0 %).

### 13.6 Point 5 : « coupe d'une vraie boucle », graine 1 (commit 14a9eb9)

- Outil `tools/boucle-diag.mjs`, note dans tests/coupe.test.mjs. **Verdict : boucle fragile après divergence de
  trajectoire, pas une perte du contournement.** Aucun délié pendant les 30 s jouées depuis l'instantané ; empreintes
  identiques jusqu'à 250 s entre HEAD et HEAD à l'ancienne absorption ; même veine (85, 66)-(86, 67), même route de
  7 arêtes. À b3adc1a et à l'ancienne absorption : flux coupé 0,200, hausse + 0,036 (seuil 0,020). À HEAD : 0,252
  coupé, route déjà chargée à 0,302 et 0,331 dans le témoin, hausse + 0,006 (seuil 0,025), seule candidate, livraison
  1,000. Graines 2 à 10 : hausse au-dessus du seuil partout. Seuil inchangé ; au directeur.

### 13.7 Point 7 : absorption jusqu'au calcul des corps (commit 75f7828)

- Accepté et écrit (modele.md § 3.9) : le statut délié est calculé une fois par seconde ; un morceau coupé absorbe
  encore jusqu'à 9 tics (scène coupée au tic 11 : 0,66 S pris sur B, 99,0151 → 98,3598, délié au tic 19).

### 13.8 Point 8 : cahier (commit 2a420ad, vide)

- Copie du cahier lue par le correcteur (hors dépôt), chaque reprise marquée « correction 3 du lot A, 07/12 » avec
  l'ancienne valeur : § 1 (15 / 15 S, repu vers 45 s) ; § 2.2 ([15, 0, 0]) ; § 2.3 (J1-03 goutte à 15 S ; J1-27 aussi à
  15 S ; J1-08 sansGisement et arrêt à « perdu ») ; § 5.1 (bandeau 15 / 15 S) ; § 7.2 (coeurMorceau 1 en jeu) ; § 7.3
  (plafonds [15, 0, 0], plafondActeI 15, 60 ou 120, coeurMorceau = 1 en jeu).

### 13.9 Mesures finales (HEAD d4d71da ; batterie identique à 2a420ad)

| Critère | Résultat | Tenu |
|---|---|---|
| J1-01 victoire (tic), graines 1 à 10 | 1 450 1 530 1 380 1 660 1 690 1 590 1 450 1 400 1 530 1 480 | oui |
| J1-02 | 10 sur 10 | oui |
| J1-03 tA, graines 1 à 10 ; tE | 765 755 758 803 765 784 775 752 1 014 874 ; aucun | oui |
| J1-07 Éveil (10) et boîte (5) | tous vivants, boîtes en cours au tic 11 999 | oui |
| J1-08 Éveil, graines 1 à 10 | 1 1 1 1 0,963 1 1 1 1 1 ; sansGisement 0 | oui |
| J1-08 référence, graines 1 à 5 | 1 partout ; sansGisement 176 141 162 138 137 ; repu 0,86 à 0,91 | oui |
| J1-08 référence, coeurMorceau = 0 (information, à 2a420ad) | 0,772 1 0,600 0,941 1 ; graine 3 perdue (plusDeCoeur) au tic 10 875 | — |
| J1-08 boîte, graines 1 à 5 | 1 partout ; sansGisement 29 494 490 497 494 ; repu 0,99 (idem à coeurMorceau = 0) | oui |
| J1-10 premier tronc ; tenu | 341 à 441 ; 1 130 à 1 300 | oui |
| J1-25 | F1 269 349 319 349 289 ; F2 649 682 737 712 699 ; repu 418 523 508 531 470 ; victoire 1 580 1 650 1 720 1 970 1 780 ; 5 sur 5 | oui |
| J1-27 | 60 S et 15 S | oui |
| J1-04b (à 2a420ad) | 30 parties ; invariant ≤ 4,15e-15 ; identité ≤ 2,69e-15 ; arrondi ≤ 1,34 | oui |
| J1-09 (à 2a420ad) | délai 51 partout | oui |

### 13.10 Coût, allocations, J1-06b

**Coût du tic (J1-13a), entrelacé contre 642c15a** (copie `git worktree add --detach`, retirée ensuite ;
`node tools/perf.mjs --j1 --cellules 2000 --K 1 --tics 3000 --executions 3`, à 2a420ad, ordre base, corrigée, corrigée,
base, base, corrigée, base, corrigée, corrigée, base ; charge de 5,8 à 1,5, mesures marquées `valide: false`, égales
pour les deux versions puisque entrelacées) :

| Version | Moyennes (ms) | Médiane | p99 / moyenne | Pire (ms) |
|---|---|---|---|---|
| 642c15a | 1,524 ; 1,174 ; 1,417 ; 1,321 ; 1,252 | 1,321 | 1,72 à 2,24 | 3,24 à 7,70 |
| corrigée | 1,383 ; 1,257 ; 1,185 ; 1,366 ; 1,266 | 1,266 | 1,80 à 2,14 | 2,91 à 6,67 |

Après d4d71da (ordre corrigée, base, base, corrigée, corrigée, base ; charge 4,4 à 2,1) : corrigée 1,244 ; 1,272 ;
1,257 (médiane 1,257, p99 / moyenne 1,72 à 2,09, pire 3,35 à 5,09) ; 642c15a 1,272 ; 1,298 ; 1,252 (médiane 1,272).
Cellules en fin : 1 187 contre 1 188. **J1-13a tenu.** Allocations (`node --expose-gc tools/alloc.mjs --scene disque
--chauffe 2000 --tics 3000`) : 0 ramassage, 56,7 octets par tic (53,3 à 642c15a). Désoptimisations
(`node tools/desopt.mjs --scene disque --tics 7000 --structures`) : 0 après le tic 1 000.

**Cas stables de J1-06b** (`node tools/convergence.mjs --tolerances 1e-3 --graines g --json`, graines 1 à 20
appariées, 642c15a contre d4d71da) : une seule veine 91 s et 91 s ; largeur à 60 s 5 et 5 ; livraison 2,1768 et
2,1768 S/s ; moitié perdue 163,75 et 163,75 s. Écart 0 % sur chaque grandeur et chaque graine : **tenu** (seuil 5 %).

### 13.11 Ce qui reste en échec

- **Essais** (`npm test`, 5 sur 513, les mêmes qu'à 642c15a) :
  - émergence : la coupe d'une vraie boucle est contournée, celle d'un pont ne l'est pas (graine 1, 510 s : + 0,006
    pour 0,252 coupé ; diagnostic au § 13.6) ;
  - émergence : l'exploration sans cible reste clairsemée (graine 2, 300 s : 57 cellules, prototype 76) ;
  - émergence : famine, graines 1 à 5 (graine 1 : lointain 0,402, proche 0,395) ;
  - émergence : famine, graines 1 à 20 (0,40 contre 0,40) ;
  - trésor : à deux nutriments (graine 1 : 5,25 et 276,75 contre 5,4 et 404,1).
- **Critères manqués** : aucun parmi ceux rejoués. J1-08 référence à coeurMorceau = 0 (graine 3 à 0,600, perdue au tic
  10 875) est publié pour information seulement. J1-28 et J1-13c ne sont pas rejoués.

## 14. Correction 4 (arbitrages du directeur sur la correction 3, 07/12, 16 h 10 ; cahier, fin du § 7.5)

Un commit par point, « v2 : correction 4 du lot A, … », sur bad09e5, dans l'ordre 1 à 6. Chaque chiffre vient d'une
commande lancée sous `nice -n 19`. Après le point 1, J1-01, 02, 03, 07, 08 (Éveil, référence, boîte, avec la taille
finale), 10, 25, 27 et `npm test` ont été rejoués ; J1-07 l'a été aussi après le point 4. Le point 6 n'a trouvé aucun
défaut de code (aucune règle touchée ensuite). État final (HEAD) : `npm test` 533 essais, 522 passent, 11 échecs
(§ 14.8) ; `npm run verifier` 95 fichiers, syntaxe correcte.

### 14.1 Point 1 : cœur en détresse (commit 9848f93)

- Règle (coeur.js, `COEUR_DETRESSE` = 15 ; transport.js ; modele.md, § 3.3 et § 3.9) : un cœur dont le corps compte moins
  de 15 cellules (étiquette `corps` de sa cellule au dernier calcul des corps, cellules vivantes comptées à chaque tic par
  le transport, depuis l'état déclaré : un instantané restauré la retrouve) n'est jamais repu (le plancher d'empreinte ne
  s'applique donc pas), son puits vers le trésor est coupé (hK = 0), et son trésor dégèle vers sa cellule au rythme du
  puits : q = min(trésor, hK·phiCoeur·dt) par tic, φ += q / C, matière exacte. Trésor vide et cellule morte : perdu.
- Variante essayée d'abord, le pas symétrique du puits hK·(phiCoeur − φ)⁺ : les boîtes 2 à 5 restaient en cours au tic
  12 000 avec 2, 1, 2 et 1 cellules (graine 2 : 6,4 S de trésor encore gelé). Rejetée.
- Essai vu en échec d'abord (tests/detresse.test.mjs, boîte de J1-08, graines 2 à 5, 12 000 tics) : à bad09e5, 8 échecs
  sur 8 (2 940, 2 971, 3 149, 2 988 tics de suite sous 15 cellules ; cœur repu sous 15 ; parties en cours à 1 ou 2
  cellules). Après : les quatre boîtes sont perdues (plusDeCellule aux tics 11 509, 11 433, 11 616 ; plusDeCoeur au tic
  11 610 ; la graine 1 au tic 11 812), jamais repu ni trésor qui monte sous 15 cellules, matière exacte (dérive < 1e-9) :
  4 essais passent.
- **Clause « jamais plus de 60 s sous 15 cellules sans repousser ni finir » : manquée**, 4 essais en échec, seuil
  inchangé : 1 876, 1 804, 1 489, 2 251 tics. Cause : un corps sans sol à portée met 150 à 225 s à mourir une fois le
  trésor rendu ; à 642c15a, sans trésor gelé, le même essai donne déjà 602 à 1 207 tics. Le pas symétrique donnait 3 210,
  1 667, 2 845, 2 661. Au directeur.
- Une exemption essayée (un corps « grand », qui a déjà compté 15 cellules, seul soumis à la règle) rendait les essais
  98, 105, 420 et 89 ci-dessous, mais laissait 3 boîtes sur 4 vivantes au tic 12 000 avec 4 cellules : retirée, la règle
  est appliquée telle qu'écrite.
- J1-08 publie la taille finale : `cellulesFinales` et `corpsFinal` (le corps de coeurs[0] au dernier tic ;
  tools/morceaux.mjs, partie08 ; essai dans tests/morceaux.test.mjs).
- Suites de la règle (la graine de 13 cellules de la scène de référence est en détresse des tics 11 à 80, sa trajectoire
  change) : recalcul indépendant des lignes (tests/lignes.test.mjs) étendu au cœur en détresse (cas « degel » couvert
  1 881 fois) ; `candidatsCoupe` (tests/mesures.mjs) écarte une coupe à 3 cellules ou moins de tout cœur, provisoire
  compris ; scène de la contre-épreuve du délié (tests/delie.test.mjs) recherchée à nouveau : coupe au tic 4 200 de
  (60, 76) à (60, 80), délié de 38 cellules sur le gisement 8, passé à 29, cœur au 180e tic ; essai `regler`
  (tests/commandes.test.mjs) : les annonces de migration du même tic écartées de la comparaison.
- Batterie après le point 1 :

| Critère | Résultat | Tenu |
|---|---|---|
| J1-01 victoire (tic), graines 1 à 10 | 1 450 1 530 1 380 1 660 1 690 1 590 1 450 1 400 1 530 1 480 | oui |
| J1-02 | 10 sur 10 (cellules en fin 30 20 16 21 35 39 9 15 15 12) | oui |
| J1-03 tA ; tE | 765 755 758 803 765 784 775 752 1 014 874 ; aucun | oui |
| J1-07 Éveil (10) et boîte (5) | tous vivants ; boîtes en cours au tic 11 999 avec 133, 250, 165, 204, 196 cellules | oui |
| J1-08 Éveil, graines 1 à 10 | 1 partout sauf 0,9625 (graine 5) ; sansGisement 0 | oui |
| J1-08 référence, graines 1 à 5 | 1 1 1 0,971 1 ; sansGisement 181 162 102 222 34 ; corpsFinal 79 87 161 84 145 ; cellulesFinales 124 139 238 146 179 | oui |
| J1-08 boîte, graines 1 à 5 | 1 partout ; sansGisement 472 452 442 460 466 ; toutes perdues (tics 11 812, 11 509, 11 433, 11 616, 11 610) ; corpsFinal 0 | oui |
| J1-10 premier tronc ; tenu | 341 à 441 ; 1 130 à 1 300 | oui |
| J1-25 | F1 269 349 319 349 289 ; F2 649 682 737 712 699 ; repu 418 523 508 531 470 ; victoire 1 580 1 650 1 720 1 970 1 780 ; 5 sur 5 | oui |
| J1-27 | 60 S et 15 S (tests/tresor.test.mjs) | oui |

- `npm test` après le point 1 : 521 essais, 510 passent ; 11 échecs : les 5 d'avant (§ 13.11), les 4 « 60 s », « une
  coupe de tronc est contournée » (graine 1, nouvelle trajectoire : livraison 1,000 / 1,000 / 0,930 / 0,837 pour 0,97 ;
  nouveau) et « structures : obstacle, graine 9 » (aucune boucle affichée par le nœud d'une charnière en 600 s : l'essai
  n'a plus son cas ; nouveau).

### 14.2 Point 2 : bornes du droit au cœur provisoire (commit 146f6f8)

Quatre essais (tests/delie.test.mjs, sceneDroit) : né à 29 cellules, aucun droit et aucun cœur jusqu'au tic 260 ; né à
30, droit et cœur au tic 189 ; né à 30 et réduit à 15, droit gardé, cœur au tic 189 ; réduit à 14, droit perdu ;
lecture à la naissance : un délié de 25 cellules sans droit, rejoint au tic 19 par des cellules nouvellement déliées
(un corps de 30 cellules ou plus dont une partie seulement est nouvelle), n'a pas le droit ; droit remis à 0 : un
morceau de 15 à 29 cellules coupé au tic 200 du corps d'un cœur provisoire naît sans droit, aucun nouveau cœur en 200
tics. Les quatre mutants de la contre-épreuve (garde à 16, naissance à 26 ou 29, « au moins une cellule nouvelle »,
droit non remis à 0) passaient l'ancienne suite (8 sur 8) ; chacun fait échouer un essai neuf. 12 essais sur 12.

### 14.3 Point 3 : règle du cœur repu pour tout cœur (commit 0cff8cb)

Essai direct (tests/coeur-repu.test.mjs) : un délié de 30 cellules reçoit un cœur provisoire au tic 189 ; sa réserve de
gisement est vidée (sinon mNourrie, 0,8, masque le plancher), son trésor (plafond provisoire 40) et son Lobe gras sont
remplis avant chaque tic. Repu 60 tics sur 60, cible de sa cellule tenue exactement à pEmpreinte (0,6) ; la marque
`monde.travail.coeurRepuIci` est lue après chaque tic : aucune cellule marquée, pendant le repu comme après. Mutants tués :
marquage limité au premier cœur (cible sous pEmpreinte 59 tics, min 0,0005) ; effacement de la marque retiré (marque
restée au tic 191).

### 14.4 Point 4 : J1-07, une partie perdue échoue (commit db6b0aa)

`partie07` (tools/morceaux.mjs) : passe = issue non « perdu » et aucune mort avec au moins 1 S de sol à portée. Essai vu
en échec d'abord (tests/morceaux.test.mjs) : référence, graine 1, scripté minimal, région du cœur tuée aux tics 300 à
339 : issue perdu (plusDeCoeur), l'organisme vit encore, et `partie07` rendait passe = vrai. Deux essais de plus : perdue
par plusDeCellule (échoue), en cours sur 600 tics (passe). J1-07 rejoué : Éveil 10 sur 10 (gagnées), boîtes 5 sur 5 en
cours au tic 11 999 (133, 250, 165, 204, 196 cellules) : **tenu**.

### 14.5 Point 5 : points mineurs (commit 6cb0382)

- `sansGisement` compte aussi une seconde sans cible (tests/delie.test.mjs : gisement épuisé, { 0, 0 }, compteur à 1 ; 0
  quand le corps de coeurs[0] tient un gisement). Le mutant « relies === 0 && cibles > 0 » échoue.
- `sectionSegment` (structures/extraction.js, exportée pour ses essais) : essais unitaires sur un segment construit à la
  main (tests/section-segment.test.mjs) : segment vide (section et débit moyens des nœuds, largeur 1, volume 0 ; un seul
  nœud à section ; aucun : Tlo), segment sans cellule à section (conductance repliée sur les nœuds). Mutants « largeur
  d'un segment vide à 2 » et « Tlo à la place des nœuds » : 2 et 3 essais sur 3 en échec.
- Commentaire de transport.js sur l'absorption du délié : la règle du droit (né à 30 cellules au moins, encore 15 au
  moins) au lieu de « 30 cellules ou plus ».

### 14.6 Point 6 : les cinq essais en échec (commit df63ecb)

Bissection dans des copies jetables (`git worktree add --detach`, retirées à la fin), avec des sondes qui rejouent chaque
essai sur l'arbre d'un commit (mêmes scènes, mêmes durées, mêmes seuils).

| Essai | Dernier commit où il passe | Premier en échec | Valeurs | Ce qui a été fait |
|---|---|---|---|---|
| Coupe d'une vraie boucle | bad09e5 pour la graine 2 (540 s, (62, 15)-(63, 16), contournée) ; la graine 1 passe de nouveau | 9848f93 (point 1) pour la graine 2 | voir ci-dessous | critère écrit : la plus épaisse ; graines 1, 3, 4, 5 passent ; graine 2 en échec |
| Exploration sans cible | a7ef05d (graine 2 : 77/212 cellules à 300/600 s) | 05807ab (57/13) | HEAD 72/18 54/16 57/17 52/16 54/20 | aucune option déclarée ne la rend : en échec |
| Famine 1 à 5 | a7ef05d (lointain sous le proche partout ; 0,367/0,430) | 05807ab (graine 1 0,397/0,395) | HEAD graines 1 et 4 au-dessus ; 0,373/0,400 | idem |
| Famine 1 à 20 | (même mesure) | 05807ab | HEAD moyennes 0,374/0,392 | idem |
| Trésor à deux nutriments | a7ef05d (5,44/404,10 ; 44,08/185,71 ; 4,33/277,10) | 05807ab (10,41/346,74 ; 1,16/86,64 ; 2,95/201,47) | HEAD 5,25/276,75 ; 79,50/74,46 ; 62,68/105,21 | idem |

- Commits essayés après 05807ab, tous en échec pour les quatre derniers : d0171ce, dca19e5, e263b8b, 642c15a, bad09e5,
  6cb0382. 05807ab est le lot 0a, tâche 2 (coeurs[], battement par cœur, migration de faim, corps délié, cœur provisoire,
  fonte, cœur tué) : des règles voulues du J1, pas un défaut de code.
- Options déclarées essayées (scène, sans toucher seuils ni graines) : `coeurMorceau` 0 : exploration et trésor
  inchangés, famine graine 1 0,389/0,360 ; `faimCoeur` −1 (migration de faim éteinte, comme la scène du cordon) :
  exploration inchangée, trésor 4,78/192,48, famine graines 1 et 5 au-dessus ; les deux : chaque graine de la famine passe,
  écart moyen 0,375/0,405, soit 0,030 au lieu de 0,03 au moins, à l'arrondi près : échoue. Aucune ne fait passer un essai :
  aucune n'est posée.
- Règles sans option, essayées par mutation dans une copie jetable (pour nommer la cause, rien n'est gardé) : sans les
  pointes gelées du délié, exploration 57/22 61/23 62/22 51/24 56/23 ; sans l'absorption coupée du délié, inchangée ; sans
  les deux, 600 s rendu (157, 48, 27, 119, 124) mais 300 s encore à 61 pour 76 sur la graine 2 : la partie sans joueur se
  défait en déliés ; ni la famine ni le trésor ne passent avec ces mutations.
- Coupe d'une vraie boucle : `boucleEtPont` prend un choix « epaisseur » (la vraie boucle dont la veine coupée a le plus
  grand D, parmi toutes celles de l'instantané ; veines à plus de 3 cases de tout cœur, provisoires compris) ; l'essai juge
  les 5 graines avant de rendre ses échecs. Graine 1 : 510 s, (30, 68)-(31, 68), D 269, contournée ; graine 3 : 420 s,
  (99, 47)-(99, 48), contournée ; graine 4 : 540 s, (79, 27)-(79, 28), D 231, contournée ; graine 5 : 540 s,
  (34, 32)-(35, 32), D 183, contournée. **Graine 2 en échec** : à 480 s, les deux seules vraies boucles,
  (62, 12)-(62, 13) D 41,6 et (62, 11)-(62, 12) D 33,0, délient les gisements 3 et 6 à 10 s (reliés à 0,1 s et à 30 s) ;
  aucun choix de boucle ne passe à cet instant ; `coeurMorceau` 0 et `pEmpreinte` 0 n'y changent rien. Cause : la
  trajectoire de la graine 2 change avec le cœur en détresse (à bad09e5, rien avant 540 s, puis (62, 15)-(63, 16)
  contournée).

### 14.7 Mesures finales

- **Coût du tic (J1-13a), entrelacé contre bad09e5** (copie `git worktree add --detach`, retirée ensuite ;
  `node tools/perf.mjs --j1 --cellules 2000 --K 1 --tics 3000 --executions 3`, ordre base, corrigée, corrigée, base,
  base, corrigée, base, corrigée ; mesures `valide: false` sur une machine partagée, égales pour les deux versions) :
  bad09e5 1,225 ; 1,171 ; 1,251 ; 1,217 ms (médiane 1,221) ; corrigée 1,208 ; 1,154 ; 1,175 ; 1,236 ms (médiane 1,191) ;
  p99 / moyenne 1,74 à 1,79 (corrigée) et 1,76 à 2,21 (base) ; pire 3,03 à 4,75 ms (corrigée), 2,82 à 5,32 (base) ;
  cellules en fin 1 187 des deux côtés. **J1-13a tenu.** Allocations (`node --expose-gc tools/alloc.mjs --scene disque
  --chauffe 2000 --tics 3000`) : 0 ramassage, 56,7 octets par tic (inchangé). Désoptimisations
  (`node tools/desopt.mjs --scene disque --tics 7000 --structures`) : 0 après le tic 1 000.
- **Cas stables de J1-06b** (`node tools/convergence.mjs --tolerances 1e-3 --graines g --json`, graines 1 à 20 appariées,
  bad09e5 contre HEAD) : moyennes, une seule veine 91 et 91 s ; largeur à 60 s 5 et 5 ; livraison 2,1768 et 2,2021 S/s
  (+1,2 %) ; moitié perdue 163,75 et 164,00 s (+0,15 %). **Tenu** (5 %). Graine par graine, la livraison et la moitié
  bougent (au plus +19,5 % et +9,2 %, graine 1 : 2,79 contre 3,34 S/s) : la graine de la scène de référence passe par la
  détresse (§ 14.1).

### 14.8 Ce qui reste en échec

- **Essais** (`npm test`, 11 sur 533) :
  - émergence : une coupe de tronc est contournée s'il existe une boucle (graine 1 : 0,930 / 0,837 pour 0,97 ; depuis le
    point 1) ;
  - émergence : la coupe d'une vraie boucle est contournée (graine 2, § 14.6 ; depuis le point 1) ;
  - cœur en détresse, graines 2 à 5 : jamais plus de 60 s sous 15 cellules (1 876, 1 804, 1 489, 2 251 tics ; § 14.1) ;
  - émergence : l'exploration sans cible reste clairsemée (graine 2 : 54 cellules à 300 s, prototype 76) ;
  - émergence : famine, graines 1 à 5 (graine 1 : 0,418/0,357) ;
  - émergence : famine, graines 1 à 20 (moyennes 0,374/0,392) ;
  - structures : obstacle, graine 9 (l'essai n'a plus son cas ; depuis le point 1) ;
  - trésor : à deux nutriments (graine 1 : 5,25 et 276,75 contre 5,4 et 404,1).
- **Critères manqués** : la clause « 60 s » du cœur en détresse (arbitrage 1). Les critères rejoués (J1-01, 02, 03, 07,
  08, 10, 25, 27, 13a, cas stables de J1-06b) sont tenus. J1-28 et J1-13c ne sont pas rejoués.

## 15. Correction 5 (arbitrages du directeur sur la correction 4, 07/12, 17 h 35 ; cahier, fin du § 7.5)

Un commit par point, « v2 : correction 5 du lot A, … », sur 4ef07ff, dans l'ordre 1 à 5. Chaque chiffre vient d'une
commande lancée sous `nice -n 19`. Après le point 1 et après le changement de règle du point 2, J1-01, 02, 03, 07, 08
(Éveil, référence, boîte, avec la taille finale), 10, 25, 27 et `npm test` ont été rejoués ; le point 4 n'a touché
aucune règle. Bissections dans des copies jetables (`git worktree add --detach`, retirées à la fin). État final (HEAD) :
`npm test` 540 essais, 531 passent, 9 échecs (§ 15.7) ; `npm run verifier` 95 fichiers, syntaxe correcte.

### 15.1 Point 1 : le chantier « qui plafonne sous le prix » (commit 93c5e10)

- Cause nommée : aucun plafond ni arrondi. La contre-épreuve lisait le chantier après le tic entier ; le transport porte
  le chantier d'une pointe au prix (comp·mNeuve = 1,5 × 0,5 = 0,75), et l'étape « croissance » du même tic le dépense
  aussitôt (la cellule neuve reçoit le prix, la mère le reste). Un chantier vu ≥ 0,75 en fin de tic est donc rare par
  construction ; 0,7495 est la dernière valeur avant une naissance. Boîte de J1-08, graine 5, tics 9 361 à 9 961 :
  2 naissances (tics 9 520 et 9 737 ; la pointe 5100 a 0,7495 au tic 9 519 et naît au tic 9 520), 14 morts. La
  contre-épreuve comptait un événement « naissance » que le monde ne publie pas (les naissances se relèvent par les
  cellules nouvelles).
- Ce qui empêche la boîte de repousser : seule l'exploratrice élue de son bloc remplit un chantier, à
  gExploratrice·(φ − phiExploratrice) ≈ 0,3 × 0,15 S/s, et les cellules sans flux se résorbent vers une cible nulle
  (tissu.js) et meurent de maigreur plus vite.
- Essai demandé (tests/croissance-seule.test.mjs) : une cellule seule (m 1, φ 1, réserve pleine, cœur), nourrie, avec du
  sol voisin, fait naître une voisine (gisement sous elle : tic 74 ; gisement seulement à côté : tic 100 ; la naissance
  est la voisine, ne = tic − 1, m = mNeuve, chantier avant la naissance sous le prix). Il passe à 4ef07ff et à bad09e5 :
  il n'y a pas de défaut à corriger, donc pas d'échec d'abord. Il mord : le mutant « < » → « <= » au test de maturité du
  chantier (croissance.js) le fait échouer (2 sur 2). Aucune règle touchée ; batterie identique à 4ef07ff (§ 14.1).

### 15.2 Point 2 : cœur en détresse révisé (commit 16961ac)

- Variante sans détresse mesurée d'abord (bad09e5 + point 1, boîte de J1-08, graines 2 à 5) : boîtes en cours au tic
  12 000 avec 1, 2, 1, 1 cellules ; séries sous 15 cellules de 2 940, 2 971, 3 149, 2 988 tics (sans naissance : 696,
  484, 599, 824). La clause n'est pas tenue : la détresse reste.
- Règle révisée (transport.js ; coeur.js, `COEUR_DETRESSE` = 15, `COEUR_SORTIE` = 20 ; corps.js, champs déclarés
  `detresse` et `arme` du cœur, écrits dans l'instantané) : plus de dégel (le trésor d'un cœur en détresse reste gelé) ;
  jamais repu et puits coupé (hK = 0) gardés ; hystérésis : entrée sous 15 cellules, sortie à 20 ; la détresse ne s'arme
  qu'après un corps compté une fois à 20 cellules ou plus (la graine de 13 cellules d'une référence n'est donc pas en
  détresse au départ). modele.md, § 3.3 et § 3.9.
- Essais (tests/detresse.test.mjs) vus en échec d'abord sur 4ef07ff (copie jetable avec la seule constante
  `COEUR_SORTIE` ajoutée) : seuils et hystérésis sur un corps armé de 24 cellules (15 non, 14 oui, 19 oui, 20 sortie,
  15 non, 14 oui) ; armement (13 → 8 → 19 non armé, 20 armé, 14 en détresse) ; référence graine 1 avec joueur et graine
  2 sans : aucun tic en détresse sur 600 (4ef07ff : détresse dès le tic 10, 20 et 90 tics) ; boîte graines 2 à 5 : en
  détresse jamais repu, trésor ni monté (puits coupé) ni baissé (pas de dégel : 4ef07ff échoue, « le trésor baisse
  29 tics en détresse », graine 2), perdue ou corps ≥ 15 au tic 12 000, matière exacte : 4 sur 4.
- **Clause « jamais plus de 60 s sous 15 cellules sans naissance ni fin » : manquée**, seuil inchangé : 781, 1 243,
  644, 629 tics (4ef07ff : 1 876, 1 804, 1 489, 2 251) ; une série remise à zéro par une naissance donnerait 781, 1 160,
  266, 629. Au directeur.
- Suites : recalcul indépendant des lignes (tests/lignes.test.mjs) avec l'hystérésis (cas `detresse` couvert 1 018 fois,
  plus de cas « dégel ») ; scène de la contre-épreuve du délié (tests/delie.test.mjs) et essai `regler`
  (tests/commandes.test.mjs) revenus à leur version de bad09e5 (la trajectoire de la référence est de nouveau celle de
  bad09e5) ; journal de J1-01 graine 1 réenregistré (`node tools/arene.mjs --critere 1 --graines 1-1 --enregistrer
  tests/donnees/j1-01-g1.json` : nouveaux champs dans l'empreinte ; journal et issue identiques, victoire au tic 1 450).
- Batterie après le point 2 :

| Critère | Résultat | Tenu |
|---|---|---|
| J1-01 victoire (tic), graines 1 à 10 | 1 450 1 530 1 380 1 660 1 690 1 590 1 450 1 400 1 530 1 480 | oui |
| J1-02 | 10 sur 10 (cellules en fin 30 4 3 13 35 39 1 8 6 5) | oui |
| J1-03 tA ; tE | 765 755 758 803 765 784 775 752 1 014 874 ; aucun | oui |
| J1-07 Éveil (10) et boîte (5) | Éveil gagné 10 sur 10 ; boîtes en cours au tic 11 999 avec 148, 286, 139, 225, 219 cellules | oui |
| J1-08 Éveil, graines 1 à 10 | 1 partout sauf 0,9625 (graine 5) ; sansGisement 0 ; corpsFinal 334 245 381 249 108 357 382 250 355 387 | oui |
| J1-08 référence, graines 1 à 5 | 1 partout ; sansGisement 176 141 162 138 137 ; corpsFinal 90 156 88 97 93 ; cellulesFinales 151 186 146 187 179 | oui |
| J1-08 boîte, graines 1 à 5 | 1 partout ; sansGisement 29 278 317 246 258 ; graine 1 en cours (corpsFinal 249), graines 2 à 5 perdues (tics 9 841 plusDeCoeur, 10 272 et 9 495 plusDeCellule, 9 641 plusDeCoeur) | oui |
| J1-10 premier tronc ; tenu | 341 à 441 ; 1 130 à 1 300 | oui |
| J1-25 | F1 269 349 319 349 289 ; F2 649 682 737 712 699 ; repu 418 523 508 531 470 ; victoire 1 580 1 650 1 720 1 970 1 780 ; 5 sur 5 | oui |
| J1-27 | 60 S et 15 S (tests/tresor.test.mjs ; repu aux tics 423 à 466 et 179 à 180) | oui |

### 15.3 Point 3 : essais revenus (commit 99d215e)

- La référence avec le joueur scripté redevient celle de bad09e5 (graines 1 à 5 : masse identique à chaque minute
  jusqu'au tic 5 100, aucun tic en détresse). **Coupe de tronc (graine 1)** et **structures obstacle (graine 9)**
  passent de nouveau.
- **Coupe d'une vraie boucle** : graines 2 à 5 contournées (graine 2 de nouveau) ; graine 1 en échec, comme à bad09e5,
  pour la cause de la correction 3 (§ 13.6 ; règle 5873746, un corps sans cœur n'absorbe pas : la partie diverge entre
  250 et 300 s ; à 510 s la boucle retenue (85, 66)-(86, 67) a une route qui porte déjà 0,30 et 0,33 dans le témoin,
  + 0,006 pour 0,252 coupé, seuil 0,025 ; livraison 1,000 du témoin). Elle ne passait à 4ef07ff que par la divergence
  de l'ancienne détresse. Aucun contournement, seuil inchangé : au directeur.

### 15.4 Point 4 : bissection des quatre essais d'émergence à l'intérieur de 05807ab (commit 53de730)

Une copie de 05807ab par sous-règle neutralisée, essais de 05807ab rejoués tels quels (a7ef05d : les essais passent).

| Copie | Exploration | Famine 1-5 | Famine 1-20 | Trésor, graine 1 |
|---|---|---|---|---|
| 05807ab | échoue (57 cellules à 300 s, graine 2) | échoue (0,397/0,395) | échoue | 10,41/346,74 |
| sans délié (tDelie toujours −1) | **passe** (77 ; 229, 206, 16, 115, 90 à 600 s) | échoue (écart 0,026) | échoue (graine 6 0,41/0,34) | 10,41/345,81 |
| sans cœur provisoire | échoue | échoue | échoue | 10,41/346,74 |
| sans migration de faim | échoue | échoue | échoue | 6,89/257,30 |
| cœur tué replacé (plus grosses veines) | échoue | **passe** | échoue (graine 6 0,40/0,34) | 10,41/346,74 |
| onde globale (phase du tic) | échoue | échoue | échoue | 10,41/346,74 |
| délié et cœur tué ensemble | passe | échoue (0,374/0,400) | échoue (graine 6) | 10,41/345,81 |

- Causes : exploration, le corps délié (pointes gelées) ; famine 1 à 5, le cœur tué jamais replacé ; famine 1 à 20,
  aucune sous-règle seule ; trésor, le chemin du cœur sous la migration de faim (52 déplacements contre 34 à a7ef05d,
  détour par (30, 26) vers 210 s, corps de 417 cellules contre 447 à 600 s, second nutriment pris plus tard : 8,65
  contre 21,38 à 360 s ; le premier monte plus haut, 10,41 contre 5,44), que le retrait de la migration ne rend pas.
- Aucune sous-règle n'explique les quatre essais : **pas d'option moteur**, les quatre restent en échec avec leur cause
  écrite dans l'essai, au directeur. Mesures à HEAD : exploration graine 2, 57 cellules à 300 s (prototype 76) ;
  famine graine 1, 0,402/0,395 ; trésor graine 1, 5,25/276,75 (avant 5,4/404,1).

### 15.5 Point 5 : trous des essais (commit 166385e)

- Plancher d'un cœur repu d'un autre nutriment que le premier (tests/coeur-repu.test.mjs) : scène dessinée à deux
  nutriments, acte 2, corps de 40 cellules, trésor de sucre tenu vide et prélèvement du sucre nul, trésor du second tenu
  au plafond avec un Lobe gras plein : repu du second seulement, jamais en détresse, cible de la cellule du cœur jamais
  sous pEmpreinte. Le mutant M3 (tissu.js ne lit que repu[0]) le fait échouer : 162 tics sous pEmpreinte, min 0,369.
- Seuils 15 et 20 jugés par leurs propres essais (seuils et armement, tests/detresse.test.mjs) : mutants de
  transport.js tués, entrée à 14 (2 essais sur 2 en échec), à 16 (1 sur 2), sortie et armement à 19 (2 sur 2), à 21
  (2 sur 2).

### 15.6 Mesures finales

- **Coût du tic (J1-13a), entrelacé contre 4ef07ff** (copie jetable ; `node tools/perf.mjs --j1 --cellules 2000 --K 1
  --tics 3000 --executions 3`, ordre base, corrigée, corrigée, base, base, corrigée, base, corrigée) : 4ef07ff 1,212 ;
  1,154 ; 1,231 ; 1,255 ms (médiane 1,222) ; corrigée 1,234 ; 1,218 ; 1,162 ; 1,173 ms (médiane 1,196) ; p99 2,01 à
  2,25 (base) et 2,05 à 2,21 ms (corrigée) ; pire 3,15 à 4,09 et 3,90 à 6,27 ms ; cellules en fin 1 187 des deux côtés.
  **J1-13a tenu.** Allocations (`node --expose-gc tools/alloc.mjs --scene disque --chauffe 2000 --tics 3000`) :
  0 ramassage, 56,7 octets par tic (inchangé). Désoptimisations (`node tools/desopt.mjs --scene disque --tics 7000
  --structures`) : 0 après le tic 1 000.
- **Cas stables de J1-06b** (`node tools/convergence.mjs --tolerances 1e-3 --graines g --json`, graines 1 à 20
  appariées, 4ef07ff contre HEAD) : une seule veine 91 et 91 s ; largeur à 60 s 5 et 5 ; livraison 2,2021 et 2,1768 S/s
  (−1,15 %) ; moitié perdue 164,00 et 163,75 s (−0,15 %). **Tenu** (5 %). Ce sont les valeurs de bad09e5 : la graine 1
  ne passe plus par la détresse (livraison 3,34 → 2,79 S/s, comme à bad09e5).

### 15.7 Ce qui reste en échec

- **Essais** (`npm test`, 9 sur 540) :
  - émergence : la coupe d'une vraie boucle est contournée (graine 1, § 15.3) ;
  - cœur en détresse, graines 2 à 5 : jamais plus de 60 s sous 15 cellules (781, 1 243, 644, 629 tics ; § 15.2) ;
  - émergence : l'exploration sans cible reste clairsemée (graine 2 : 57 cellules à 300 s, prototype 76 ; § 15.4) ;
  - émergence : famine, graines 1 à 5 (graine 1 : 0,402/0,395) et graines 1 à 20 (§ 15.4) ;
  - trésor : à deux nutriments (graine 1 : 5,25 et 276,75 contre 5,4 et 404,1 ; § 15.4).
- **Critères manqués** : la clause « 60 s » du cœur en détresse. Les critères rejoués (J1-01, 02, 03, 07, 08, 10, 25,
  27, 13a, cas stables de J1-06b) sont tenus. J1-28 et J1-13c ne sont pas rejoués.

## 16. Correction 6 (arbitrage du directeur du 07/12, 18 h 45 ; cahier, fin du § 7.5)

Un commit par point, « v2 : correction 6 du lot A, … », sur 460e643, dans l'ordre 1, 6, 2, 3, 4, 5. Chaque chiffre vient
d'une commande lancée sous `nice -n 19`. Après le point 1 et après le changement de règle du point 2, J1-01, 02, 03, 07,
08 (Éveil, référence, boîte, avec la taille finale), 10, 25, 27 et `npm test` ont été rejoués ; les points 3 à 6 n'ont
touché aucune règle. Bissections dans des copies jetables (`git worktree add --detach`, retirées à la fin). État final
(HEAD) : `npm test` 542 essais, 538 passent, 4 échecs (§ 16.8) ; `npm run verifier` 95 fichiers, syntaxe correcte.

### 16.1 Point 1 : clause « 60 s » retirée (commit bca3849)

- Les quatre essais de la clause (tests/detresse.test.mjs, boîte de J1-08, graines 2 à 5) sont réécrits sur son
  intention : aucune partie sans fin, la boîte finit perdue ou garde un corps du cœur d'au moins 15 cellules au tic
  12 000. Les séries sous 15 cellules (pire, et pire sans naissance) restent publiées dans le message, sans seuil.
  4 sur 4 ; aucune règle touchée.
- Batterie après le point 1 : les 80 sorties sont identiques champ à champ à celles de 460e643 (empreintes comprises).

| Critère | Résultat | Tenu |
|---|---|---|
| J1-01 victoire (tic), graines 1 à 10 | 1 450 1 530 1 380 1 660 1 690 1 590 1 450 1 400 1 530 1 480 | oui |
| J1-02 | 10 sur 10 (cellules en fin 30 4 3 13 35 39 1 8 6 5) | oui |
| J1-03 tA ; tE | 765 755 758 803 765 784 775 752 1 014 874 ; aucun | oui |
| J1-07 Éveil (10) et boîte (5) | Éveil gagné 10 sur 10 ; boîtes en cours au tic 11 999 avec 148, 286, 139, 225, 219 cellules | oui |
| J1-08 Éveil, graines 1 à 10 | 1 partout sauf 0,9625 (graine 5) ; corpsFinal 334 245 381 249 108 357 382 250 355 387 | oui |
| J1-08 référence, graines 1 à 5 | 1 partout ; sansGisement 176 141 162 138 137 ; corpsFinal 90 156 88 97 93 ; cellulesFinales 151 186 146 187 179 | oui |
| J1-08 boîte, graines 1 à 5 | 1 partout ; graine 1 en cours (corpsFinal 249), graines 2 à 5 perdues (tics 9 841 plusDeCoeur, 10 272 et 9 495 plusDeCellule, 9 641 plusDeCoeur) | oui |
| J1-10 premier tronc ; tenu | 341 à 441 ; 1 130 à 1 300 | oui |
| J1-25 | F1 269 349 319 349 289 ; F2 649 682 737 712 699 ; repu 418 523 508 531 470 ; victoire 1 580 1 650 1 720 1 970 1 780 ; 5 sur 5 | oui |
| J1-27 | 6 sur 6 (tests/tresor.test.mjs) | oui |

`npm test` après le point 1 : 540 essais, 535 passent, 5 échecs (vraie boucle, exploration, famine 1-5, famine 1-20,
trésor).

### 16.2 Point 6 : essai de la règle « corps 0 = état gardé » (commit cafb641)

- tests/detresse.test.mjs, scène des seuils : juste après un calcul des corps (tic multiple de 10), des cellules naissent
  et le cœur est posé sur l'une d'elles (`placerCoeur`) ; les 10 transports qui lisent encore l'ancien calcul voient le
  corps 0. Deux essais : armé à 24 cellules avec une cellule neuve, jamais en détresse sous le corps 0, 25 cellules au
  calcul suivant ; en détresse à 14 cellules avec 20 cellules neuves, reste en détresse sous le corps 0 (10 tics), en
  sort au calcul suivant (34 cellules).
- Ils mordent : le mutant D7 (transport.js, `connu = labH[h] >= 0`) les fait échouer tous les deux (copie jetable :
  détresse au tic 20, 1 cellule comptée sous l'étiquette 0 ; sortie au tic 30, 20 cellules). Aucune règle touchée.

### 16.3 Point 2 : exploration sans cible et famine 1 à 5 (commit 21b38b7)

- **Exploration** : option déclarée `delieGele` (parametres.js, entier, 1 par défaut, la règle du jeu : pointes d'un
  délié gelées ; 0 : elles poussent ; transport.js ; modele.md § 3.3 et § 3.9, tableau des paramètres), posée à 0 dans
  la seule scène de l'essai (tests/emergence.test.mjs), seuils et graines inchangés. Vu en échec d'abord : option
  inconnue (RangeError), puis déclarée sans effet (graine 2 : 57 cellules à 300 s, prototype 76). Avec l'option, l'essai
  passe : cellules à 300 et 600 s, 66/15, 74/22, 51/19, 64/20, 51/17. Mesure publiée avec les règles du jeu, sans
  seuil : 70/16, 57/9, 45/14, 63/16, 49/16. (Délié entièrement retiré, copie jetable : 68/264, 76/155, 51/19, 64/164,
  51/89.)
- **Famine 1 à 5** : la règle nommée (cœur tué non replacé) ne joue plus dans la scène à HEAD. Depuis le refuge
  (59bc60c), aucun cœur n'est tué avant +180 s sur les graines 1 à 5 ; les refuges viennent dès + 135,4 s en graine 4
  (et dès + 87,7 s en graine 16). Mesure à HEAD, lointain/proche : 0,4019/0,3952 ; 0,4245/0,3907 ; 0,3268/0,3750 ; 0,3786/0,3563 ;
  0,4390/0,3527 (moyennes 0,3942/0,3740). Neutralisations essayées en copies jetables, aucune ne fait passer l'essai :

| Variante | Moyennes lointain/proche |
|---|---|
| cœur tué replacé aux plus grosses veines | identique au bit près |
| sans refuge, cœur replacé | identique au bit près |
| faimCoeur −1 | 0,3842/0,3750 |
| coeurMorceau 0 | 0,3980/0,3735 |
| faimCoeur −1 et coeurMorceau 0 | 0,3886/0,3687 |
| delieGele 0 | 0,3804/0,3782 |
| délié retiré (seul ou combiné) | NaN en graine 3 |
| absorption rendue au délié | 0,3865/0,3724 |
| retenueLobe 0 | identique |
| détresse éteinte (COEUR_DETRESSE 0) | identique |

  Pas d'option sans effet : l'essai reste rouge sur les règles du jeu, avec sa mesure publiée et la raison écrite.
- Journal de J1-01 graine 1 réenregistré (tests/donnees/j1-01-g1.json) : le paramètre neuf entre dans l'empreinte de
  l'état ; journal et issue identiques (victoire au tic 1 450) ; l'empreinte finale sans le champ `delieGele` est celle
  de 460e643 (658 985 983).
- Batterie après le point 2 : tous les chiffres du tableau du § 16.1 identiques, seules les empreintes changent (champ
  neuf). `npm test` : 542 essais, 538 passent (l'exploration passe ; le journal passe après réenregistrement).

### 16.4 Point 3 : famine 1 à 20, ce que mesure l'essai (commit 8a035f3)

- Vérifié : la distance n'est pas prise depuis le départ. « Lointain » et « proche » sont les tiers de la distance
  géodésique dans le corps (tests/mesures.mjs, `geodesique`) aux cellules des cœurs tels qu'ils sont au début de la
  famine (`org.etat.coeurs` relu à 420 s, après la migration d'avant la famine), comme le cahier le fait pour J1-06.
- Rien à changer : seuil et graines inchangés. Mesure à HEAD écrite dans l'essai : moyennes 0,392/0,379 à +180 s ;
  lointain au-dessus du proche dans 11 graines sur 20 (1, 2, 4, 5, 8, 9, 13, 14, 16, 19, 20). Déjà manqué à la base
  ac0e1e2 (graines 7, 8, 9, 13, 17, 19). Rouge ; aucune règle touchée.

### 16.5 Point 4 : trésor à deux nutriments (commit 10b35aa)

- La propriété « le cœur prélève chacun pour lui-même » reste jugée telle quelle (chaque nutriment prélevé, trésor > 0).
  Le plancher « valeurs d'avant 7b0a447 » est remplacé par une base de non-régression prise à 05807ab dans les mêmes
  scènes (mesurée en copie jetable : 10,41/346,74 ; 1,16/86,64 ; 2,95/201,47 ; tolérance 0,05 inchangée).
- HEAD est sous la base : 5,25/276,75 ; 79,50/74,46 ; 62,68/105,21. Cause cherchée sur les 80 commits de premier parent
  de 05807ab à HEAD (chaque commit joué avec ses propres scènes) : les trésors ne changent qu'à dca19e5 (lot 0b,
  tâche 6 : ordre du tic, pointes servies par tic de naissance, croissance et morts en deux phases ; 0,50/236,74 ;
  0,73/53,78 ; 62,68/105,21) et à 59bc60c (correction du corps, refuge du cœur ; valeurs de HEAD). Aucun commit du
  lot A ne les change au bit près.
- À l'intérieur de dca19e5, aucune sous-règle rétablie ne rend la base : pointes servies par position dans la liste
  7,16/216,98 ; 0,91/70,98 ; 2,57/165,22 ; morts sans phase « mourante » : seule la graine 2 bouge (0,40/58,27) ;
  égalité des notes : sans effet ; première demande servie : 5,99/356,62 ; 0,00/0,96 ; 0,00/79,56 ; pointes et morts
  ensemble : comme les pointes seules ; les trois ensemble : 2,15/380,49 ; 0,91/70,98 ; 2,57/165,22.
- Pas de régression du lot A ; l'essai reste rouge (graine 1 : 5,25 et 276,75 contre 10,41 et 346,74), au bilan du J1.
  Aucune règle touchée.

### 16.6 Point 5 : coupe d'une vraie boucle, graine 1 (commit 653e664)

- Même méthode : l'essai reste sur ses 5 graines et son seuil. Cause vérifiée une quatrième fois à HEAD (copie
  jetable) : la seule règle 5873746 retirée (un délié absorbe de nouveau, transport.js), l'essai passe sur ses 5
  graines. Avec les règles du jeu : graine 1, 510 s, boucle (85, 66)-(86, 67), + 0,006 pour 0,252 coupé (seuil 0,025) ;
  graines 2 à 5 contournées. Note de l'essai mise à jour (tests/coupe.test.mjs). Rouge, au bilan du J1.

### 16.7 Mesures finales

- **Coût du tic (J1-13a), entrelacé contre 460e643** (copies jetables ; `node tools/perf.mjs --j1 --cellules 2000 --K 1
  --tics 3000 --executions 3`, ordre base, corrigée, corrigée, base, base, corrigée, base, corrigée) : 460e643 1,290 ;
  1,217 ; 1,297 ; 1,346 ms (médiane 1,293) ; corrigée 1,246 ; 1,227 ; 1,179 ; 1,303 ms (médiane 1,236) ; p99 2,14 à 2,61
  (base) et 2,09 à 2,46 ms (corrigée) ; pire 3,26 à 6,44 (base ; la première mesure avec un processus extérieur à 60 %
  d'un cœur) et 3,07 à 3,85 ms (corrigée) ; cellules en fin 1 187 des deux côtés ; charge 0,97 à 1,34. **J1-13a tenu.**
  Allocations (`node --expose-gc tools/alloc.mjs --scene disque --chauffe 2000 --tics 3000`) : 0 ramassage, 56,7 octets
  par tic (inchangé). Désoptimisations (`node tools/desopt.mjs --scene disque --tics 7000 --structures`) : 0 après le tic
  1 000.
- **Cas stables de J1-06b** (`node tools/convergence.mjs --tolerances 1e-3 --graines g --json`, graines 1 à 20
  appariées, 460e643 contre HEAD) : une seule veine 91 et 91 s ; largeur à 60 s 5 et 5 ; livraison 2,1768 et 2,1768 S/s ;
  moitié perdue 163,75 et 163,75 s. Identiques graine par graine (0 %). **Tenu** (5 %).

### 16.8 Ce qui reste en échec

- **Essais** (`npm test`, 4 sur 542) :
  - émergence : la coupe d'une vraie boucle est contournée (graine 1, § 16.6) ;
  - émergence : famine, graines 1 à 5 (moyennes 0,3942/0,3740 ; § 16.3) ;
  - émergence : famine, graines 1 à 20 (§ 16.4) ;
  - trésor : à deux nutriments, base de 05807ab (graine 1 : 5,25 et 276,75 contre 10,41 et 346,74 ; § 16.5).
- **Critères manqués** : aucun parmi les critères rejoués (J1-01, 02, 03, 07, 08, 10, 25, 27, 13a, cas stables de
  J1-06b) ; la clause « 60 s » est retirée par l'arbitrage. J1-28 et J1-13c ne sont pas rejoués.
