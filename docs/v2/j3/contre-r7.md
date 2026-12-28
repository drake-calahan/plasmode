# Contre-épreuve de la tâche R7 du J3 (R7-1)

**Tâche éprouvée.** Le lot R7, le Tribut et le Pacte (J3-29), avec la décision 104 (e) (J3-21 (5) rejoué sous un Pacte
signé par Traiter), la décision 110 m4 (la réserve du jeton du gué tombe sous Pacte) et n1 de contre-r6-b.md. Rapport de
l'auteur : lot-r7.md. Commits, dans l'ordre (`git log --oneline 666ec4f..df0687b`) :
- 4711ead, registre (ligne R7 de budget.md, projection) ;
- e84cf88, essais seuls ; `git diff --stat 4711ead e84cf88 -- src tools` ne rend rien ;
- 76f4c05, code (`src/logique` : troc.js, commandes.js, coupe.js, regles.js, contact.js, traiter.js, rivales/rivale.js,
  rivales/lichen.js, corps.js, trame-format.js, trame.js ; tools/arene-acte2.mjs ; tools/sondes/mutations-r7.mjs ;
  modele.md, trame.md) ;
- 16747c4, un essai seul (`tests/traiter.test.mjs`), écrit après le code contre la mutation C2 qui survivait ;
- 81970e0, outil (mutations-r7 : C2 joue aussi traiter.test.mjs) ;
- df0687b, rapport et registres.

Les six messages finissent par les deux lignes demandées.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de R7.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-r7, à df0687b : la copie propre (npm test, verifier, registres, sondes de l'auteur) ;
- /tmp/r7-avant, à e84cf88 : les essais du lot sur le code d'avant ;
- /tmp/r7-mut, à df0687b : la copie jetable des mutations, une à la fois. `git status --short` y est vide après chaque
  série.

Mes outils restent au bloc-notes de la session, dossier `cr7/` : `mes-mutations.mjs` (S1, O1, E1, E2, P1, C2S) et
`sonde-apres-pacte.mjs` (le contact après la rupture et après la fin, l'instantané sous Pacte). Toute durée est prise au
conteneur, **sous charge** (4 cœurs partagés), sous `nice -n 19`, au plus deux processus lourds à la fois.

## 1. Ordre essai, puis code

| Vérification | Commande | Résultat |
|---|---|---|
| e84cf88 ne touche que `tests/` | `git show --stat e84cf88` ; `git diff --stat 4711ead e84cf88 -- src tools` | 10 fichiers de `tests/` ; rien sous `src/` ni `tools/` |
| les essais échouent sans le code | à e84cf88 : `nice -n 19 node --test --test-concurrency=2` sur tribut-pacte, lichen, troc, troc-propose, commandes, trame-format, trame-j2, trame-rivales, arene-acte2, outils-diagnostic | `# tests 171`, `# pass 151`, `# fail 20` ; 3 min 21 s murales, sous charge |
| les 20 échecs | même relevé | les 12 de tribut-pacte (1 à 12, chacun en échec, aucun échec de chargement du fichier) ; lichen « J3-21 (5) sous un Pacte signé par Traiter » et « J3-21 (gué, décision 110 m4) » ; la fumée de mutations-r7 ; les refontes commandes (raisons), trame-format, trame-j2, trame-rivales (décision 116 d), arene-acte2 A1 (8) |
| l'essai après le code | `git show --stat 16747c4` | `tests/traiter.test.mjs` seul, 16 lignes ajoutées |
| C2 survivait sans lui | ma mutation C2S (le motif C2, essais : tribut-pacte seul) | 0 échec sur 12 : C2 survit, comme le dit lot-r7.md § 5.1 |
| C2 est prise avec lui | mutations-r7 C2 (tribut-pacte et traiter) | 1 échec sur 25, l'essai de 16747c4 |

Les deux essais n1 (cas E et F) passent à e84cf88 : le code de R6 est déjà juste, l'auteur le dit (§ 1.2). Ils sont pris
par X6 et X8 (§ 3). L'essai de 16747c4 vient après le code ; c'est déclaré, comme 21d426d au lot R6.

Refontes lues une à une. Chacune cite sa forme d'avant, et aucune n'affaiblit son essai :
- A1 (8) prend `fusionner` comme notion sans commande, au lieu de `pacte`, qui a maintenant ses commandes. Deux lignes
  s'ajoutent pour tribut et pacte ;
- trame-rivales : `l[1] === 0` devient `l[1] === lichen.etatJ2.pacte.fin` et `l[1] === −1`, une assertion plus stricte ;
- trame-format et trame-j2 : les tables s'allongent (44 à 46, 28, causes 7 et 8), sans rien retirer ;
- commandes : la raison 28 s'ajoute à la table.

Aucun essai n'est sauté, renommé ni retiré.

## 2. Les critères, rejoués

| Critère | Ce que j'ai rejoué | Verdict |
|---|---|---|
| J3-29 (1) Tribut | tribut-pacte (1) et deux (1) suite passent dans la suite complète ; B1 à B8 prises ; à moi : S1 (signe) prise, P1 (plafond infini) prise | tenu |
| J3-29 (2) Pacte +4 / +5, 9 000 tics | (2) et (2) suite passent ; K1 à K4 prises ; à moi : O1 (ordre des refus) prise | tenu |
| J3-29 (3) sous Pacte | (3), deux (3) suite et traiter.test.mjs passent ; N1 à N5, C1, C2 prises ; à moi : E2 (paire sautée dans un seul sens) prise. Ma sonde : sous Pacte, 0 perte de la paire en 525 tics de contact (rupture au tic 600) et en 600 tics de contact (tics 8 400 à 9 000) | tenu |
| J3-29 (4) rupture | (4) et (4) suite passent ; K6 à K11 prises. Ma sonde : la Morsure publie `pacteRompu`, `sousPacte` rend faux | tenu |
| J3-29 (5) matière exacte | (5) passe ; B5 prise ; S1 la fait échouer aussi | tenu |
| 104 (e) | lichen « J3-21 (5) sous un Pacte signé par Traiter », graines 1 à 10, passe ; N6 prise | tenu |
| 110 m4 | lichen « J3-21 (gué, décision 110 m4) » passe ; G1 prise | tenu |
| décision 90 e (arène) | A1 (8) passe ; A1 prise | tenu |
| sonde et fumée (78 f, 86 j) | `mutations-r7.mjs --verifier --json` : 34 lignes, code 0 ; la fumée passe dans la suite | tenu |

Lettre du cahier, vérifiée au texte :
- partie 2 § 3.4 et § 3.5 : Humeur + floor(v·x/20), v lu avant le don ; plafond partagé (`donsRonde`) ; débordement
  refusé « Troc refusé » ; raison 32 ; Pacte à +5, 9 000 tics ; candidats Morsure et coupe retirés, aucun Appel sur un
  gisement où le joueur a une cellule ; `contact.js` saute la paire ; rupture −6, Pacte rompu 9 000 tics ;
- § 5.2 : `pacte : {fin}`, −1 sans Pacte ;
- § 5.4 : champ 23, bit 5 sous Pacte ;
- § 5.5 : raison 28 « pacte en cours » ;
- § 5.6 : `tribut {rivale, k1, x, humeur}`, `pacte {rivale, fin}`, `pacteRompu {rivale}`, codes 44 à 46 ;
- § 3.3 étape 19 : les fins de Pacte.

Le code suit chacun de ces points. Aucune donnée de lieu ne change : `git diff --stat 666ec4f df0687b` ne touche ni
`src/logique/lieux/`, ni `rivales/donnees.js`, ni `src/interface/`. La logique ne lit rien de l'écran.

Les Choix du § 4 de lot-r7.md sont des lectures que le cahier ne tranche pas. Ils sont tous portés au directeur (§ 6),
aucun n'est codé en silence.

## 3. Mutations

**Celles du lot** : `nice -n 19 node tools/sondes/mutations-r7.mjs /tmp/r7-mut --json`, sur une copie de df0687b.
- Résultat : 34 sur 34 prises, aucune invalide, code 0, en 9 min 49 s murales et 10 min 36 s de processeur (sous charge).
- Échecs par mutation : B1 2 sur 12 ; B2 1 ; B3 2 ; B4, B5, B7, B8 1 ; B6 2 ; K1 1 ; K2 2 ; K3 à K5 1 ; K6, K8, K9 2 ;
  K7 1 ; K10, K11 3 ; N1 à N5 1 sur 12 ; N6 1 sur 22 ; G1 1 sur 22 ; C1 1 sur 12 ; C2 1 sur 25 ; T1, T3 1 sur 12 ;
  T2 3 sur 16 ; A1 1 sur 9 ; X6 1 sur 9 ; X8 1 sur 11.
- La mutation que nomme la partie 2 § 6.1 pour R7, « plafond de +3 ôté », est B1 : prise (2 échecs). Je l'ai aussi
  appliquée sous une autre forme (P1 : `reste = Infinity`) : prise, 2 sur 12.

**Les 23 sondes** `tools/sondes/mutations-*.mjs . --verifier --json` : toutes rendent le code 0, et chaque ligne trouve
son motif une fois.

**Les miennes** (`mes-mutations.mjs`, sur la même copie, une à la fois, 2 min 10 s) :

| Id | Genre | Mutation | Essais | Résultat |
|---|---|---|---|---|
| S1 | signe | le Tribut va de la rivale au joueur (`+= x` et `−= x` permutés, troc.js) | tribut-pacte | prise, 3 sur 12 : (1), (1) suite, (5) |
| O1 | ordre | Pacte : « Humeur insuffisante » testée avant « pas de contact » et « pacte en cours » | tribut-pacte | prise, 1 sur 12 : (2) suite |
| E1 | oubli d'état | `pacteDe` jamais remis à 0 (`pd[id] \|= p; un \|= pd[id];`, contact.js) : la paire reste sautée après la rupture ou la fin du Pacte | tribut-pacte, traiter, contact | **survit, 0 sur 58** |
| E2 | oubli | la paire sautée dans un seul sens (cellules du joueur seulement) | tribut-pacte, traiter | prise, 1 sur 25 : (3) suite, contact forcé |
| P1 | nommée, autre forme | plafond de +3 ôté (`reste = Infinity`) | tribut-pacte | prise, 2 sur 12 |
| C2S | contrôle | C2 du lot, jouée contre tribut-pacte seul | tribut-pacte | survit, 0 sur 12 (le premier passage de l'auteur) |

**E1 n'est pas équivalente.** Ma sonde `sonde-apres-pacte.mjs` joue le contact forcé de J3-29 (3) : sceneTroc, lumière
1, morsure à 1 des deux côtés, trésor du joueur épinglé à [50, 60,5].

| Cas | Code de df0687b | Sous E1 |
|---|---|---|
| Pacte signé, rupture par une Morsure au tic 600, puis 1 200 tics | pertes de la paire 0 avant ; 109,3 après (122 tics de contact) | 0 avant ; **0** après (1 132 tics de contact) |
| Pacte signé au tic 0, tics 8 400 à 9 000, puis 9 000 à 10 200 | 0 sous Pacte ; 817,2 après (640 tics de contact) | 0 ; **0** après (1 200 tics de contact) |
| Instantané pris au tic 100 sous Pacte, restauré dans une scène neuve | `pacte.fin` 9 000, `sousPacte` vrai | — |

Le code est juste : le contact reprend après la rupture et après la fin. Mais aucun essai ne le vérifie. Sous E1, le
Pacte rompu ou expiré garde l'immunité du contact pour toujours, et la suite du lot passe. C'est le mineur m1 (§ 5).

## 4. Suite complète, vérificateur, registres, CI

- `nice -n 19 node --test --test-concurrency=2 "tests/**/*.test.mjs"` sur df0687b : `# tests 2246`, `# pass 2240`,
  `# fail 6`. Durée : 29 min 59 s murales, 60 min 22 s de processeur, sous charge. Les six échecs sont ceux de la dette :
  - 450, coupe de tronc contournée ;
  - 451, vraie boucle ;
  - 568, exploration clairsemée ;
  - 570 et 571, les deux famines du tiers lointain ;
  - 2082, trésor à deux nutriments, base 05807ab.
- Aucun échec d'allocation de R2.
- Les six rejoués seuls (`--test-name-pattern` de lot-r7.md § 5.2, coupe, emergence et tresor) : 6 essais, 6 échecs,
  1 min 04 s.
- `nice -n 19 npm run verifier` : code 0, « vérification : 224 fichiers, syntaxe correcte », 7 s.
- `node tools/verif-j3.mjs --registre --cahier <cahier du J3>` : `"ok":true`, 114 critères (passe 20, à faire 60, en
  cours 33, échoue 1).
- `node tools/verif-j3.mjs --taches`, avant ma ligne : une violation, f68eda0 (L2-5, « essais avant le code »), déjà
  là avant R7 (décision 123 c, faite sur `j3-murs`, pas encore versée) ; aucune violation de R7. Une attente : « R7-1 :
  aucune contre-épreuve inscrite », que ma ligne lève.
- CI, relue par `gh api` (`actions/runs/49375394194`, `actions/jobs/151959193729/logs`). Le run « Vérification » du
  push de df0687b sur j3 rend `# tests 2246`, `# pass 2240`, `# fail 6`, avec les mêmes six échecs (450, 451, 568, 570,
  571, 2082). Il finit en `failure`, comme celui de 666ec4f (job 151904595786 : 2 228 essais, les six mêmes). Aucun
  run sur `essais/**` ni `batteries/**` depuis 666ec4f, d'où les « 0 run » de budget.md pour R7.

## 5. Défauts

- **m1 (mineur, couverture).** Aucun essai ne vérifie que l'effet du Pacte sur le contact cesse à sa fin (rupture ou
  expiration). Ma mutation E1 (`pacteDe` jamais remis à 0 dans `remplirSouches`, contact.js) survit : 0 échec sur 58,
  sur tribut-pacte, traiter et contact. Pourtant elle change le jeu : la sonde trouve 0 perte de la paire après la
  rupture, contre 109,3 sur le code de df0687b. Le code est juste.
  - Attendu : un essai, par exemple « J3-29 (4) suite », sur le montage `contactForce` de tribut-pacte. Il signe le
    Pacte, le rompt par une Morsure, ou le laisse expirer, puis exige des pertes de contact de la paire > 0 sur les
    tics de contact qui suivent. Il doit être vu échouer sous E1.

Aucun défaut bloquant ni majeur. Les relevés de lot-r7.md que j'ai rejoués se reproduisent : 20 échecs sur 171,
2 246 / 2 240 / 6, 34 sur 34, B1 à 2 échecs, C2 à 1 sur 25, C2 qui survit sur tribut-pacte seul. Seules les durées
diffèrent (2 min 47 s contre mes 3 min 21 s ; 26 min 25 s contre 29 min 59 s), et elles sont toutes prises sous charge.

## 6. Verdict

**Tenu.** Chaque critère porté est reproduit : J3-29 (1) à (5), 104 (e), 110 m4, A1 (8) de la décision 90 e, la sonde
avec sa fumée, et l'ordre essai puis code. Un mineur reste, m1 (E1 survit). Il est proposé au lot suivant qui touche le
Pacte, ou à R9 avec J3-38 (a), essai d'abord.

Au directeur, sans changement : les Choix du § 4 de lot-r7.md (surtout 3, 4, 10, 11 et 14), J3-38 (a) pour le Tribut et
le Troc, la préemption sur un gisement partagé, et m1 de contre-r6.md.
