# Seconde contre-épreuve de la tâche L11-3 (lot L11, étape 3 : relevé, Scripté et parade écrite du Noir)

Agent des contre-épreuves, qui n'a écrit aucun commit de la tâche L11-3 (cahier du J4, § 8 règle 3), après les
corrections de la tâche à la suite de la première contre-épreuve (docs/v2/j4/contre-l11-3.md, commit 2beca0a, **non
tenu**) ; une tâche corrigée est contre-éprouvée de nouveau avant la tâche suivante (décision 70 f du J3). Copie propre :
`git worktree add --detach /tmp/contre-l11-3-b` à 9d47088 (tête de `j4` à l'ouverture, vérifiée par `git ls-remote origin
j4` : `9d47088e…  refs/heads/j4`). L'essai d'abord, les reproductions à 2beca0a, les mutations et la mesure « 4 vus » dans
une deuxième copie (`/tmp/contre-l11-3-b-mut`, à f34dffd, à 2beca0a puis à 9d47088, rendue propre après chaque mutation
par `git checkout`, `git status --short` vide) ; toutes deux retirées à la fin. Tous les temps sont pris **sous charge**
(4 cœurs partagés avec la file de `j3`, dont la suite tournait ; charge d'une minute relevée de 2,5 à 6,9 par `uptime`),
sous `nice -n 19`, au plus deux processus lourds à la fois. Cadence de la décision 53 : au conteneur, les seuls essais
touchés et nommés ; la suite complète lue dans la CI de la poussée (§ 5).

**Verdict : tenu.** Chaque correction se reproduit. D1 : `--dessin` donne à 9d47088 la paire calcite 9 ← calcite 10
(disque 76, couronne 52, porte) qui manquait à 2beca0a, et le rapport est réduit à ce qui est mesuré, la voie « deux Œils
en chaîne » ajoutée, non mesurée. m4 : le critère du § 4.1.2 est dit « non atteint, arrêté au premier levier, au
directeur ». m1, m2, m3 et m6 ont chacun un essai neuf qui échoue à f34dffd (sur le code de 85d97eb) ou sous la mutation
nommée de la première contre-épreuve, et passe à bb8feb9. m5 est déclaré au rapport et au directeur, ce que l'attendu
admettait, et sa mesure (étape 3 bornée à 4 vus) se rejoue au chiffre près. L'essai précède le code (f34dffd : tests/
seul, 14 essais, 9 passent, 5 échouent sur les causes dites). Les relevés `complet` et levier 1 (par `--levier 1`,
noir.json non touché) se rejouent ligne pour ligne hors temps. Mutations : 14 appliquées, 11 prises ; trois survivent
(Y5, Y6 sur `cheminLePlusLarge`, Y8 sur la lecture du champ 15), ce sont deux mineurs neufs (n1, n2), pas des défauts des
corrections au sens de leur attendu. L'auteur ne refuse aucun défaut (liste des refus vide), il n'y a donc aucun refus à
juger ; aucune décision du cahier venue après le § 0.5 (52, 53, 54) ne touche un point de cette tâche. Il ne reste **aucun défaut bloquant ni majeur**.
Restent au directeur, sans être des défauts de la tâche : l'arrêt au premier levier (la règle de J4-47 dit « chaque essai
manqué applique le levier suivant »), le cumul des leviers, le départ pré-simulé sans Éventail, les écarts du Scripté à la
fiche, les leviers 4 et 5 en données, et ce que le rapport porte déjà (§ 9 et § 11.6 de lot-l11-3.md).

## 1. Ordre essai puis code (git log -p)

| Commit | Fichiers | Constat |
|---|---|---|
| f34dffd | tests/j4-scripte-noir.test.mjs seul (+157 −4) | essai d'abord. Rejoué à ce commit (le code est celui de 85d97eb) : `nice -n 19 node --test tests/j4-scripte-noir.test.mjs` donne `# tests 14`, `# pass 9`, `# fail 5` (7 s sous charge) : (4) `[{"numero":3,"t":"delta","c":"delta","x":11,"y":21}]` `1 !== 0` (un delta de classe delta reçoit le soin) ; (10) `chaque calcite est une origine pour l'autre` ; (12) `cheminLePlusLarge is not a function` ; (13) `chaque champ de LU est lu`, `+ [ 15 ]` ; (14) `appliquerLevier is not a function`. (11) passe sur l'ancien code et mord sous N1 (§ 2). Le message du commit dit exactement cela. Les quatre lignes retirées sont l'en-tête de (4) et ses deux lignes de scène, refondues avec leur forme d'avant citée (6800d60, l. 115 et 124) ; le titre de (4) est inchangé, aucune assertion d'avant n'est ôtée |
| bb8feb9 | politique-noir.js (+20 −7), arene-actes34.mjs (+3 −2), verif-lieux-j4.mjs (+54 −11) | le code ; aucun fichier de tests/ |
| 2bf19f7, 9d47088 | docs/ seuls | rapport (§ 11 de lot-l11-3.md, corrections citées aux § 3, 4, 5, 7, 9), ligne du registre, CI relue |

Les quatre messages finissent par les deux lignes d'attribution demandées. La suite est linéaire (chaque commit a un seul
parent, le précédent, de 2beca0a à 9d47088). Aucun des quatre fichiers touchés par les corrections n'existe sur `origin/j3`
(`git ls-tree -r --name-only` de la tête de `j3`, 94d0b82, sur ces chemins : vide) ; aucun fichier chaud de l'acte II n'est
touché.

## 2. Défaut par défaut

| Défaut (première contre-épreuve) | Reproduction rejouée | Correction | Mutations de la correction | Verdict |
|---|---|---|---|---|
| **D1** (majeur) : « aucun cône d'Œil ne peut atteindre la calcite 9 », faux ; `porteeCone` sautait les calcites comme origines | `nice -n 19 node tools/verif-lieux-j4.mjs --lieu noir --dessin` à 2beca0a : 20 lignes, aucune paire de deux calcites ; à 9d47088 : 22 lignes, dont `{"calcite":9,"gisement":10,"disque":76,"couronne":52,"porte":true}` et la réciproque (5 s chacune). deltas.js (src/logique/structures/deltas.js, l. 18 : `if (!gVivant[g] \|\| !gTouche[g] \|\| gMarque[g] !== stp) continue;`) ne lit aucune nature ; `grep nature` sur deltas.js et sites.js : rien. Les calcites 9 et 10 sont bien `nature: "calcite"` dans noir.json | `if (g === c) continue;` au lieu de `if (g.nature === CALCITE) continue;` (forme d'avant citée dans l'outil) ; le rapport réduit à « un seul Œil, ouvert d'un delta qui n'est pas une calcite, ne voit pas la calcite 9 » (§ « En une phrase », § 4, § 9 point 2, formes d'avant citées), la voie (d) ajoutée, non mesurée | X1 (forme d'avant) : 1 échec, (10) ; Y1 (à moi : une calcite de numéro plus petit sautée, la réciproque gardée) : 1 échec, (10) | **tenu**. Les chiffres du rapport se rejouent : C9 ← g3 159/135, C9 ← g0 209/185, C10 ← g3 143/119, C10 ← g0 249/225 ; les seize autres paires (gisements 1, 2, 4 à 8, 11) : couronnes 202 à 440, disques 226 à 464, aucune ne porte ; sous `--dessin --levier 1` : C9 ← g3 145/121, C10 ← g3 120/96, d'une calcite à l'autre 69/45 |
| **Critère § 4.1.2 / m4** : donné atteint après un seul levier | registre : un seul relevé sous levier ; `--prochain` sur releve, complet et levier1 : `{"prochain":{"levier":2},"levier":{"numero":2,"texte":"flocon 3 porté à 715 S"}}` | le critère dit « non atteint, arrêté au premier levier, au directeur » (« En une phrase », § 5, § 9 point 6) ; le motif « aucun ordre des leviers ne peut tenir J4-47 sans l'Œil » retiré, forme d'avant citée ; l'Œil nécessaire rattaché à J4-54 | sans objet (texte) | **tenu** : c'est l'attendu mot pour mot. Le cahier le confirme : J4-47 (« Seuil : victoire avant le tic 7 200 sur chaque graine ») ne juge que le Scripté complet ; J4-54 (« chaque contournement « perd » dans ≥ 18 graines sur 20 ») juge `sansOeil`. À noter pour le directeur : la « Règle » de J4-47 dit « Chaque essai manqué applique le levier suivant (`--prochain`), un à la fois », l'arrêt s'en écarte, et le rapport le lui remet (§ 6) |
| **m1** : la mutation nommée N1 (« Appel à moins de 4 cellules du corps ») survivait | à 9d47088, N1 (`d >= DISTANCE_MIN_APPEL &&` ôté de `cibleValable`) : 13 passent, 1 échoue, J4-47 (11) ; à 2beca0a, même mutation, la première contre-épreuve : 9 sur 9 | essai neuf (11) : trame fabriquée, pics d'odeur à 3 cellules (distance 15), à 4 (20), loin ; borne écrite dans l'essai | N1 : (11) ; Y3 (à moi : `DISTANCE_MIN_APPEL = 15`, la borne lue au module abaissée) : (11) seul — (2), qui lit la borne au module, passe, ce qui montre la raison d'écrire la borne dans l'essai | **tenu** |
| **m2** : le relevé de J4-47 (`cheminLePlusLarge`, front) sans essai | C6 de la première contre-épreuve (`Math.min(b, D)` devenu `Math.max(…)`) : à 2beca0a, 9 sur 9 (première contre-épreuve) | `cheminLePlusLarge` et `frontDuCorps` exportés, le relevé appelle `frontDuCorps` ; essai neuf (12) sur un anneau fabriqué | Y7 (à moi : front en distance de Manhattan) : (12). **Y5** (à moi : `if (D > 0)` devient `if (D >= 0)`, une arête de D nul passable) et **Y6** (à moi : `return b === Infinity ? null : b` devient `return b`, la cellule du cœur rend Infinity) : **survivent**, 14 sur 14 (n1, § 4) | **tenu** pour l'attendu (« un essai de cheminLePlusLarge, et du front, sur une trame fabriquée » : fait, et C6, X3, X4 pris selon l'auteur) ; deux mutations à moi survivent : mineur neuf n1 |
| **m3** : LU déclarait le champ 15, jamais lu | à 2beca0a, `grep structures` dans politique-noir.js : la seule occurrence est dans LU | le Scripté lit le champ 15 : le soin ne va qu'à un site de delta dont la ligne du champ 15 de même numéro que la piste a le code `coderStructure(DELTA, 1)` (Éventail) ; LU déclare `ST_NUMERO`, `ST_TYPE` ; (4) refondu, (13) neuf (enveloppe) | Y9 (à moi : la classe ignorée, `(T[b + ST_TYPE] & 15) === DELTA`) : (4) ; Y14 (à moi : la piste remplacée par l'index du site, `eventail(vue, r)`) : (4) ; Y13 (à moi : `vue.veines`, champ 5, lu dans `eventail`) : (13) (« lu, absent de LU ») ; **Y8** (à moi : seule la première ligne du champ 15 parcourue, `r < 1`) : **survit**, 14 sur 14 (n2, § 4) | **tenu** pour l'attendu (« faire lire au Scripté la classe Éventail par ce champ, et ajouter un essai d'enveloppe comme J3-90 » : les deux faits) ; mineur neuf n2 |
| **m5** : trois écarts du Scripté à la fiche non dits | § 4.9.1 contre politique-noir.js l. 188, 191, 232 (`nVus`, `VUS_CALCITE = 6`) | déclarés (en tête de politique-noir.js, § 7 E6, § 9 point 8, § 11.2), avec une proposition ; la lecture « 4 vus » mesurée | rejouée : copie à 9d47088, `nVus < VUS_CALCITE` de l'étape 7 remplacé par `nVus < 4`, `--variante complet --graines 1-10` (125 s sous charge) : **0 victoire** ; vus à la fin 8,7,7,7,7,7,7,7,6,7 (relevé commis : 8,8,8,8,7,7,8,8,8,8) ; 6e gisement vu : g1 2226 (2091), g3 2592 (2660), g9 5254 (3401), les sept autres au même tic ; calcite 9 de la graine 4 révélée au tic 4927 (5355) | **tenu** : l'attendu admettait « déclarer ces écarts au rapport et au directeur » ; chaque chiffre du rapport se rejoue |
| **m6** : `--levier` n'appliquait pas le levier ; plages mal décrites ; `garder` écrasait l'automate | à 2beca0a, `lireOptions` et `principal()` : `o.levier` ne va qu'à l'en-tête (première contre-épreuve) | `appliquerLevier(d, n)` sur une copie (leviers 1 à 4, le 5 refusé) ; `lieuDesOptions` ; plages par colonne au § 4 ; `automateGarde` | Y10 (à moi : le levier 3 posé sur les données lues, `d.vue = 8`) : (14) ; Y11 (à moi : `--levier` lu à 0) : (14) ; Y12 (à moi : `automate: A` remis à côté de `automateGarde`) : (14) | **tenu**. `--variante complet --graines 1-10 --levier 1` à 9d47088 (128 s sous charge), noir.json non touché (`git status --short` vide) : 10 lignes sur 10 égales à verif-noir-l11-3-levier1.jsonl hors `temps` et `variante` |

Les mutations, une à la fois, par un script hors dépôt qui remplace un motif unique, rejoue `nice -n 19 node --test
tests/j4-scripte-noir.test.mjs` et rend le fichier par `git checkout` (1 min 42 s pour les quatorze, sous charge) :

| Mutation | Fichier | Résultat |
|---|---|---|
| N1 (nommée, première contre-épreuve) borne de 4 cellules ôtée | politique-noir.js | prise, (11) |
| X1 (auteur) calcites sautées comme origines | verif-lieux-j4.mjs | prise, (10) |
| Y1 une calcite de plus petit numéro sautée comme origine | verif-lieux-j4.mjs | prise, (10) |
| Y3 `DISTANCE_MIN_APPEL` à 15 | politique-noir.js | prise, (11) |
| Y5 arête de D nul passable dans `cheminLePlusLarge` | verif-lieux-j4.mjs | **survit** (n1) |
| Y6 la cellule du cœur rend Infinity au lieu de null | verif-lieux-j4.mjs | **survit** (n1) |
| Y7 front en distance de Manhattan | verif-lieux-j4.mjs | prise, (12) |
| Y8 seule la première ligne du champ 15 lue par `eventail` | politique-noir.js | **survit** (n2) |
| Y9 la classe d'Éventail ignorée (type delta seul) | politique-noir.js | prise, (4) |
| Y10 levier 3 posé sur les données lues | verif-lieux-j4.mjs | prise, (14) |
| Y11 `--levier` lu à 0 | verif-lieux-j4.mjs | prise, (14) |
| Y12 clé `automate` écrasée de nouveau | arene-actes34.mjs | prise, (14) |
| Y13 un champ hors de LU (5) lu par le Scripté | politique-noir.js | prise, (13) |
| Y14 l'index du site au lieu de sa piste | politique-noir.js | prise, (4) |

11 prises sur 14 ; la copie est propre après la dernière (`git status --short` vide).

## 3. Relevés, essais touchés, vérificateur

- Relevés rejoués à 9d47088 (copie propre), comparés aux relevés commis ligne à ligne, hors `temps` et `variante` :
  `--variante complet --graines 1-10` (128 s) : **10 lignes sur 10 égales** à verif-noir-l11-3-complet.jsonl, 0 victoire ;
  `--levier 1` (128 s, en parallèle) : **10 sur 10** égales à verif-noir-l11-3-levier1.jsonl. Dans les deux, `eventail0`
  vaut `{"tic":1200,"eventails":[],"sitesDelta":[]}` sur les dix graines, et les commandes ne comptent que `appeler` (9,
  ou 25 et 65 sur la graine 4, avec une `pioche`) : le changement de l'étape 1 (m3) ne change aucune partie, comme le
  rapport le dit (§ 11.4). `--verdict` sur le relevé complet : `"ok":false`, `perdues` 1 à 10, `mediane` null.
- Essais touchés nommés par l'auteur, à 9d47088 : `frontiere`, `j4-pilotage`, `automates`, `formes-etat`,
  `j4-scripte-noir`, `j4-noir`, `j4-porte-type` : **67 sur 67** (25 s) ; arène des actes III et IV (`j4-lieu-seul`,
  `j4-lieux`, `j4-objectifs`, `outils-diagnostic`) : **111 sur 111** (5 min 48 s), sous `--test-concurrency=1`. Les autres
  fichiers qui importent tools/arene.mjs (arene-*, detresse, morceaux, pioche-acte2, tranche-ci, verif-j3,
  j4-verrou-mesure) sont lus dans la CI (§ 5).
- `nice -n 19 npm run verifier` : « 242 fichiers, syntaxe correcte ». `node tools/verif-j4.mjs --codes` : `"ok":true`,
  aucun refus. `--taches` (avant ma ligne) : `"ok":true`, aucune violation, une attente : la contre-épreuve de L11-3.

## 4. Défauts

| Id | Gravité | Fichier | Constat | Reproduction | Attendu |
|---|---|---|---|---|---|
| n1 | mineur (neuf) | tools/verif-lieux-j4.mjs (`cheminLePlusLarge`) ; tests/j4-scripte-noir.test.mjs (12) | l'essai (12) ne distingue pas « pas de chemin » de « chemin de D nul » ni ne vise la cellule du cœur : une arête de D nul rendue passable (Y5) ferait lire D = 0 au lieu de null pour une calcite reliée par une arête morte, et le cœur visé rendrait Infinity (Y6) ; aucun essai ne le voit | § 2, Y5 et Y6 : 14 sur 14 | dans (12), une cellule du corps reliée par la seule arête de D nul (attendu null) et la cellule du cœur prise pour cible (attendu : ce que le relevé veut dire, null ou Infinity, écrit) |
| n2 | mineur (neuf) | src/interface/automates/politique-noir.js (`eventail`) ; tests/j4-scripte-noir.test.mjs (4), (13) | chaque scène fabriquée met la ligne de l'Éventail en première ligne du champ 15 ; un Scripté qui ne lirait que la première ligne (Y8) passe les 14 essais. Or le champ 15 est trié par rang de Sélection, puis type, puis numéro (`cleSelection`, trame-format.js l. 529) : un Éventail n'y est pas toujours en tête | § 2, Y8 : 14 sur 14 | une scène de (4) où la ligne de l'Éventail suit une autre ligne du champ 15 |

D1, m1, m2, m3, m4, m5 et m6 sont corrigés et ne figurent plus ici. n1 et n2 ne touchent aucune partie jouée (aucun
Éventail ni site de delta dans les dix parties, et les D relevés sont ceux de chemins vivants) ; ils ne bloquent pas.

## 5. Suite complète en CI

- Run 50591700811 (« Vérification », push de 2bf19f7, job 156106841648, `git checkout --progress --force -B j4
  refs/remotes/origin/j4` sur 2bf19f73…), journal relu par `gh api
  repos/drake-calahan/plasmode/actions/jobs/156106841648/logs` : `# tests 2624`, `# pass 2618`, `# fail 6`,
  `# cancelled 0`. Les six `not ok` : 526 (coupe de tronc contournée), 527 (vraie boucle), 646 (exploration clairsemée),
  648 et 649 (famine du tiers lointain), 2429 (« trésor : à deux nutriments … base de non-régression prise à 05807ab ») :
  la dette nommée ; aucun R2 (aucun `not ok` qui nomme « aucun compilateur » ou « lier »). J4-47 (1) à (14) : `ok 1121` à
  `ok 1134`. Ce que dit le rapport de l'auteur (§ 11.7) est exact.
- Run 50594944871 (« Vérification », push de 9d47088, la tête éprouvée, job 156116793384, sha 9d47088e…), relu de même :
  `# tests 2624`, `# pass 2618`, `# fail 6`, `# cancelled 0` ; les mêmes six `not ok` (526, 527, 646, 648, 649, 2429),
  aucun R2 ; les quatorze lignes `ok` de J4-47 ; « vérification : 242 fichiers, syntaxe correcte ».

## 6. Au directeur

1. **L'arrêt au premier levier** (m4, lot-l11-3.md § 9 point 6) : la « Règle » de J4-47 dit « Chaque essai manqué
   applique le levier suivant (`--prochain`), un à la fois, inscrit au registre », et « au plus 6 essais » ; l'arrêt
   s'en écarte, il est déclaré et vous revient. Les leviers 2 à 4 se jouent désormais par `--levier n` sans toucher
   noir.json (le levier 1 rejoué ainsi au bit près, § 2), environ deux minutes sous charge chacun.
2. **La voie (d), deux Œils en chaîne** (D1) : les distances qui la fondent se rejouent (g3 → C10 couronne 119 au
   meilleur cas ; C10 → C9 couronne 52). Elle suppose un Éventail sur la couronne d'une calcite touchée ; à mesurer quand
   l'Œil existera (L11-1c).
3. **Le départ pré-simulé sans Éventail** : rejoué, aucun Éventail ni site de delta au tic 1 200 sur les dix graines,
   relevés complet et levier 1.
4. **m5** : la lecture « 4 vus » de la fiche donne 0 sur 10 elle aussi, et un peu moins de gisements vus (§ 2) ; la
   proposition de l'auteur (écrire (a) et (c) comme Choix au § 4.9.1) reste à trancher.
5. n1 et n2 : à corriger par la tâche qui touchera de nouveau politique-noir.js ou le relevé (L11-1c ou la reprise de
   l'étape 3), essai d'abord.
