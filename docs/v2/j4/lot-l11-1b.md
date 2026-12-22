# Lot L11, tâche 1b : seconde moitié des règles du Noir (rapport)

Cahier du J4 : § 0.6 (décision 52 b, c, e), § 3.3 (champs 61 à 64), § 3.8.2 (le noir et les odeurs), J4-02, J4-16 (c).
Branche `j4`, partie de bb85fb5 (seconde contre-épreuve de L11-1a). Agent : agent du lot L11, tâche 1b.

**La tâche s'arrête après le point 3 de son ordre** (vue 6, pas de tache, odeurs au-delà, Traces des odeurs). Les points 4
à 7 (Œil, pioche de l'acte III, objectif 20, effets de l'état porté type) ne sont pas commencés : voir « Non fait ».

## 1. Commits

| Commit | Contenu |
|---|---|
| 60e51e1 | essai d'abord : décision 52 (c) (tests/j4-mineraux.test.mjs), champs 61 à 64 (tests/j4-trame.test.mjs), tailles de trame refondues à 91·N + 18 888 dans neuf fichiers d'essai (chaque forme d'avant citée) |
| 9e72a90 | code : transport.js (une ligne, décision 52 c), mineraux.js (en-tête au § 3.8.1, décision 52 b notée), trame-format.js (champs 61 à 64), trame-j4.js, lecteur-trame.js, docs/v2/trame.md |
| adf78ab | essai d'abord : tests/j4-noir.test.mjs (J4-02 a, b, c) |
| 0e7d58b | code : sol.js (rayon du lieu, tache vide), charger-actes34.js (vue, zonesCachees, chargerLieuActes34), charger.js (une ligne d'appel, LENTILLES), trame.js (une ligne) ; la tâche au registre |
| 7c4420a | essai d'abord : fumée de la sonde (tests/outils-diagnostic.test.mjs), en-têtes de mutation |
| 8a43cd1 | la sonde tools/sondes/mutations-l11-1b.mjs (M18 à M29) |
| f53f122 | ce rapport, le registre |
| le commit « v2 : L11-1b, essai refondu : recalcul des lignes à K = 3 (décision 52 c) » | tests/lignes.test.mjs : le recalcul du cœur suit la décision 52 (c) (forme d'avant citée), vu échouer en CI (§ 5) |

## 2. Fait

1. **Décision 52 (c)** : un cœur hors de V_M ne prélève pas de M. Dans transport.js, le puits du cœur pour k = 2 est
   multiplié par `T.facteurM[a]` (1 dans V_M, 0 hors) : une ligne, avec un commentaire qui cite la décision (règle 8).
   L'en-tête de mineraux.js suit le § 3.8.1 à la lettre (« consommation et croissance ») et cite sa forme d'avant.
   Essai : scène `sceneDisqueM({ graine: 1, D, calcite: false, acte: 3 })`, φ_M et réserve de M à 0,8 partout, 600 tics.
2. **Décision 52 (b)** : `etatJ2.natures` est dans l'état déclaré. C'était déjà porté au lot 1a (tests/etat.test.mjs
   l'exige, corps.js le pose par gisement) ; ce lot ne fait que le noter dans l'en-tête de mineraux.js.
3. **Décision 52 (e) et § 3.3** : champs 61 `marquesJ4` (Uint8 × N), 62 `spores` (Int32 × 32 × 7), 63 `economieJ4`
   (Float32 × 12), 64 `gisementsJ4` (Int32 × 32 × 4). La trame fait **91·N + 18 888 octets** (1 003 144 à Éveil,
   1 201 524 à 114 × 114). Champ 61 : bits 4 à 7 = min(15, round(15·odeur)) à chaque cellule, bits 0 à 3 à 0. Champ 64 :
   nature, round(10·odorat), extractible (1 tant que non épuisé), plafond (round(6 000 × 2/60) = 200 pour une calcite,
   0 sinon) ; ligne vide −1, 0, 0, 0. Champs 62 et 63 : zéros réservés. docs/v2/trame.md porte les quatre lignes, relues
   par tests/trame-format.test.mjs.
4. **J4-02 (a), la vue** : le lieu donne `vue` (entier de 1 à 12) ; `monde.rayonRevelation` = 5 × vue, posé par
   `chargerLieuActes34` (charger-actes34.js) avant les gisements et la goutte ; sans `vue`, RAYON_REVELATION (60), posé à
   l'installation de la révélation. `revelerDial` et `revelerDijkstra` lisent le rayon du monde.
5. **J4-02 (b), pas de tache** : au Noir et dans `zonesCachees`, `tache()` rend une tache vide (centre −1, rayon 0,
   classe −1) ; trame.js ne publie pas de ligne pour une tache vide (une ligne). Les deux estimateurs de rivale
   (rivale.js, estimateurs.js) écartent déjà une tache de centre < 1.
6. **J4-02 (c), odeurs au-delà** : le champ 61 porte l'odeur de toutes les cellules, révélées ou non ; au Noir, plus de 100
   cellules non révélées portent une odeur (graines 1 à 3).
7. **Traces des odeurs** : la lentille `tracesOdeurs` est connue de LENTILLES (le lieu peut la nommer). Son rendu est à
   l'écran (étape 5 du lot, src/interface/lentilles-j4.js, § 3.5 « P5 pour le rendu ») ; ses données sont le champ 61.
8. **Sonde** tools/sondes/mutations-l11-1b.mjs (M18 à M29), sa fumée dans tests/outils-diagnostic.test.mjs ; la tâche au
   registre docs/v2/j4/taches.md.

## 3. Non fait (arrêt propre)

La tâche s'arrête avant le point 4. Raison : la taille. L'Œil touche sites-organe.js, un fichier chaud de l'acte II
(VOCATIONS, NOMS_VOCATIONS, SCORE_DE_VOCATION, ELIGIBLES ; règle 8 : des appels d'une ligne seulement), demande un score
neuf ρ_ev (scores-j4.js), une éligibilité par classe (eligibles-j4.js), revelerCone (organes/oeil.js) à l'étape 10 du
tic, fu × 1,5, le fait 24, l'événement 100 et ses essais J4-35 (a) à (e), dont (e) sur Le noir, qui n'existe pas avant
l'étape 2. Avec la pioche de l'acte III, l'objectif 20 et le porté, c'est plus que ce qui tient dans cette tâche avec
ses essais d'abord, sa sonde et sa contre-épreuve.

Restent, dans l'ordre de la tâche :
- point 4 : Œil (vocation 7, ρ_ev, éligibilité par classe, cône de 25 cellules par `revelerCone`, fu × 1,5, fait 24,
  événement `oeilRevele` 100) ; J4-35 ; J4-47 pour l'Œil ;
- point 5 : pioche de l'acte III (J4-41 a), FAIT_MAX à 25, AMBITIONS_RESERVE avec 9 et 10. J3-57 n'est pas livré sur
  `j4` (aucun fichier d'ambition sous src/logique/evolution/, relu par `ls src/logique/evolution/`) : 9 et 10 n'entreront
  que par leurs numéros et leurs faits ;
- point 6 : objectif 20 `revele` (6 gisements sur 8 révélés et les 2 calcites reliées) et sa ligne d'objectif ;
- point 7 : effets de l'état porté type (jetons, trésor apporté, habSel) lus dans le porté, sans le geste des héritages.

## 4. Écarts et lectures

- **E1, le Noir reconnu par `vue`.** Le cahier dit « aucune tache au Noir » sans dire comment le code reconnaît le Noir.
  Lecture : un lieu qui donne `vue` n'a pas de taches (`monde.sansTaches`), puisque seul Le noir donne `vue` (§ 4.2 :
  « `vue` : 6 au Noir ; absent ailleurs ») ; Le Léviathan et le Grand bac ne la donnent pas. Au directeur (A1).
- **E2, la forme de `zonesCachees`.** Le cahier nomme la clé (« nom du code à 61ab479 ») sans sa forme ; tous les lieux
  portent `[]` et aucun code ne la lisait (`grep -rn zonesCachees src/` : seulement des `zonesCachees: []`). Lecture :
  des rectangles `{ x0, y0, x1, y1 }`, bornes comprises (la forme des rectangles de murs), un gisement sans tache quand
  son centre y est. Au directeur (A2).
- **E3, la borne de `vue`.** Le cahier donne 6 et le défaut 12 ; ce lot admet un entier de 1 à 12 (VUE_MAX = 12, le rayon
  par défaut) et refuse 0, 13, −1, une chaîne, null. Au directeur (A3).
- **E4, J4-72 (a) au rouge.** Voir A4 : le registre ne tient plus dès qu'une tâche suit L11-1a.
- **E5, le registre et la règle 8.** chargerLieu gagne une ligne (`if (relevesActes34(d)) chargerLieuActes34(monde, d);`),
  trame.js une ligne, transport.js une ligne modifiée ; sol.js gagne la lecture du rayon (consigne du § 3.8.2 : « la
  seule retouche de sol.js ») et la tache vide (consigne « `tache()` rend vide »). Deux retouches de sol.js au lieu
  d'une : le § 3.8.2 demande les deux sans dire où mettre la seconde.

## 5. Mesures (toutes sous charge : la file j3 lance sa suite en même temps sur les 4 cœurs)

| Quoi | Valeur | Commande |
|---|---|---|
| essai 52 (c), avant le code | « D = 50 : le cœur, hors de V_M, a mis 0.030099009900990126 M au trésor » (témoin D = 200 : 0.15002373940632785) | `nice -n 19 node --test tests/j4-mineraux.test.mjs` |
| essai 52 (c), après le code | trésor de M au plus 0 à D = 50, 0.15002373940632785 à D = 200 | idem |
| essais d'abord du premier commit, sans le code | 8 échecs sur 45 | `nice -n 19 node --test --test-concurrency=2 tests/j4-mineraux.test.mjs tests/j4-trame.test.mjs tests/trame-j2.test.mjs tests/lecteur-trame.test.mjs tests/autodigestion-acte2.test.mjs` (code mis de côté par `git stash push -- src/ docs/`) |
| essais de taille, après le code | 134 réussis sur 134 | `nice -n 19 node --test --test-concurrency=2 tests/partie.test.mjs tests/ui-u1.test.mjs tests/perf-j2.test.mjs tests/lecteur-trame.test.mjs tests/trame-j2.test.mjs tests/trame.test.mjs tests/trame-acte2-i2.test.mjs tests/autodigestion-acte2.test.mjs tests/trame-j3.test.mjs tests/trame-format.test.mjs tests/lecteur-trame-acte2.test.mjs tests/j4-plages.test.mjs tests/frontiere.test.mjs` (133 + partie.test.mjs, 13 sur 13, après la refonte de sa ligne 63) |
| J4-02, avant le code | 6 échecs sur 7 (« rayonRevelation = 5 × vue : undefined !== 30 » ; Dijkstra : cellule la plus lointaine à 12,37 cellules à vue 6) | `nice -n 19 node --test tests/j4-noir.test.mjs` |
| J4-02, après le code | 7 sur 7 | idem |
| essais touchés et nommés, après le code de J4-02 | 196 réussis, 1 échec : J4-72 (a) (A4) | `nice -n 19 node --test --test-concurrency=2 tests/depart-simule.test.mjs tests/donnees-lieux.test.mjs tests/estimateurs.test.mjs tests/etat.test.mjs tests/formes-etat.test.mjs tests/j4-*.test.mjs tests/lieu.test.mjs tests/lieux-acte2.test.mjs tests/penombre.test.mjs tests/sauvegarde.test.mjs tests/trame.test.mjs tests/rivales-instantane.test.mjs tests/frontiere.test.mjs` |
| fumée des sondes 1a et 1b | 3 sur 3 | `nice -n 19 node --test --test-name-pattern=mutations-l11-1 tests/outils-diagnostic.test.mjs` |
| sonde, motifs | M18 à M29 trouvés une fois, textes mutés lisibles, code 0 ; la sonde 1a garde ses 17 motifs (code 0) | `node tools/sondes/mutations-l11-1b.mjs . --verifier` ; `node tools/sondes/mutations-l11-1a.mjs . --verifier` |
| sonde, mutations | voir § 6 | `nice -n 19 node tools/sondes/mutations-l11-1b.mjs /home/user/l11b-copie` (copie jetable `git worktree add --detach` à 8a43cd1) |
| CI de 9e72a90 (run 50547884860, job 155970117349) | 2 579 essais, 2 571 passent, 8 échecs : les six de la dette (526, 527, 646, 648, 649, 2384), J4-72 (a) (A4) et « J1-04a : 600 s, 3 organismes, K = 3 » de tests/lignes.test.mjs (« tic 0, org 1, k 2 : prélèvement des cœurs (cumul.coeur) compté 0, recalculé 0.3960975609756099 ») : le recalcul indépendant des lignes ne savait pas la décision 52 (c) ; refondu (le cœur hors de V_M sans puits de M, forme d'avant citée), le fichier passe, 6 sur 6 | `gh api repos/drake-calahan/plasmode/actions/jobs/155970117349/logs` ; `nice -n 19 node --test tests/lignes.test.mjs` |
| CI de ff20307 (run 50550954328, job 155979769904 ; tête de la tâche avant ce dernier commit de rapport) | 2 587 essais, 2 580 passent, 7 échecs : les six de la dette nommée (526, 527, 646, 648, 649, 2392 « trésor : à deux nutriments … base de non-régression prise à 05807ab ») et J4-72 (a) (A4) ; aucun intermittent R2 | `gh api repos/drake-calahan/plasmode/actions/runs/50550954328/jobs` puis `gh api repos/drake-calahan/plasmode/actions/jobs/155979769904/logs` |
| codes du J4 | ok, aucun refus | `node tools/verif-j4.mjs --codes` |
| vérificateur | 237 fichiers, syntaxe correcte, code 0 (8,2 s) | `nice -n 19 npm run verifier` |
| registre | violation « contre-épreuve » de L11-1a (A4) ; L11-1b en attente de sa contre-épreuve | `node tools/verif-j4.mjs --taches` |

## 6. Mutations (tools/sondes/mutations-l11-1b.mjs)

Douze prises sur douze, code 0, de 22:35:25 à 22:35:48 UTC (23 s sous charge), une mutation à la fois dans la copie
jetable, chaque essai nommé en échec (1 échec sur 1 essai pour chacune) :

| Id | Mutation | Essai qui échoue |
|---|---|---|
| M18 | décision 52 (c) ôtée : le cœur hors de V_M prélève du M | J4-01 (c), décision 52 (c) |
| M19 | l'odeur du champ 61 aux bits 0 à 3 | J4-16 (c), champs 61 à 64 |
| M20 | un gisement épuisé dit extractible au champ 64 | J4-16 (c), champs 61 à 64 |
| M21 | le plafond de la calcite absent du champ 64 | J4-16 (c), champs 61 à 64 |
| M22 | revelerDial lit la constante RAYON_REVELATION | J4-02 (a) : vue 6, la cellule à distance de Dial 30 |
| M23 | revelerDijkstra lit la constante RAYON_REVELATION | J4-02 (a) : à bruitLongueur 0,15 (Dijkstra) |
| M24 | des taches au Noir (sansTaches ignoré) | J4-02 (b) : au Noir |
| M25 | les zones cachées ignorées par tache() | J4-02 (b) : dans zonesCachees |
| M26 | une tache vide publiée au champ 8 | J4-02 (b) : au Noir |
| M27 | le rayon du lieu non posé par le chargeur | J4-02 (a) : vue 6 |
| M28 | la borne haute de vue ôtée | J4-02 : verifierLieu |
| M29 | tracesOdeurs retirée de LENTILLES | J4-02 : verifierLieu |

## 7. Au directeur

- **A1 (E1).** Proposition : garder « un lieu qui donne `vue` n'a pas de taches », ou ajouter une clé explicite
  (`taches: false`) au lieu du Noir à l'étape 2. Mesure : M24 (le drapeau ignoré) est prise par J4-02 (b).
- **A2 (E2).** Proposition : adopter des rectangles `{ x0, y0, x1, y1 }`, bornes comprises, centre du gisement dedans.
  Aucun lieu n'en porte aujourd'hui ; M25 est prise par J4-02 (b).
- **A3 (E3).** Proposition : `vue` de 1 à 12. M28 est prise.
- **A4 (E4), tranché par le directeur pendant la tâche** (ea48964, « la décision 52 inscrite comme contre-épreuve
  tranchée de L11-1a », reçu par `git fetch` au moment de pousser ce rapport) : après lui, `node tools/verif-j4.mjs
  --taches` rend `ok: true` (L11-1b en attente de sa contre-épreuve) et J4-72 de tests/j4-pilotage.test.mjs passe, 8 sur 8
  (`nice -n 19 node --test --test-name-pattern=J4-72 tests/j4-pilotage.test.mjs`). Ce qui suit est l'état d'avant.
  Ancien texte : La décision 52 accepte L11-1a, mais le registre n'a que ses
  deux contre-épreuves « non tenu » ; verif-j3 (`verifierTaches`, l. 365 à 374) exige une contre-épreuve `tenu` dès qu'une
  tâche suit, et sa table d'exceptions ne lit que des violations qui portent un commit (celle-ci n'en porte pas). Dès le
  premier commit de L11-1b, `node tools/verif-j4.mjs --taches` rend `ok: false` (sans la ligne de L11-1b au registre :
  trois « commit hors tâche » ; avec elle : « contre-épreuve » de L11-1a) et J4-72 (a) de tests/j4-pilotage.test.mjs
  échoue, en plus des six de la dette. Ce lot n'écrit pas de verdict à la place d'un contre-épreuveur ni du directeur.
  Propositions : (a) une ligne `contre-épreuve | L11 | L11-1a | directeur (décision 52, § 0.6)` au verdict « tenu
  (accepté par le directeur, décision 52) », sur un commit du directeur ; ou (b) une exception de verif-j4 pour une
  tâche acceptée par décision, avec sa décision.
- **A5, la suite de la tâche.** Les points 4 à 7 restent (§ 3). Proposition : une tâche 1c pour l'Œil seul (le plus
  lourd, fichier chaud), puis 1d pour la pioche, l'objectif 20 et le porté.

## 8. Corrections après contre-épreuve (docs/v2/j4/contre-l11-1b.md)

Même agent que la tâche (agent du lot L11, tâche 1b). Copie jetable pour les mutations : `git worktree add --detach
/home/user/corr-l11-1b-mut 929a589` (tête de `j4` à l'ouverture), puis mise à ce2b708 ; rendue propre après chaque
mutation (`git status --short` vide), retirée à la fin. Toutes les mesures sous charge (la file j3 tournait ; charge d'une
minute de 1,4 à 4,6 par `uptime`), sous `nice -n 19`, au plus deux processus lourds. Cadence de la décision 53.

### 8.1 Commits

| Commit | Contenu |
|---|---|
| e6428d2 | essai d'abord, tests/j4-noir.test.mjs seul : trois essais neufs, aucun touché. À ce commit, `nice -n 19 node --test --test-concurrency=1 tests/j4-noir.test.mjs` donne `# tests 10`, `# pass 9`, `# fail 1` : `not ok 8 - J4-02 (b) : tacheCachee (charger-actes34.js) …` (l'export n'existe pas) |
| ce2b708 | code : charger-actes34.js (`tacheCachee`), sol.js (le jugement ôté, une ligne d'appel), la sonde (M24 et M25 sur `tacheCachee`, formes d'avant citées) ; aucun fichier de tests/ |
| le commit « v2 : L11-1b, corrections après contre-épreuve, rapport et registre » | ce paragraphe et la ligne L11-1b du registre |

### 8.2 Défauts

| Défaut | Rejoué | Verdict | Ce qui est fait |
|---|---|---|---|
| D1 (majeur) | `git diff --numstat bb85fb5 611e044 -- src/logique/sol.js src/logique/trame.js` : `21 6` et `1 0` | réel ; réduit dans le code, le reste au directeur (§ 8.4, P1) | la voie « à défaut » de la contre-épreuve : `dansZoneCachee` et la condition du Noir partent dans `tacheCachee(monde, x, y)` de src/logique/lieux/charger-actes34.js, fichier neuf du J4 déjà nommé au cahier (§ 4.2 : « Un fichier neuf src/logique/lieux/charger-actes34.js ») ; tache() n'en garde qu'une ligne d'appel, la ligne `const f = G[numero], r = …` de bb85fb5 rendue telle quelle. Après : `git diff --numstat bb85fb5 ce2b708 -- src/logique/sol.js src/logique/trame.js` donne `8 5` et `1 0` |
| m1 (mineur) | X4 (bornes exclues de `dansZoneCachee`) à 929a589 : `# tests 7`, `# pass 7`, `# fail 0` | réel ; corrigé par un essai | « J4-02 (b) : un gisement dont le centre est sur une borne d'une zone cachée n'a pas de tache ; à une cellule de la borne, il la garde (graines 1 à 3) » (gisement 4 en (10, 52), sur le coin haut de { 5, 45, 10, 52 } et le coin bas de { 10, 52, 15, 60 } ; à une cellule de { 5, 45, 9, 60 } et de { 5, 53, 15, 60 }) et les bornes de `tacheCachee` dans l'essai unitaire. Sous X4 à 929a589 avec l'essai : `# tests 10`, `# pass 8`, `# fail 2` (`not ok 8` tacheCachee, `not ok 9` centre sur une borne). La règle « bornes comprises » reste la lecture A2, au directeur |
| m2 (mineur) | X5 (la ligne neuve de `relevesActes34` ôtée) à 929a589 : `# tests 22`, `# pass 22`, `# fail 0` (j4-noir et j4-mineraux) | réel ; corrigé par un essai | « J4-02 : un lieu de l'acte I ou II qui donne vue ou des zones cachées relève du chargeur du J4 ; zonesCachees: [] non » : Éveil (`zonesCachees: []`) ne relève pas ; aux actes I et II, `vue: 6` ou une zone y envoient (vue 13 refusée par « lieu : vue », rectangle renversé par « lieu : zone cachée ») ; la vue est posée (rayon 30) et la tache vide, graines 1 à 3. Sous X5 : `# tests 10`, `# pass 8`, `# fail 2` (`not ok 10 … acte 1, vue 6`, et `not ok 8`, l'export encore absent à ce commit). L'essai fixe la conduite codée ; l'autre voie (réserver `vue` aux actes III et IV) est une règle au directeur (§ 8.4, P3) |
| m3 (mineur) | `git show --stat 8fa35fd` : tests/lignes.test.mjs (+3 −1) et ce rapport ; `gh api repos/drake-calahan/plasmode/actions/jobs/155970117349/logs` : `not ok 1253 - J1-04a : 600 s, 3 organismes, K = 3 …`, `# tests 2579`, `# fail 8` | réel ; non rattrapable | l'ordre des commits est l'historique poussé de `j4` : remettre la refonte dans 60e51e1 demande de réécrire 60e51e1..611e044 et un push forcé sur `j4`, interdit (règles de travail du J4 : « jamais de push forcé sur j4 »). La refonte reste citée et non affaiblie (forme d'avant « à 9e72a90, l. 250 »). Proposition au directeur (P4) : inscrire 8fa35fd à EXCEPTIONS_TACHES_J4 sous « essai refondu après le code », comme les entrées 8e19753 et 5faa212 de la décision 139 (f) du J3, pour que la trace soit écrite |
| m4 (mineur) | ligne L11-1b de docs/v2/j4/taches.md : « 8fa35fd (… puis le commit « v2 : L11-1b, registre ») » ; `git log --oneline bb85fb5..611e044` : ff20307 puis 611e044 après 8fa35fd | réel ; corrigé | la colonne nomme désormais ff20307 et 611e044, puis les commits de ces corrections ; dernier commit ce2b708 (le dernier qui touche hors de docs/, celui que `verifierTaches` lit) ; la forme d'avant est citée dans la cellule. `node tools/verif-j4.mjs --taches` : `"ok": true`, `"violations": []`, attente « L11-1b » (sa seconde contre-épreuve) |

### 8.3 Mesures

| Quoi | Valeur | Commande |
|---|---|---|
| J4-02 après le code | 10 sur 10 | `nice -n 19 node --test --test-concurrency=1 tests/j4-noir.test.mjs` |
| essais touchés (trame, frontière, minéraux) | `# tests 94`, `# pass 94`, `# fail 0` | `nice -n 19 node --test --test-concurrency=2 tests/j4-noir.test.mjs tests/j4-mineraux.test.mjs tests/j4-trame.test.mjs tests/frontiere.test.mjs tests/trame.test.mjs tests/trame-j2.test.mjs tests/trame-j3.test.mjs tests/trame-acte2-i2.test.mjs tests/lecteur-trame.test.mjs tests/lecteur-trame-acte2.test.mjs` |
| essais nommés qui lisent tache() ou sol.js | `# tests 217`, `# pass 216`, `# fail 1` : J4-72 (a), avant l'inscription au registre (« commit hors tâche » e6428d2) ; 6 min 38 s sous charge | `nice -n 19 node --test --test-concurrency=2 tests/penombre.test.mjs tests/sol.test.mjs tests/estimateurs.test.mjs tests/rivale.test.mjs tests/etat.test.mjs tests/donnees-lieux.test.mjs tests/expert.test.mjs tests/j4-pilotage.test.mjs tests/outils-diagnostic.test.mjs` |
| J4-72 et fumées des sondes 1a et 1b, après le registre | `# tests 11`, `# pass 11`, `# fail 0` | `nice -n 19 node --test --test-name-pattern='mutations-l11-1\|J4-72' tests/outils-diagnostic.test.mjs tests/j4-pilotage.test.mjs` |
| sonde à ce2b708 | M18 à M29 : 12 prises sur 12 (1 échec sur 1 chacune), code 0 ; M24 et M25 visent `tacheCachee` | `nice -n 19 node tools/sondes/mutations-l11-1b.mjs /home/user/corr-l11-1b-mut` |
| fusion d'essai de j3 (36f924a) | `git merge-tree --write-tree --name-only ce2b708 j3` : deux conflits, src/logique/organes/sites-organe.js et tests/outils-diagnostic.test.mjs, les mêmes qu'à 929a589 ; aucun dans sol.js, trame.js ni charger-actes34.js (j3 a touché trame.js d'une ligne depuis 61ab479 : `git diff --numstat 61ab479 j3 -- src/logique/trame.js` donne `1 1`, sans conflit) | idem |
| codes, vérificateur | `{"ok":true,"refus":[]…}` ; « vérification : 237 fichiers, syntaxe correcte » | `node tools/verif-j4.mjs --codes` ; `nice -n 19 npm run verifier` |

La suite complète se lit dans la CI de la poussée (décision 53) : § 8.5.

### 8.4 Au directeur

- **P1 (D1), ce qui reste hors des « deux lectures » du § 3.5.1.** sol.js, depuis bb85fb5 (`git diff bb85fb5 ce2b708 --
  src/logique/sol.js`) : les deux lectures permises (`revelerDial`, `relacherR`) ; un import de `tacheCachee` (précédent :
  les imports de transport.js et veines.js acceptés par 52 a) ; une ligne de défaut dans `installerRevelation` (le § 3.8.2
  veut « 12 par défaut », et J4-02 (a) exige `monde.rayonRevelation === RAYON_REVELATION` sans `vue`) ; une ligne d'appel
  dans `tache()` (le § 3.8.2 veut « `tache()` rend vide ») ; une ligne de commentaire de `revelerAutour`. trame.js : une
  ligne (`if (sortieTache.rayon === 0) continue;`), sans quoi une ligne de tache vide est publiée au champ 8 (M26 prise).
  Ces lignes ne peuvent pas tomber à zéro sans contredire le § 3.8.2 : le cahier se contredit, ce qui demande une
  décision. **Proposition** : les accepter sur le modèle de 52 (a) (minimales ; la fusion d'essai de j3 n'y montre aucun
  conflit, § 8.3) et dire au § 3.5.1 « sol.js : deux lectures, le défaut du rayon et un appel de `tacheCachee` ; trame.js :
  une ligne ».
- **P2, lectures A1 à A3** (§ 7) : inchangées ; m1 éprouve désormais A2, m2 la portée de `vue`.
- **P3 (m2), la portée de `vue`.** L'essai neuf fixe la conduite codée (un lieu des actes I ou II qui donne `vue` ou une
  zone cachée relève du chargeur du J4). Si le directeur réserve `vue` et `zonesCachees` non vides aux actes III et IV,
  l'essai est refondu (forme d'avant citée) et `relevesActes34` les refuse avant l'acte III.
- **P4 (m3).** Inscrire 8fa35fd à EXCEPTIONS_TACHES_J4, règle « essai refondu après le code », décision à nommer
  (précédent : 139 f du J3).
- **P5** (P4 de la contre-épreuve) : les points 4 à 7 restent hors de cette correction ; proposition A5 inchangée (1c
  pour l'Œil, 1d pour le reste).

### 8.5 Suite complète en CI

Run « Vérification » de la poussée de e8ca23b, événement `push` : run 50558698604, job 156004006429, de 00:20:24 à
00:41:12 UTC (21 min). Lu par `gh api repos/drake-calahan/plasmode/actions/runs/50558698604/jobs` puis `gh api
repos/drake-calahan/plasmode/actions/jobs/156004006429/logs` ; le journal dit `git log -1 --format=%H` →
`e8ca23baf9e3fa8264015b488cafe3700a3b93fb`. `# tests 2590`, `# pass 2584`, `# fail 6`, `# cancelled 0` ; les six `not ok`
sont 526 et 527 (coupe de tronc contournée, vraie boucle), 646 (exploration clairsemée), 648 et 649 (les deux famines du
tiers lointain), 2395 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »), soit les six de la dette
nommée ; aucun intermittent R2 ; J4-72 (a) passe. Le commit qui porte ce paragraphe ne touche que docs/.
