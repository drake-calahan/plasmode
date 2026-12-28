# Lot C4 du jalon 3 : le Worker de la logique

Partie 1 du cahier, § 5.5 ; critères J3-13, J3-14, J3-15 (nouvelle mesure), J3-19 point 3 ; décisions ouvertes 4 et 12
(adoptées au § 0.8). Tâche C4-1, agent du lot C4. Branche j3, de f714362 à la tête de ce rapport. Toute mesure de temps
est prise au conteneur (4 cœurs partagés), sous `nice -n 19`, « sous charge » : aucune n'a valeur de coût. Les mesures
qui demandent une vraie carte graphique ou un téléphone vont au directeur (§ 5).

## 1. Fait

| Point | Essai d'abord (vu échouer) | Code | État |
|---|---|---|---|
| Scène grandCorps (100 × 100, `cellules` cases nourries en S et en P autour du centre, K = 1 à 3, acte 2 à K ≥ 2) et source `{ scene: 'grandCorps', cellules, K }` de partie.js | 61ca5a2 (« does not provide an export named 'sceneGrandCorps' ») | 92ddf92 (scenes.js `sceneGrandCorps`, `GRAND_CORPS`) | fait : 4 essais (tests/grand-corps.test.mjs), ≥ 4 900 cellules des tics 600 à 1 200 (5 000 vues) |
| § 5.5 : le fil de la logique (`src/jeu/fil-logique.js`), le portail (`src/jeu/portail.js`, l'API de partie.js en asynchrone), le fil sous Node (`tools/fil-node.mjs`) ; transferts seuls, 3 tampons qui tournent, le fil attend s'il n'en a aucun ; fantôme et jumelle dans le fil ; repli au fil principal et événement `filIndisponible` (décision 12) ; `?fil=0` | 87e765e (fil-logique.js absent ; frontière 16 essais, 1 échec) ; aa5f057 (fil-node importé d'un autre Worker : « le Worker ne sort pas en 20 s ») | 4416e2b ; 653d2f5 (fil-node ne s'installe que dans son propre Worker, `workerData.filLogique`) | fait : tests/fil-logique.test.mjs 9 essais sur 9 |
| J3-19 (3) : la trame écrite dans le Worker est identique, octet par octet, à celle du fil principal | 87e765e | 4416e2b | passe : à chaque tic de 300, colonie (acte II, K = 2, champs 36 à 38 compris), commandes en cours de partie, graines 1 à 3 ; aussi par avancer(n), n ∈ {1, 7, 13, 60, 2} |
| J3-13 (c) : src/logique/** et src/jeu/fil-logique.js, avec tout ce qu'ils importent, ne touchent aucun nom du DOM | 87e765e | 4416e2b | passe : tests/frontiere.test.mjs 16 sur 16 (la fermeture des imports de fil-logique.js comprend partie.js, fantome.js, monde.js ; de src/interface, lecteur-trame.js seul) |
| J3-13 (a) : `tools/tests-fil.mjs` (chaque fichier d'essais importé dans un Worker, TAP recueilli, `--comparer` au fil principal) | 2e69057 (outil absent) | 653d2f5 | fait ; mesure de la décision 4 au § 2.4 |
| Le pilote de la page en mode fil (`src/jeu/pilote-fil.js`, sans DOM : trame reçue lue, tampon précédent rendu, politique du banc coupant n à ses tics de décision) | a103018 (module absent) ; refondu avant le code (§ 4, E2) | bd5f9bc | fait : tests/pilote-fil.test.mjs 5 sur 5 (fil et local rendent les trames de la boucle du J1 aux tics 600 et 1 200, graines 1 à 3, politique minimale, journal égal) |
| La page du banc du J1 en `?fil=1` (`principal.js` par portail.js et pilote-fil.js ; l'horloge reste au fil principal et demande avancer(n) ; source `grandCorps` ; `__v2.empreinteTrame()`, `__v2.empreinte()`, `info().fil`) | 2b44b56 (banc : « ERREUR ?fil=1 : la logique tourne en mode null ») | b2adbb7 ; outil b151321 (une image par seconde au conteneur, § 4, E4) | fait au banc du J1 ; défaut `?fil=0` (§ 4, E1) |
| J3-13 (b) : `tools/banc/fil-logique.mjs` au conteneur (Chromium sans tête) | 2b44b56 | b2adbb7 | passe : § 2.1 |
| J3-14 (c) : `tools/perf.mjs --fil --scene grandCorps --K 2 --cellules 5000` (`tools/perf-fil.mjs`) et le rapport au navigateur (`FIL_RATIO=5`) | a2a16f9 (« perf : option inconnue --fil ») | a8c2d5a | passe sous charge (voie 3) : § 2.2 |
| J3-15 (a) : `tools/cout-tic.mjs` (le tic d'un arbre donné) et `tools/cout-entrelace.mjs --scene grandCorps ou reference-tic` | 963ce1b (« Cannot find module …/tools/cout-tic.mjs ») | 9a79abb ; d90c66f (référence jouée par le joueur prototype, § 4, E5) | K = 2 : tenu (5,13 % ≤ 10 %) ; K = 1 : **dépassé** (7,99 % > 2 %) : § 2.3, au directeur |
| J3-15 (b) : tests/alloc-rares.test.mjs étendu aux étapes neuves (lieu : repousse ; transport : Retenue, périssable étendu, matière par mt ; tissu : changement de type ; tissusPassifs ; croissance ; morts), colonie et grandCorps à K = 2 | 1a8f960 (colonie : « lieu : 3000 appels sur 3000 allouent (48000 octets en tout) » ; transport 1 216 octets par tic pendant 179 tics) | 5afc87f (retenue.js : deux allocations ôtées, mêmes valeurs) | passe : 0 octet par tic dans la fenêtre ; un cas hors fenêtre au directeur (§ 5) |

Les sorties des essais vus échouer sont dans les messages des commits d'essai cités.

## 2. Mesures (sous charge)

### 2.1 J3-13 (b) : empreintes de trame au navigateur

`node tools/conteneur.mjs tools/banc/fil-logique.mjs --requete mute --largeur 400 --hauteur 300` (charge 1,33 avant,
1,00 après ; 2 min 45 s) : la page du banc (`?banc&source=reference&automate=minimal&vitesse=0&auDela=1&sauver=0`) en
`?fil=1` (Worker de module) et en `?fil=0`, et la boucle du J1 sous Node (partie.js, même politique) ; SHA-256 de la
trame présente :

| Graine | Tic 600 | Tic 3 000 | Tic 6 000 |
|---|---|---|---|
| 1 | ae0d10b40d319204 (×3) | 704d23882bd0e944 (×3) | 9182428a845f81fe (×3) |
| 2 | 6982a2362b84b704 (×3) | 3f257f5d761018e8 (×3) | 3dad6bb3692a627d (×3) |
| 3 | 32c2720c9d4138ae (×3) | 2ac6f58c3f25d3ea (×3) | 13704b0a08d1d4e7 (×3) |

(×3 : Worker, fil principal et Node égaux ; 16 premiers chiffres de 64.) `egal: true` ; aucune erreur de page ; aucun
événement `filIndisponible`. La politique minimale y soumet ses commandes (4 au journal à 1 200 tics, graine 1).

### 2.2 J3-14 (c) : le tic au Worker contre le tic au fil principal

Voie 3 du § 2.1 (rapport entrelacé). Scène grandCorps, K = 2, 5 000 cellules, graine 1 ; 600 tics de chauffe puis 600
mesurés ; 5 paires, l'ordre alterne ; 5 000 cellules vivantes à la fin de chaque mesure (refus sous 4 900).

| Où | Commande | Rapports des paires (Worker / principal) | Médiane | Charge | Verdict |
|---|---|---|---|---|---|
| Node, `node:worker_threads` | `nice -n 19 node tools/perf.mjs --fil --scene grandCorps --K 2 --cellules 5000` | 1,373 ; 1,010 ; 1,024 ; 0,996 ; 0,983 | **1,010** (murale 1,025) | 2,51 → 2,06 (une série : ≤ 3) | ≤ 1,15 : tenu sous charge |
| Chromium sans tête, Worker de module | `FIL_RATIO=5 node tools/conteneur.mjs tools/banc/fil-logique.mjs --requete mute --largeur 400 --hauteur 300` | 1,003 ; 0,925 ; 0,876 ; 0,921 ; 0,922 | **0,922** (murale 0,544) | 0,93 → 1,23 | ≤ 1,15 : tenu sous charge |

Moyennes du tic (ms, sous charge, sans valeur de coût) : Node, Worker 10,30 à 10,87, principal 7,86 à 10,64 ; Chromium,
Worker 8,77 à 9,03, principal 8,97 à 10,00. Au navigateur, le temps mural de 600 tics est de 5,8 à 6,2 s en mode fil
contre 10,3 à 11,5 s au fil principal (celui-ci joue aussi la peau à chaque tic). La première paire sous Node (1,373) est
la seule au-delà de 1,15 : le fil principal y a été mesuré en premier, à froid de la machine ; la médiane des 5 la garde
sous le seuil.

J3-14 (a) (banc du PC, ≤ 15 ms) et (b) (substitut) ne se mesurent pas au conteneur : au directeur (§ 5), avec la
commande.

### 2.3 J3-15 (a) : surcoût du tic de l'acte II contre la tête finale du J2

Base : la tête finale de `j2`, 61fcf38 (DA-13 ; extraite par `git archive 61fcf38 | tar -x`) ; autre : j3 à 5afc87f puis
d90c66f. `nice -n 19 node tools/cout-entrelace.mjs --base <arbre j2> --scene grandCorps ou reference-tic --essais 9`, 9
alternances, chacune un processus neuf sous `nice -n 19` ; médiane des moyennes. Voie 3 du § 2.1.

| Scène | Base (ms) | j3 (ms) | Surcoût | Seuil | Charge | Verdict |
|---|---|---|---|---|---|---|
| grandCorps, K = 2, 5 000 cellules (tics 100 à 400) | 6,861 | 7,213 | **5,13 %** | ≤ 10 % | 1,00 à 1,91 | tenu |
| référence jouée par le joueur prototype, K = 1, graine 7 (tics 600 à 3 600 ; 539 cellules au dernier tic, 255 en moyenne, mêmes dans les deux arbres) | 0,214 | 0,232 | **7,99 %** | ≤ 2 % | 1,85 à 2,42 | **dépassé** |

Première forme de la référence (sceneReference sans joueur, tics 3 000 à 4 000 : 51 cellules, 0,051 contre 0,054 ms,
6,19 %) : sans objet, la goutte ne grandissant pas (§ 4, E5). Le dépassement à K = 1 est de 18 µs par tic ; il n'est pas
corrigé ici (§ 5).

### 2.4 Décision 4 : la durée de npm test dans le fil

`time nice -n 19 node tools/tests-fil.mjs --comparer --json` (2 fichiers à la fois, la règle des 2 processus lourds ;
charge 0,06 au départ, 2,01 à la fin ; 32 min 48 s en tout) : 198 fichiers, 1 886 essais des deux côtés, même nombre
dans chaque fichier (`memeNombre: true`, `ecartsParFichier: []`).

| Où | Essais | Passent | Échouent | Durée (sous charge) |
|---|---|---|---|---|
| dans le fil (un Worker de `node:worker_threads` par fichier) | 1 886 | 1 880 | 6 | 974 s |
| sur le fil principal (`node --test`, un processus par fichier) | 1 886 | 1 879 | 7 | 994 s |

Les 6 échecs dans le fil sont les six de la dette datée : tests/coupe.test.mjs (coupe de tronc contournée ; vraie
boucle), tests/emergence.test.mjs (exploration clairsemée ; les deux famines du tiers lointain), tests/tresor.test.mjs
(« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Le fil principal a les mêmes, plus un
septième, « registre des critères : docs/v2/j3/criteres.md est la table rendue du registre (à jour) » : pendant cette
passe j'écrivais criteres.json sans avoir encore rendu criteres.md (ma faute, pas celle du fil) ; rejoué seul après
`node tools/verif-j3.mjs --criteres-md` : 8 sur 8 (`nice -n 19 node --test tests/criteres-j3.test.mjs`), et la passe
du fil, faite avant l'écriture, l'avait passé.

**Décision 4** : 974 s dans le fil contre 994 s au fil principal, rapport 0,98, sous le double : la restriction de
`tools/tests-fil.mjs` à `verification.yml` ne s'applique pas ; je n'ai pas touché aux flux de CI. **J3-13 (a)** : même
nombre d'essais, tenu ; « 0 échec dans les deux » ne l'est pas tant que la dette des six reste : critère « en cours ».

### 2 bis. npm test, tests-fil et vérificateur

- `time nice -n 19 npm test` (de 01:45 à 01:58 UTC le 2026-12-13, charge 1,18 au départ et 1,25 à la fin ; 13 min 9 s) :
  1 886 essais, 1 880 passent, 6 échouent : les six de la dette (essais 407, 408, 521, 523, 524 et 1789 : coupe de
  tronc contournée, vraie boucle, exploration clairsemée, les deux famines du tiers lointain, « trésor : à deux
  nutriments … base de non-régression prise à 05807ab »). Aucune autre ; aucun intermittent d'allocation dans cette
  passe. (La contre-épreuve de C3 comptait 1 861 essais, contre-c3.md.)
- `nice -n 19 node tools/tests-fil.mjs --comparer --json` : § 2.4 (les mêmes six dans le fil).
- `nice -n 19 npm run verifier` : code 0 (« vérification : 209 fichiers, syntaxe correcte »).
- Essais du lot, rejoués seuls pendant le lot : tests/grand-corps 4 sur 4, fil-logique 9 sur 9, frontiere 16 sur 16,
  pilote-fil 5 sur 5, retenue, retenue-apercu et alloc-rares 30 sur 30, criteres-j3 8 sur 8 ; fumées de perf --fil,
  cout-tic et cout-entrelace, tests-fil (tests/outils-diagnostic.test.mjs).

## 3. Non fait

1. **La campagne et les lieux du J2 en mode fil.** `?fil=1` ne vaut qu'au banc du J1 (`?banc&source=…`) ; la séance de
   page.js (campagne, pioche, fantôme de carte, automates expert, novice, scripté, à l'écran) garde la partie au fil
   principal : elle lit le monde de façon synchrone (`mondeDe`, `lancerFantome`, `creerJumelle`). Le portail porte
   fantôme et jumelle (essayés), mais pas encore la séance ; aucun message `campagne` n'est défini.
2. **Le défaut reste `?fil=0`.** Tant que la séance n'est pas portée, le mode fil par défaut couperait la campagne.
3. **Le carnet ne reçoit pas `filIndisponible`.** L'événement est publié par le portail, gardé par la page
   (`info().fil.evenements`) et écrit dans `window.__errs` ; le carnet du J1 n'a pas de ligne pour lui (texte à décider).
4. **Sauvegarde, reprise et empreintes tous les 10 tics** ne tournent pas en mode fil (la copie de l'état est au fil) ;
   `__v2.sauver()` est refusée en mode fil.
5. **J3-14 (a) et (b)** : banc du PC et substitut, au directeur.
6. **Dette de J3-11** (coût du chargement au substitut au plus tard à la fin de C4) : non mesuré au substitut ; daté
   J4, « non mesuré au substitut » (criteres.json).
7. **J3-15 (a) à K = 1** : dépassé, non corrigé (§ 5).
8. **J3-13 (a), « 0 échec dans les deux »** : les six essais de la dette échouent dans le fil comme sur le fil
   principal (§ 2.4) ; le critère reste « en cours » jusqu'à la dette.

## 4. Écarts

- **E1. Défaut `?fil=0`** (le cahier fait du Worker la voie de la page ; repli `?fil=0`) : la séance du J2 n'est pas
  portée (§ 3, 1 et 2). Au directeur.
- **E2. Essais refondus avant leur code** (commits non poussés, amendés avant le commit du code, chaque message cite
  l'ancienne forme) : tests/grand-corps.test.mjs (`org.coeurs` → `org.etat.coeurs`) ; tests/fil-logique.test.mjs (le test
  des 3 tampons attendait `etat()` derrière l'avancer en attente, par construction de la file ; la taille du tampon lue
  après son transfert) ; tests/pilote-fil.test.mjs (des demandes de 250 tics passaient le tic 600 sans s'y arrêter ; un
  échec laissait le fil ouvert) ; tools/banc/fil-logique.mjs (toile de 1 280 × 720 : au conteneur la peau tenait le fil
  principal plus de 60 s, avec le principal.js d'avant le lot aussi).
- **E3. Le lecteur de trame alloue à chaque trame reçue en mode fil.** `creerLecteur` garde 3 places par identité de
  tampon ; un tampon transféré revient comme un objet neuf, d'où une place neuve (ses vues typées) par trame reçue au
  fil principal. Sans effet sur la logique ; contraire au « rien n'alloue par image » de l'interface. Correction possible
  : recâbler une place sur un tampon de même taille, ou copier dans 3 tampons fixes du fil principal (une copie de
  plus). Au directeur.
- **E4. Une image par seconde au banc du conteneur.** tools/banc/fil-logique.mjs remplace `requestAnimationFrame` de la
  page par une minuterie d'une seconde (FIL_IMAGES=1 l'en empêche) : la peau en rendu logiciel tenait le processus de
  la carte à 99,6 % et la première passe n'avait pas fini en 25 minutes (arrêtée). La logique et les trames n'en
  dépendent pas ; le temps mural du § 2.2 au navigateur est donc celui d'une page à une image par seconde.
- **E5. La référence de J3-15 (a)** : le cahier dit « la scène de référence à K = 1 » ; sans joueur elle ne grandit pas
  (51 cellules au tic 3 000) ; la mesure est faite sur la partie de référence jouée par le joueur prototype (sceneJeu,
  comme `cout-structures --une jeu`), dans chaque arbre avec ses propres primitives.
- **E6. J3-15 (b), fenêtre de grandCorps** : la première forme (tics 600 à 1 200) échouait sur tissusPassifs aux tics
  609 et 619 (540 808 octets) : une désoptimisation (« Insufficient type feedback for compare operation ») rend
  l'étape à l'interpréteur pour deux passages, puis elle est réoptimisée. La fenêtre est celle des essais existants
  (après 2 000 tics de chauffe, J2-43 b) : tics 2 000 à 3 000, où rien n'alloue. Le cas des premiers tics va au
  directeur.
- **E7. Deux corrections dans la logique (retenue.js)**, hors du Worker mais exigées par J3-15 (b) : le taux de repousse
  lu dans `repousser` (passé en argument, il était mis en boîte : 16 octets à chaque tic de colonie) ; la division du
  plafond de la Retenue faite à chaque passage (faite au seul premier plafond atteint, elle désoptimisait
  `plafonnerRetenue`, et le transport allouait 1 216 octets par tic pendant 179 tics). Mêmes valeurs : essais de la
  Retenue (retenue, retenue-apercu, alloc-rares) 30 sur 30.

## 5. Au directeur

1. **J3-14 (a), banc du PC** (≤ 15 ms par tic au Worker, 5 000 cellules, K = 2) — commande prête au banc B1 :
   `node tools/perf.mjs --fil --scene grandCorps --K 2 --cellules 5000` (Node) et, pour le navigateur,
   `powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\fil-logique.mjs -Requete mute` avec
   `FIL_RATIO=5 FIL_TOILE= FIL_IMAGES=1` (taille de page et cadence vraies) ; la moyenne `fil.ticMoy` de chaque paire est
   le temps du tic au Worker.
2. **J3-14 (b), substitut** : la même commande de navigateur au substitut ; au conteneur, seuls les rapports du § 2.2.
3. **Dette J3-11** : coût du chargement au substitut non mesuré au lot C4 ; daté J4 (`node tools/cout-depart.mjs` au
   substitut).
4. **J3-15 (a), K = 1 : 7,99 % contre 2 %.** 18 µs par tic sur 0,214 ms. À trancher : chercher l'étape (tools/perf.mjs
   --regles contre 61fcf38) dans un lot du coût, ou relever le seuil à K = 1 ; je n'ai pas cherché l'étape.
5. **E1, E3** : porter la séance du J2 dans le fil (message `campagne`), puis passer le défaut à `?fil=1` ; le lecteur
   en mode fil.
6. **E6** : la désoptimisation de tissusPassifs aux tics 609 et 619 de grandCorps (540 808 octets en deux passages) ;
   à rendre uniforme comme le transport l'a été (comparaisons faites à chaque passage) dans un lot du coût.
7. **ecrireRetenueTrame** se désoptimise aussi au premier cran 0 (« lost precision or NaN », `--trace-deopt`) ; hors
   des étapes mesurées par J3-15 (b) ; vu, non corrigé.
8. **`filIndisponible` au carnet** : un texte à décider (§ 3, 3).

## 6. Heures-cœur

Projection écrite avant tout travail (995a0be) : aucune poussée vers essais/** ni batteries/**, 0 heure-cœur au
plafond. Travail local au conteneur, non compté au plafond (la projection l'estimait à ≈ 1,5 heure-cœur) :

| Travail | Heures-cœur | D'où |
|---|---|---|
| tools/tests-fil.mjs --comparer, passe complète | 1,32 | `time` : 75 min 56 s utilisateur + 3 min 2 s système |
| la même, première passe, arrêtée à 33 min par la limite de durée de ma tâche de fond (sans résultat) | ≈ 1,3 | estimée au même rythme |
| npm test final | 0,67 | `time` : 38 min 33 s + 1 min 32 s |
| bancs au navigateur (J3-13 b, 2 min 45 s ; FIL_RATIO, 14 min 55 s ; passe arrêtée à 25 min, E4), perf --fil (2 min 18 s), cout-entrelace (1 min 27 s et 30 s), essais du lot rejoués | ≈ 1,4 | estimée des durées × processus (≤ 2 processus lourds) |
| **Total local** | **≈ 4,7** | non compté au plafond |

Au plafond des batteries : **0** (aucune poussée vers essais/** ni batteries/**, aucun run de CI demandé).
