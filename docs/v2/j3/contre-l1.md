# Contre-épreuve de la tâche L1-1 du J3 (lot L1 de la partie 4)

Tâche éprouvée : L1-1, rang 7 du § 7.1 du cahier du J3 (décision 87), commits 5c81855 à fde843c sur `j3` (19 commits
après 1c92e09) : J3-60 (chargeur), J3-61 (sel, habituation, laborantin aux niveaux 2 et 3), J3-62 (objectifs 7 à 12),
J3-83 (`deplacerCoeur`), J3-63 (squelette de campagne), J3-84 (registre des recalages), `tools/sondes/mutations-l1.mjs`.
Agent : l'agent des contre-épreuves, qui n'a écrit aucun commit de L1.

Copies de travail (`git worktree add --detach`, retirées à la fin par `git worktree remove --force`) :
- /tmp/contre-l1, à fde843c : copie propre (suite, vérificateur, registres, sondes) ;
- /tmp/contre-l1-hist : l'ordre essai puis code (commits un à un), puis les mutations de l'auteur et les miennes à
  fde843c (et O62b à bfe7218).

Pièces lues : § 0.14 à § 0.9 du cahier du J3 ; partie 4 § 2.1 à § 2.5 (format, laborantin, sel, objectifs, notions) et
§ 5 (J3-60 à J3-63, J3-83, J3-84) ; § 3.2 (codes) ; § 7 (contrats de fichiers) ; lot-l1.md ; taches.md ; criteres.md ; le
diff de 1c92e09 à fde843c ligne à ligne (code, essais, outil, documents). Toutes les durées sont prises **sous charge**
(4 cœurs partagés, `nice -n 19`, au plus 2 processus lourds ; `uptime` 0,43 au départ de la suite, puis 3,76).

**Verdict : renvoyé.** La suite, le vérificateur, les registres, la CI de fde843c, l'ordre essai puis code, les 14
mutations de l'auteur et le diagnostic d'allocation (ed1f04e, c33fd06) se reproduisent. Mais l'objectif `sortie`
(type 11, J3-62) se **gagne sans sortir** : une branche coupée en travers du couloir donne la victoire au tic 0, le cœur
de départ au centre du disque (D1, majeur, § 5). J3-62 n'est donc pas reproduit, et sa ligne « passe » de criteres.md ne
tient pas. Cinq mineurs (m1 à m5) vont au directeur.

## 1. Suite, vérificateur, registres, CI

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Suite complète | `time nice -n 19 npm test` à fde843c | 1 807 essais, 1 801 passent, 6 échouent, 0 annulé, 0 sauté, 0 todo. Les six sont la dette nommée : n° 390 et 391 (coupe de tronc contournée, vraie boucle), 499 (exploration clairsemée), 501 et 502 (famines du tiers lointain, 5 et 20 graines), 1710 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun intermittent R2. 14 min 08 s de mur, 38 min 08 s de processeur (+ 1 min 34 s système) | tenu |
| Essais du lot | `nice -n 19 node --test --test-concurrency=1` sur les sept fichiers du lot | 44 essais, 44 passent (lieux-acte2 7, sel-habituation 7, laborantin-acte2 4, objectifs-acte2 8, deplacer-coeur 6, campagne-acte2 7, verifier-recalages 5), 24 s | tenu |
| Allocation du tic | `nice -n 19 node --test --test-name-pattern="^allocations" tests/tic.test.mjs`, trois fois à fde843c, une fois à ed1f04e | fde843c : 3 sur 3 passent. ed1f04e : échoue, « partie graine 1 : 314952 octets pour 180 événements (seuil 34384) » ; le diagnostic du rapport (§ 4) se reproduit | tenu |
| Vérificateur | `nice -n 19 npm run verifier` | « 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « recalages : 0 lieu livré, 0 clé changée, toutes inscrites » ; « 199 fichiers, syntaxe correcte » ; code 0 | tenu |
| Registre des tâches | `node tools/verif-j3.mjs --taches` (avant ma ligne) | ok, 0 violation ; attentes P0-2 et L1-1 (« aucune contre-épreuve inscrite ») | tenu |
| Registre des critères | `node tools/verif-j3.mjs --registre --cahier <cahier du J3>` ; `node --test tests/criteres-j3.test.mjs tests/verif-j3.test.mjs` | ok, 114 critères (8 passe, 8 en cours, 98 à faire) ; 30 essais, 30 passent | tenu (forme) ; J3-62 « passe » ne tient pas (D1) |
| CI de fde843c | `gh api repos/…/actions/runs?branch=j3` ; `…/runs/<id>/jobs` ; `…/jobs/<id>/logs` | runs 48993611698 (pull_request, tâche 150693563163) et 48993605711 (push, tâche 150693546112), tâche « verifier » : chacun 1 807 essais, 1 801 passent, 6 échouent (les mêmes n° 390, 391, 499, 501, 502, 1710), 0 annulé, 0 sauté ; « recalages : 0 lieu livré … » ; « 199 fichiers, syntaxe correcte » | tenu |
| Aucun run d'essais | même liste | seuls des runs « Vérification » depuis 1c92e09 ; rien sur essais/** ni batteries/** | tenu |

## 2. Essai d'abord, puis code

Chaque commit d'essais rejoué seul dans /tmp/contre-l1-hist (`git checkout --detach <c>`, puis
`nice -n 19 node --test --test-concurrency=1 <essais>`) :

| Commit d'essai | Essais | Constat | Code ensuite |
|---|---|---|---|
| 5c81855 | lieux-acte2 | 0 passe, 1 échec (le fichier ne se charge pas : `verifierLieu`, `LIEUX_ACTE_II` absents) | bfe2596 |
| 19c607f | sel-habituation, laborantin-acte2 | 0 passe, 11 échecs | 1a9b119 |
| 795c255 | objectifs-acte2 | 0 passe, 8 échecs | ed1f04e |
| 788e224 (après aabdafe) | deplacer-coeur | 1 passe, 5 échecs | 75dd39d |
| 7221ec1 | campagne-acte2 | 0 passe, 1 échec (`LIEUX_CAMPAGNE` absent) | 98a4651 |
| 12ba518 | verifier-recalages | 0 passe, 1 échec (outil absent) | 8fc3ac9 |
| 3fbeada | outils-diagnostic | 23 passent, 1 échec (la fumée de la sonde) | bfe7218 |

Chaque essai précède son code. Trois commits de code touchent aussi des essais (m4) : 1a9b119 (sel-habituation point 3,
trame-j2), ed1f04e (trame-format, trame-j2), 98a4651 (campagne-acte2) ; chaque forme d'avant est citée.

## 3. Mutations

**De l'auteur** : `nice -n 19 node tools/sondes/mutations-l1.mjs /tmp/contre-l1-hist` à fde843c (59 s), une à la fois :
14 sur 14 prises, aux chiffres du rapport (S61a à S61e : 1, 1, 1, 2, 1 sur 11 ; O62a à O62e : 2, 1, 1, 2, 1 sur 8 ; D83a à
D83d : 1, 1, 2, 1 sur 6). O62b rejouée à bfe7218 (avant l'essai renforcé f96b157) : 0 sur 8, **survit**, comme l'écrit
le rapport.

**À moi**, dans /tmp/contre-l1-hist à fde843c (script dans mon carnet, hors dépôt), une à la fois :

| Id | Genre | Mutation | Résultat |
|---|---|---|---|
| C1 | signe | sel.js : l'oubli hors du sel, +0,02 au lieu de −0,02 | prise (1 sur 11 : J3-61 (2)) |
| C2 | signe | tuerCoeur : rang du cœur de départ +1 au lieu de −1 quand un cœur d'avant meurt | prise (1 sur 14 : J3-62 (3, 4)) |
| C3 | ordre | `suite` : tenus calculé avant de poser `debut` | prise (2 sur 8 : rive, poles) |
| C4 | ordre | avancerDeplacements : le prix pris avant de savoir si le pas se fait (case occupée) | **survit** (0 sur 6) : m3 |
| C5 | oubli d'état | tuerCoeur : le rang du cœur de départ ne suit plus | prise (1 sur 14) |
| C6 | oubli d'état | l'antibiotique ne finit jamais (`etat` non remis à 2) | prise (1 sur 11) |
| C7 | oubli d'état | revenu : `cumul0` non remis à la fin de ronde | prise (1 sur 8) |
| C8 | oubli d'état | retirerSelPose : un sel encore actif n'est pas reposé | **survit** (0 sur 11) : m1 |
| C9 | oubli d'état | campagne : habSel non porté | prise (2 sur 7) |
| C10 | oubli d'état | placerCoeur(−1) : le rang ne suit pas | survit (0 sur 14) ; sans portée : aucun appel de placerCoeur(−1) dans le tic (`grep -rn "placerCoeur(" src/`) |
| C11 | oubli | sel.js : la perte d'autodigestion n'entre pas aux Pertes de l'organisme | **survit** (0 sur 11) : m2 |
| C12 | oubli | sortie : un cœur de départ mort n'est pas une défaite | prise (1 sur 8) |
| C13 | ordre de lecture | sortie : lire `coeurs[0]` au lieu du cœur de départ | prise (1 sur 8) |

## 4. Le diff, ligne à ligne

- **Données de lieu** : aucun JSON de `src/logique/lieux/` ne change (`git diff --stat 1c92e09 fde843c`).
- **Essais** : aucun retiré, sauté ni renommé. Refontes, chacune avec sa forme d'avant citée : trame-j2 et trame-format
  (tables étendues aux codes du § 3.2, qui sont ceux du cahier : objectifs 7 à 12, causes 5 à 9 ; les genres d'annonce 3
  et 4 sont proposés au directeur) ; sel-habituation point 3 (fenêtre 59 → 600 tics, avec `nees.size > 0` exigé) ;
  deplacer-coeur point 8 (« dedans » x ≤ 9 → x < 30, avant le premier commit) ; campagne-acte2 (98a4651 : le Lichen
  attendu à 1, l'Humeur de Mer de sel reçue, ce qu'écrit le point 4 du cahier ; « jamais rencontrée » → null) ; etat
  (`champs.sel`, `champs.hab` exclus, sur le modèle des exclusions d'E1b). Aucun n'est affaibli au regard du cahier.
- **Règles** : le cœur de départ tenu par son rang (`org.etatJ2.coeurDepart`) et non par un drapeau du littéral, mesuré
  (4 échecs de journaux-j2) et porté au directeur ; le sel à deux bits ; la configuration du laborantin dans
  `etatJ2.interventions` ; les champs en attente refusés au chargement ; `deplacerCoeur` connu à l'acte ≥ 2 seulement.
  Portés au directeur (§ 6 de lot-l1.md), sauf deux (m3).
- **Lecture de l'état par l'écran** : aucune ; L1 ne touche ni `src/interface/` ni la trame au-delà des tables de codes.
- **Relevés** : les chiffres du rapport que j'ai rejoués se retrouvent (suite, mutations, allocation, vérificateur, CI).
- **D1** : `longueurSortie` (objectifs-acte2.js) rend 0 pour « le cœur est hors du disque » et pour « aucun chemin » ; le
  parcours passe par `ouverte()`, qui refuse d'entrer dans une case d'un organisme depuis une case vide (monde.js l. 214
  à 217). L'évaluation lit `l === 0` comme une victoire.

## 5. Défauts

**D1 (majeur) — `sortie` se gagne sans sortir.**
- Fichier : `src/logique/lieux/objectifs-acte2.js` (`longueurSortie`, `evaluerActeII`, cas `sortie`).
- Constat : le cœur de départ reste en (52, 52), au centre du disque de rayon 20 (d² = 0 ≤ 400), et l'issue est
  `{"etat":"gagne","tic":0,"cause":"objectif"}` dès que la branche du couloir est coupée. Sans la coupe, l'issue reste
  `enCours`. C'est le cas du § 12 du modèle que J3-83 (8) met en scène (auto-coupe d'une branche sur un gisement dehors) :
  au Dédale, le défi se contourne par une coupe.
- Reproduction : `nice -n 19 node <carnet>/sonde-sortie.mjs /tmp/contre-l1` (dans mon carnet, hors dépôt) ; la maille
  d'Éveil à l'acte II, une salle (x 46 à 58, y 46 à 58), un couloir d'une case (y = 52, x 59 à 95), le reste en roche ;
  objectif `{ type: 'sortie', zone: { cx: 52, cy: 52, rayon: 20 } }` ; le corps étiré dans le couloir jusqu'à x = 90
  (`naitre`) ; `couper` de (64, 51) à (64, 53) ; on avance 40 tics. Avec `--sans-coupe`, l'issue reste `enCours`. Même
  issue avec un anneau de cellules du joueur détaché du corps (sans aucun mur), ou un anneau de murs autour du cœur.
- Attendu : victoire si et seulement si la cellule du cœur de départ est hors du disque (dx² + dy² > rayon², partie 4
  § 2.4) ; L de l'avancement mesuré « entre les murs », sans organisme qui bloque ; un chemin introuvable n'est jamais une
  victoire. Un essai neuf, vu échouer d'abord : une branche coupée en travers du couloir, le cœur dedans, `sortie` non
  gagné.

**m1 — deux sels qui se suivent : la repose n'a pas d'essai.** Au niveau 2, une annonce par ronde, chacune longue de
1 800 tics : le premier sel finit au tic 5 401, juste après la pose du second (tic 5 399 → 5 400), et `retirerSelPose`
efface tout le bit 1 puis repose les sels encore actifs. Le code est juste (sonde : au tic 5 401, premier disque 0,
second disque 2, matière exacte), mais la mutation C8 (repose ôtée) survit. Proposition : un essai de deux interventions 2
de suite.

**m2 — les Pertes de l'autodigestion sans essai.** Le cahier écrit « au brûlé, sur une ligne « Autodigestion » des
Pertes » ; L1 met la perte aux Pertes sans ligne propre (écart déclaré), et l'essai ne vérifie que le brûlé : la mutation
C11 (perte hors des Pertes de l'organisme) survit. Proposition : J3-61 (1) vérifie aussi `cumul.pertes`.

**m3 — deux choix non portés au directeur, dont un sans essai.** (a) Un autre cœur sur la case suivante fait attendre le
pas (écrit au § 1 de lot-l1.md, absent du § 6) ; le prix pris avant cette vérification survit (C4). (b) Au niveau ≥ 2,
le sel ou l'antibiotique **remplace** la lampe de la ronde (une seule annonce par ronde) ; le cahier numérote les
interventions par niveau sans le dire. Proposition : les inscrire au § 6, et un essai du pas attendu sans prix.

**m4 — essais modifiés dans des commits de code.** 1a9b119, ed1f04e et 98a4651 portent des refontes d'essais (formes
d'avant citées) au lieu d'un commit d'essai seul (§ 8.1 de la partie 5). Rien n'est affaibli ; c'est la méthode.

**m5 — un bloc du J2 se reconnaît à la seule longueur de la vue.** `lireBlocCampagneII` lit un bloc du J2 quand il reste
exactement 58 octets après le décalage ; le même bloc au début d'une vue de 74 octets est refusé (« version 0 du bloc de
l'acte II (1) », sonde `sonde-bloc.mjs`). Sans effet tant que le bloc n'est pas branché au conteneur (partie 5) ; à
trancher à ce branchement (une version lue avant la longueur).

## 6. Critères portés

| Critère | Ce que j'ai rejoué | Verdict |
|---|---|---|
| J3-60 (chargeur) | lieux-acte2 7 sur 7 ; vu échouer à 5c81855 ; points 1, 2, 4, 7 sur un lieu fabriqué ; aucun des six lieux (« en cours ») | tenu (part de L1) |
| J3-61 | sel-habituation 7 sur 7, laborantin-acte2 4 sur 4 ; vus échouer à 19c607f ; mutations (a) à (e) prises ; C1, C6 prises ; m1, m2 | tenu |
| J3-62 | objectifs-acte2 8 sur 8 ; vu échouer à 795c255 ; mutations (a) à (e) prises (b après f96b157) ; C2, C3, C5, C7, C12, C13 prises ; **D1** : `sortie` gagné sans sortir | **non reproduit** |
| J3-63 (squelette) | campagne-acte2 7 sur 7 ; vu échouer à 7221ec1 ; C9 prise ; bloc non branché (déclaré) ; m5 | tenu (part de L1) |
| J3-83 | deplacer-coeur 6 sur 6 ; vu échouer à 788e224 ; mutations (a) à (d) prises ; m3 | tenu |
| J3-84 | verifier-recalages 5 sur 5 ; vu échouer à 12ba518 ; `npm run verifier` : « 0 lieu livré, 0 clé changée, toutes inscrites » | tenu (outil) |
| Non-régression de l'acte I | suite complète : les six de la dette seulement, ici et en CI (runs 48993611698 et 48993605711) | tenu |

Au directeur : D1 à corriger (essai d'abord) avant A1, puis seconde contre-épreuve de J3-62 ; m1 à m5 ; la ligne J3-62
de criteres.md repasse à « en cours » tant que D1 reste.
