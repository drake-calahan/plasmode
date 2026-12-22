# Contre-épreuve du lot K4 (tâche K4-1)

Agent des contre-épreuves, qui n'a écrit aucun commit du lot K4 (cahier du J4, § 8 règle 3). Copie propre :
`git worktree add --detach /tmp/contre-k4 cf605d3` (tête de `j4` à l'ouverture) ; mutations dans une seconde copie
jetable du même commit, retirée à la fin. Tous les temps sont pris **sous charge** (4 cœurs partagés ; charge d'une
minute de 2,9 à 8,3 pendant l'épreuve) ; aucun n'est un verdict de coût.

**Verdict : tenu.** Chaque critère porté par K4 est reproduit ; aucun défaut bloquant ni majeur. Trois défauts
mineurs (§ 5) ; deux points vont au directeur (§ 6).

## 1. Ordre essai puis code (git log -p)

| Commit | Fichiers | Constat |
|---|---|---|
| 3073a96 | tests/ seuls (10 fichiers, +1 048 −21) | essais d'abord ; rejoués à ce commit : `# tests 63`, `# pass 41`, `# fail 22` (21 lignes `ERR_MODULE_NOT_FOUND`), comme le rapport |
| ee77901 | tests/j4-pilotage, tests/j4-verrou-mesure (+18 −4) | essais seuls, avant le code ; mêmes 63 / 41 / 22 ; les trois refontes citent leur forme d'avant ; aucune assertion retirée (relu : le dépôt fabriqué daté et la contre-épreuve sous docs/, `soi: -1` au lieu de `soi: 1`) |
| 252e071 | code, données, docs | 73 essais (les cinq j4-*, frontière, trame-format, trame-j2, trame-acte2-i3) : 72 passent ; l'échec est `--taches` sur le dépôt (la ligne K4-1 n'a pas encore son dernier commit) |
| ccecbfc, 1db3c56, 046ec45, cf605d3 | docs/v2/j4/ seuls | à cf605d3 : 73 sur 73 |

Les refontes de tests/trame-format.test.mjs et tests/trame-j2.test.mjs, prises à 3073a96 et jouées sur le code de
61ab479 : 20 sur 20 (une refonte doit passer sur l'ancien code). Chaque refonte cite sa forme d'avant (commit et ligne).
Lecture ligne à ligne : la taille exacte de la trame (`78·N + 17 432`) passe de trame-format à tests/j4-trame.test.mjs,
qui l'exige encore au lot K4 ; `NOMS_EVENEMENTS` n'est plus comparé qu'en `slice(0, 60)`, ce qui est la table
entière à 61ab479 ; les tables de codes sont comparées sans la plage du J4 (`sansCodesJ4`), et chaque code de la plage
est tenu un à un par tests/j4-plages.test.mjs. Aucun essai n'est affaibli, renommé, sauté ni retiré.

Diff 61ab479..cf605d3 : 22 fichiers. Aucun fichier de src/interface/ ni de src/logique/lieux/ ; aucune donnée de lieu
changée ; aucune lecture de l'état logique par l'écran. src/logique/trame-format.js ne reçoit que les codes du § 3.4
(29 lignes) ; tools/verif-j3.mjs n'est pas touché.

## 2. Critères portés, rejoués

| Critère | Commande | Constat |
|---|---|---|
| J4-72 (a) | `node tools/verif-j4.mjs --taches` | `ok: true`, `violations: []`, attente « K4-1 : aucune contre-épreuve inscrite » (avant ce compte rendu) |
| J4-72 (b) | fusion réelle simulée (copie jetable : un commit posé sur 61ab479, fusionné `--no-ff` dans cf605d3), puis `--taches` | code 1 : violation `fusion` (cdf5835) et `commit hors tâche` (le commit fusionné) ; FUSIONS_J3 vide |
| J4-72 (d) | `--batteries -` (essai j4-pilotage) ; `--livraisons` | refus du Noir non livré, B6 de L11 accepté ; `{"ok":true,"manques":[]}` |
| J4-72 (f), J4-16 (e) | `node tools/verif-j4.mjs --codes` | `{"ok":true,"refus":[]}` sur les 10 tables ; codes relus un à un contre le § 3.4 : identiques |
| Registre des critères | `--registre`, puis `--registre --cahier <cahier du J4>` ; `--liste` comparée à tests/donnees/criteres-cahier-j4.tsv | 72 critères, tous « a faire », aucun manquant, doublon ni hors cahier ; la liste tirée du cahier est identique au fichier de données ; la copie du cahier est conforme à l'original (cmp) |
| J4-16 (c), forme | tests/j4-trame.test.mjs | 2 sur 2 ; aucun champ 60 à 75 posé, comme le rapport le dit |
| J4-16 (d), § 3.18 (a)(b)(c) ; J4-17 (forme) | tests/j4-porte-type.test.mjs ; script à moi (Le dédale depuis `etatPorteType(3)`, graine 1, deux parties) | 5 sur 5 ; tic 0 3787519265 et tic 600 3054316169 les deux fois, comme le rapport ; sans porté, tic 0 800939298 (l'état type est bien appliqué) ; valeurs du JSON relues contre le tableau du § 3.18 |
| J4-61 (b) | tests/frontiere.test.mjs | 20 sur 20 |
| Règle 16 (verrou) | tests/j4-verrou-mesure.test.mjs ; au réel, deux cas | 7 sur 7. Réel 1 (`PLASMODE_J4=/tmp/contre-k4` pendant le `npm test` de cette copie, `--attente 0`) : refus, code 4, « node tourne depuis l'arbre de j4 (processus …) ». Réel 2 (depuis la copie jetable, `TMPDIR` à part, file j3 à l'arrêt) : la mesure part, code 0, relevé `{"verrou":{"debut":…,"fin":…,"voie":3,…,"code":0}}`, verrou retiré. La prise réussie, que le rapport n'avait éprouvée qu'en essai, l'est donc au réel |
| `npm test` | `nice -n 19 npm test` sur cf605d3 | `# tests 2552`, `# pass 2546`, `# fail 6`, 0 annulé, sauté ou todo ; de 11 h 52 à 12 h 25 (temps universel), 1 955 s, sous charge. Les six échecs : 522 et 523 (coupe de tronc contournée, vraie boucle), 642 (exploration clairsemée), 644 et 645 (les deux famines du tiers lointain), 2357 (trésor à deux nutriments, base 05807ab) : la dette nommée, rien d'autre ; aucun intermittent R2 |
| Rejeu seul | `--test-name-pattern="contournée"` tests/coupe.test.mjs ; `"contournée\|clairsemée\|tiers lointain"` tests/emergence.test.mjs ; `"base de non-régression prise à 05807ab"` tests/tresor.test.mjs | coupe 2 sur 2 en échec ; émergence 4 retenus, 3 en échec (ceux de la dette), le quatrième passe ; trésor 1 sur 1 en échec |
| `npm run verifier` | sur cf605d3 | « 6 actes, un épilogue, 23 lieux » ; « 1 lieu livré, 0 clé changée » ; « 232 fichiers, syntaxe correcte » |
| CI | `gh api …/actions/runs/50481331667/jobs`, puis `…/actions/jobs/155763834449/logs` ; de même le run 50483918262 (cf605d3), tâche 155771730305 | les deux journaux relus et recomptés : `# tests 2552`, `# pass 2546`, `# fail 6`, échecs 522, 523, 642, 644, 645, 2357 ; runs en échec par ces six seuls. Runs 50477935162 (j3, 483fe48) et 49610607101 (v2, 61ab479) : « failure », comme le rapport |

La dette du J3 (docs/v2/j3/dette.md, l. 21 et 22) range bien les deux essais de contournement de coupe dans
tests/emergence.test.mjs ; `grep -ln` les trouve dans tests/coupe.test.mjs : la correction de docs/v2/j4/dette.md est
juste.

## 3. Mutations (copie jetable, chacune seule, restaurée après)

Trois mutations à moi, puis celles que la tâche nomme (registre, colonne Mutations ; le cahier n'en nomme aucune aux
critères J4-16, J4-17, J4-61 et J4-72). Chacune fait échouer au moins un essai.

| Mutation | Fichier | Essai qui échoue |
|---|---|---|
| **Signe** : péremption inversée (`depuis - maintenant > perime`) | tools/verrou-mesure.mjs | j4-verrou-mesure « le verrou est exclusif, … repris quand il est périmé (3 h) » (1 sur 7) |
| **Ordre** : le lieu compté avant le contrôle de l'ordre des tranches | tools/verif-j4.mjs (`verifierLivraisonsJ4`) | j4-pilotage « J4-72 (d) : le registre des livraisons se lit ; … l'ordre des tranches » (1 sur 8) |
| **Oubli d'état** : les ascendants de soi non retenus (npm devient gênant) | tools/verrou-mesure.mjs (`processusGenants`) | j4-verrou-mesure « les processus gênants … » (1 sur 7) |
| un code du § 3.4 renuméroté (`semer` 42 → 43) | src/logique/trame-format.js | j4-plages, 3 sur 6 (dont `--codes` code 1) |
| un code de j3 posé à 80 (`etauSerre: 80`) | src/logique/trame-format.js | j4-plages, 3 sur 6 |
| deux noms au même numéro (`autreRefus: 61`) | src/logique/trame-format.js | j4-plages, 3 sur 6 |
| une borne de plage décalée (événements du J4 à 81, de j3 à 80) | tools/verif-j4.mjs | j4-plages « les plages du § 3.2 … sont ceux de tools/verif-j4.mjs » |
| le double non relevé (ligne `double` ôtée) | tools/verif-j4.mjs (`verifierCodes`) | j4-plages « après une fusion, un recouvrement est refusé » |
| une fusion de j3 non inscrite | historique de la copie (fusion réelle) | `--taches` code 1 (§ 2) ; l'essai j4-pilotage le tient sur un dépôt fabriqué |
| un lieu non livré accepté en batterie (`continue` sans condition) | tools/verif-j4.mjs (`verifierPlanJ4`) | j4-pilotage « --batteries refuse un lieu non livré … » |
| verrou non exclusif (`'w'` au lieu de `'wx'`) | tools/verrou-mesure.mjs | j4-verrou-mesure, 2 sur 7 |
| un node de j3 vu par son seul répertoire courant | tools/verrou-mesure.mjs | j4-verrou-mesure « les processus gênants … » |
| charge de la voie 2 doublée (3,0 au lieu de 1,5) | tools/verrou-mesure.mjs | j4-verrou-mesure « l'attente … en voie 2, la charge ≤ 1,5 est exigée » |
| un fichier neuf src/interface/ecran-j4.js (non suivi) qui importe src/logique/monde.js | src/interface/ | frontière « J4-61 (b) : le dépôt … » |
| un fichier neuf suivi src/interface/rencontres-j4.js qui réexporte src/jeu/partie.js | src/interface/ | frontière « J4-61 (b) : le dépôt … » |
| (contrôle) un fichier neuf qui n'importe que trame-format.js | src/interface/lentilles-j4.js | accepté par la suite J4-61 (b) (3 sur 3) ; refusé par l'essai « le dépôt » d'avant (19 sur 20), comme l'écart du rapport le dit |
| jetons de l'acte III à 7, dans le JSON et sa copie | assets/arene/porte-type.json, src/jeu/porte-type.js | j4-porte-type (a) et (c), 2 sur 5 |
| trésor M de l'acte IV à 50 (> 45), JSON et copie | idem | j4-porte-type (a) et (c) |
| copie de l'état type désaccordée du JSON (habSel 0,4) | src/jeu/porte-type.js | j4-porte-type (a), deux essais |

## 4. Ce qui n'est pas fait, et que je n'ai pas compté contre K4

- J4-16 (d), § 3.18 (d) (même tic 0 au Noir) : ouvert à L11 ; l'essai refuse que Le noir soit inscrit livré tant que le
  volet n'est pas écrit (relu).
- J4-72 (c) et (e) : lot CI4 (§ 7.3, rang 6 bis).
- Vocations 7 à 13 et codes « autres » du § 3.4 : écart déclaré, avec proposition au directeur. Relu : `VOCATIONS_SITE`
  de trame-format.js (l. 309) doit égaler `VOCATIONS` de src/logique/organes/sites-organe.js
  (tests/trame-acte2-i3.test.mjs, l. 50), `NOMS_VOCATIONS` y règle l'offre des cartes (l. 96), et `siteMur` code les
  trois cartes en base 8 (l. 268) : poser les vocations à K4 toucherait la règle des sites, ce que la décision 2 met au
  lot L11.
- Au commit du code (252e071), un essai sur 73 échoue (`--taches`) jusqu'au registre (ccecbfc) : la ligne de registre
  ne peut nommer le commit qui la porte. Ce n'est pas un défaut.

## 5. Défauts

Aucun bloquant, aucun majeur.

- **m1 (rapport).** docs/v2/j4/lot-k4.md, § 7, point 5 : « La moitié de la règle 16 qui revient au directeur reste à
  faire : demander à la file j3 de prendre le même verrou autour de `npm test` ». Le § 0.5 (décision 49 adoptée,
  précisée) dit l'inverse : « Les tâches de `j3` ne prennent pas le verrou (leur file est déjà lancée) ; c'est le J4 qui
  attend ». L'en-tête de tools/verrou-mesure.mjs le dit aussi (l. 21). Attendu : retirer la demande, ou citer le § 0.5.
- **m2 (verrou, portée).** Le verrou ne regarde qu'un arbre par file. `PLASMODE_J4` vaut par défaut la racine de
  l'outil. Lancé depuis une copie de `j4` (un worktree), il ne voit pas un `npm test` qui tourne dans un autre arbre de
  `j4`. Reproduit au réel : depuis la copie jetable, la mesure est partie (code 0) pendant le `npm test` de
  /tmp/contre-k4. De même, un essai de `j3` lancé hors de `PLASMODE_J3` (une copie d'essai) n'est pas vu. Le texte de
  la règle 16 est tenu (« chemins lus dans `PLASMODE_J3` et `PLASMODE_J4` »), mais ce dépôt travaille beaucoup en
  copies. Proposition au directeur : lire tous les worktrees de chaque file (`git worktree list`), ou exiger
  `PLASMODE_J4` explicitement comme `PLASMODE_J3`.
- **m3 (commentaire d'essai).** tests/j4-verrou-mesure.test.mjs, dernier essai : le commentaire dit « la voie se déclare 2
  ou 3 ; rien d'autre ». Or l'outil accepte les voies 1 à 4, et l'essai ne refuse que la voie 5. Attendu : corriger le
  commentaire (« 1 à 4 »).

## 6. Au directeur

- m2 ci-dessus : la portée du verrou de mesure (un arbre par file, ou tous leurs worktrees).
- L'écart au contrat du § 3.1 est déclaré par le rapport, mais aucune décision ne l'a encore ratifié. verif-j4 réécrit
  `lirePlan`, `verifierPlan`, `criteresDuCahier` et `verifierRegistre` (`lirePlanJ4`, etc.) au lieu de les importer,
  parce que ceux du J3 portent en dur les lieux et les identifiants du J3. Les autres fonctions nommées au § 3.1 sont
  importées telles quelles (essai j4-pilotage : `v[n] === j3[n]`).
- Les lectures du rapport sur l'état type attendent leur ratification : profil uniforme, acquis, identifiants des
  héritages, conformes aux noms du § 3.13.1. Les vocations 7 à 13 et les codes « autres » attendent aussi la leur.

## 7. Commandes

```
git -C /home/user/plasmode-j4 worktree add --detach /tmp/contre-k4 cf605d3
node tools/verif-j4.mjs --codes | --registre | --livraisons | --taches
node tools/verif-j4.mjs --cahier <cahier du J4> --liste ; --registre --cahier <cahier du J4>
nice -n 19 node --test tests/j4-*.test.mjs tests/frontiere.test.mjs tests/trame-format.test.mjs tests/trame-j2.test.mjs [tests/trame-acte2-i3.test.mjs]   (à 3073a96, ee77901, 252e071, cf605d3)
nice -n 19 npm test ; nice -n 19 npm run verifier
nice -n 19 node --test --test-name-pattern=… tests/coupe.test.mjs | tests/emergence.test.mjs | tests/tresor.test.mjs
TMPDIR=<dossier> PLASMODE_J3=<arbre de j3> PLASMODE_J4=<arbre> node tools/verrou-mesure.mjs --voie 3 --attente 0 --releve r.jsonl -- node -e "console.log('mesure')"
gh api repos/drake-calahan/plasmode/actions/runs/<id>/jobs ; gh api repos/drake-calahan/plasmode/actions/jobs/<id>/logs
```
