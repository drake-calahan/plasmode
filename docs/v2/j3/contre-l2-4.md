# Contre-épreuve du lot L2 du J3, tâche 4 (Le dédale, politique écran, `LU`, J3-81 ; décision 115 a, e, g)

**Tâche éprouvée.** Lot L2, tâche 4 (cahier du J3, § 0.22, décisions 115 et 117 ; partie 4 § 8.1, tâche 4 : « politique
écran et `LU` » ; J3-81, J3-90 et J3-100) : la politique écran du Dédale, `LU`, `GRANDEURS_J2`, la vue observée étendue,
la ligne « Livraisons » du Dédale, 115 (a), (e) et (g), les sondes `mutations-l24` et `dedale-ecran-l24`. Rapport de
l'auteur : `docs/v2/j3/lot-l2-4.md`. Commits, dans l'ordre (`git log --oneline 579bb9d..1ed1ff7`) : 65c12de (essais),
2ae6ae9 (code), 92ad9c7 (essai), c82bef5 (essais), 555a8e4 (outils), 1ed1ff7 (rapport et registres). Les six titres
commencent par « v2 : ». Les deux dernières lignes non vides de chaque message ont la même empreinte md5 (cf2c2497) que
les deux lignes demandées, 6 sur 6. `git diff 579bb9d 1ed1ff7` ne contient aucun autre identifiant de modèle (0 ligne).

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de cette tâche.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-l24, à 1ed1ff7 : la copie propre (suite complète, vérificateur, `verifier-ecran`, relevés rejoués, sonde,
  registres) ;
- /tmp/contre-l24-avant : 65c12de, puis c82bef5 (ordre essai/code) ;
- /tmp/contre-l24-mut, à 1ed1ff7 : la copie jetable des mutations (de l'auteur et les miennes ; `git status --short`
  vide après chaque passe).

Mes scripts et sorties restent au bloc-notes de la session. Toute durée est prise au conteneur, **sous charge** (4 cœurs
partagés, `nice -n 19`, au plus deux processus lourds à la fois). Aucun verdict de temps.

**Verdict : tenu.** Chaque critère porté est reproduit à l'identique par mes commandes. Les deux points que l'auteur donne
pour non atteints (le code 1 de `npm run verifier-ecran`, J3-89) sont reproduits et déclarés au directeur ; aucun n'est
un défaut du lot (§ 6). Il ne reste aucun défaut bloquant ni majeur. Deux mineurs sont notés.

## 1. Ordre essai puis code

| Commit | Fichiers (`git show --stat`) | Résultat (rejoué) |
|---|---|---|
| 65c12de (essais seuls) | six fichiers de `tests/` seuls | à 65c12de (code de 579bb9d), `nice -n 19 node --test` sur politique-dedale, verif-dedale, donnees-lus, frontiere, verifier-ecran et automate-ecran-acte2 : `# tests 72`, `# pass 59`, `# fail 13`. Les 13 sont ceux du § 1.5 du rapport : donnees-lus (fichier, export `GRANDEURS_J2` absent), J3-81 (a), J3-100 (L2-4), politique-dedale (8), (9), (10), (14), (15), (16), verif-dedale (3), (5), (5) bis, verifier-ecran (principal) |
| 2ae6ae9 (code) | 5 fichiers de `src/interface`, `tools/verif-dedale.mjs`, `tools/verifier-ecran.mjs`, 3 sondes, `recalages.md` ; aucun essai | les mêmes fichiers passent (§ 2) |
| 92ad9c7 (essai seul, après le code) | `tests/donnees-lus.test.mjs` seul | l'essai « vue observée » sur la vue observée de 65c12de (le reste du code à 2ae6ae9) : 0 sur 1, `+ 0, + 0` contre `- 52.658…, - 120` (trésor et plafond). C'est l'écart E1 de l'auteur, déclaré |
| c82bef5 (essais seuls) | `tests/outils-diagnostic.test.mjs` seul | `--test-name-pattern=l24` : 0 sur 2 (`tools/sondes/mutations-l24.mjs` absent) |
| 555a8e4 (outils) | les deux sondes seules | les deux fumées passent (§ 2) |

L'ordre est tenu, à l'écart E1 près (un essai écrit après son code, vu en échec sur le code d'avant puis commis seul).
`node tools/verif-j3.mjs --taches` à 1ed1ff7 : `"ok": true`, 0 violation ; une attente, « L2, tâche 4 : aucune
contre-épreuve inscrite », que cette contre-épreuve lève.

## 2. Suite complète et vérificateur (copie propre, 1ed1ff7)

- `nice -n 19 npm test` (1 070 s, sous charge) : `# tests 2151`, `# pass 2145`, `# fail 6`. Les six échecs sont ceux de
  la dette, seuls : 432, 433 (coupe de tronc contournée, vraie boucle), 550 (exploration clairsemée), 552, 553 (les deux
  famines du tiers lointain), 2022 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun
  échec intermittent R2.
- Les sept fichiers touchés (les six des essais d'abord et `outils-diagnostic`) : `# tests 135`, `# pass 135`.
- `nice -n 19 npm run verifier` : code 0 (« recalages : 1 lieu livré, 0 clé changée, toutes inscrites » ;
  « vérification : 223 fichiers, syntaxe correcte »). `node tools/verifier-recalages.mjs` : la même ligne, code 0.
- `node tools/verif-j3.mjs --criteres-md` réécrit `criteres.md` à l'identique (`git status` vide).
- `git diff 579bb9d 1ed1ff7 --stat -- src/logique src/jeu` est vide ; `src/logique/lieux/dedale.json` n'a pas changé depuis
  fbc0d2d (L2D), antérieur à 01e9f05, le commit de livraison inscrit.
- GitHub Actions : aucun run sur `essais/**` ni `batteries/**` pour ce lot (`git ls-remote` : aucune branche neuve ;
  `gh api …/actions/runs` : seuls les runs « Vérification » de la poussée de j3), d'où 0 heure-cœur, comme le dit
  budget.md. Les runs de 1ed1ff7 sont relus au § 8.

## 3. Les critères, rejoués

| Critère porté | Ma commande | Constat |
|---|---|---|
| J3-81 (a), ligne du Dédale | `node --test tests/frontiere.test.mjs` (dans les 135) ; mutations P2, F1 | passe ; politique-dedale.js importe `../lecteur-trame.js`, `../vue-ecran.js`, `./scripte.js` seulement ; ôter la ligne de livraison ou ajouter un import de `src/logique` le fait échouer |
| J3-81 (b), ligne du Dédale | `node --test tests/donnees-lus.test.mjs` ; mutations L1, L2, G1 | passe ; `LU` porte les champs 1, 3, 7, 9, 10, 11, 15, 29, 30 ; J3-81 reste « en cours » au registre |
| J3-90, Dédale, graine 1 | même fichier ; sonde `dedale-ecran-l24` | passe ; ombre : 0 écart sur 292 décisions (graines 1 à 10 : 24, 28, 30, 21, 30, 29, 30, 26, 44, 30) |
| J3-100, Dédale, graine 1 | `nice -n 19 npm run verifier-ecran` | gagnée au tic 5 770 ; soumises appeler 8, regler 1, deplacerCoeur 10, remplacer 4, pioche 1 ; 8 manquées ; 147 pas du cœur ; refus notion 0, autres 0 ; 7 670 ms sous charge ; code 1 (D1, § 6) |
| Graines 1 à 10 par gestes | `nice -n 19 node tools/sondes/dedale-ecran-l24.mjs --graines 1-10 --json` (95 s, sous charge) | ligne pour ligne le tableau du § 3 du rapport : 8 sur 10 (6 et 9 perdues), médiane 5 925, 0 refus notion, 0 directe ; le Scripté gagne 10 sur 10 (5 770 … 7 100) |
| 115 (a) | relevé `--variante complet --graines 1-10` rejoué ; `sansDeplacer` et `autoCoupe`, graines 1 à 4 | 10 lignes identiques à `verif-dedale-l2-3.jsonl` à la clé `secondes` près ; 4 + 4 lignes identiques de même : les défauts de la politique jouent ce que l'outil portait |
| 115 (e) | `node tools/verif-dedale.mjs --prochain verif-dedale-l2-3.jsonl+arene-dedale-73c-l2-3.jsonl` | `{"action":"tenu","raison":"seuil 112 (e) tenu, aucun levier (décision 115 e) ; tiennent : J3-68, J3-74, J3-73 a, J3-73 b, J3-73 c, J3-70"}` ; sur le seul relevé du Scripté : « tenu » (médiane 6 190) |
| Relevés de la tâche 3 | `node tools/verif-dedale.mjs --verdict verif-dedale-l2-3.jsonl arene-dedale-73c-l2-3.jsonl` | code 0, `passe: true`, J3-68, J3-74, J3-73 a b c, J3-70 et le seuil 112 (e) tenus |
| 115 (g) | lecture de `verif-dedale-l2-3.jsonl` (`node -e`) ; `grep` de l'appel de la fumée | 30 parties, 17 `rendre`, 15 parties avec au moins un, 2 au plus (graines 27 et 29) ; l'appel corrigé de lot-l2d.md § 1.6 est celui de `tests/outils-diagnostic.test.mjs` l. 1277 ; essai (8) ter passe, K1 le fait échouer |
| Registres | `node tools/verif-j3.mjs --taches` | code 0 |

Les points D1 à D6 de l'auteur sont reproduits : `npm run verifier-ecran` rend 1 par les seuls manquements « commande
… ouverte et jamais soumise » (retenue, vouer, fermer, ouvrir, troc, accepter, tribut, pacte, fusionner, ambition) ;
`dedale.json` ouvre bien retenue, citerne, troc, pacte, sphincter, relais, soin en notions et ambition, tribut,
fusionner en aides.

## 4. Mutations (copie jetable /tmp/contre-l24-mut, une à la fois, fichier rendu)

**De l'auteur.** `nice -n 19 node tools/sondes/mutations-l24.mjs /tmp/contre-l24-mut --json`, lancé depuis la copie
propre (l'outil refuse la copie quand il y est lui-même : code 2, comme voulu) : **15 sur 15 prises**, code 0, 42 s.
A1, A2 (politique-dedale (15)), A3 (verif-dedale (3)), E1, E3 ((5) bis), E2 ((5)), K1 ((8) ter), L1 (1 sur 2, J3-90),
L2 et G1 (2 sur 2, J3-81 b et J3-90), V1, V2 (vue observée), P1 (J3-100 L2-4), P2 et F1 (J3-81 a). `--verifier` : chaque
motif trouvé une fois.

**À moi** (fichiers d'essais entiers ; script au bloc-notes) :

| Id | Mutation | Résultat |
|---|---|---|
| C1 (signe) | `econome` : la garde réglée quand φC est déjà au plus bas (`tb[TB_PHI_COEUR] > GARDE_BASSE + 1e-9` → `<`) | prise : politique-dedale (8) et (10), 2 sur 21 |
| C2 (ordre) | vue observée : Curiosité et φC échangés (`TB[TB_CURIOSITE] = rg.phiCoeur`, `TB[TB_PHI_COEUR] = rg.curiosite`) | prise : « J3-81 (vue observée) », 1 sur 4 |
| C3 (oubli d'état) | `econome` : la phase reste à 0 après le déclencheur sans `remplir` (`memoire.remplir ? 1 : 2` → `? 1 : 0`) : la garde est redemandée à chaque décision | prise : politique-dedale (10) (« une fois »), 1 sur 21 |
| C4 (oubli) | la politique écran du Dédale construite sans la garde par défaut (`creerMemoireDedale({ ...options, garde: false })` dans politiques-ecran.js) | prise : J3-90 (l'ombre diverge) et J3-100 L2-4 (la partie n'est plus gagnée), 2 sur 10 |
| C5 (signe) | `prochainEssai` : `med > TIC_SORTIE_TARDIVE` → `med <` | prise : verif-dedale (5) et (5) bis, 2 sur 20 |

Le cahier ne nomme aucune mutation à J3-81, J3-90, J3-100 ni à 115 ; celles que les essais nomment en commentaire sont
dans la liste de l'auteur, toutes prises.

## 5. Le diff, lu ligne à ligne

- **Essais.** `git diff 579bb9d 1ed1ff7 -- tests` : 334 lignes ajoutées, 21 retirées. Chaque ligne retirée est dans un
  essai refondu qui cite sa forme d'avant : politique-dedale (8), (9), (10), (11), (14) ; verif-dedale (3), (5) ;
  verifier-ecran (principal). Aucun essai n'est sauté, retiré ni renommé sans citation. Les refontes suivent 115 (a) ; elles
  ne relâchent rien : (8) remplace « ni regler » par « pour seul regler celui de la garde, au tic du premier
  deplacerCoeur » (une égalité stricte) et garde l'ancienne assertion sous `{ garde: false }` ; (5) remplace une sortie
  tardive par une médiane tardive et ajoute deux cas « tenu ». Le couloir des aides garde son essai (« sans lieu livré,
  le couloir se joue », inchangé).
- **Code.** `politique-dedale.js` : `LU` (figé) et les défauts `garde = true, dehors = true`, formes d'avant citées.
  `politiques-ecran.js` : le cas `dedale`. `vue-observee.js` : trésor et plafond du premier cœur depuis `o.coeur`, cran,
  Curiosité et φC depuis `o.apercus.reglages`, rien d'autre ; la vue n'est faite que de la sortie d'`observer()` (aucune
  lecture de l'état logique par l'écran). `verifier-ecran.mjs` : `POLITIQUES_ECRAN_ACTE2.dedale`. `verif-dedale.mjs` :
  `VARIANTES` sans garde ni dehors, `prochainEssai` (115 e), `--prochain` joint « a+b » et lit `seuilL2d`.
- **Données et règles.** Aucune donnée de lieu ni règle commune ne change (§ 2). La ligne « Livraisons » du Dédale suit la
  définition du lieu livré (partie 4 : J3-60, J3-68, J3-70, J3-73, J3-74 passent, contre-éprouvés ; § 0.22 : « La refonte
  du Dédale tient »).
- **Sondes d'avant.** `dedale-l2.mjs` pose faux les morceaux non nommés (`SANS_MORCEAU`), pour que « aucun » reste sans
  morceau ; Y3 (`mutations-l2d`) et F6 (`mutations-l2r`) suivent le code, formes d'avant citées. `--verifier` des deux :
  dans la suite (fumées passées).
- **Relevés.** Aucun relevé n'est recopié : les chiffres du rapport (§ 3, § 6) sont ceux de mes commandes.

## 6. Défauts

Aucun bloquant, aucun majeur.

- **m-1 (mineur, données de l'écran).** `GRANDEURS_J2` (18 lignes) ne donne ni `ou`, ni `condition`, ni `definition`,
  que la partie 5 § 5.2 demande à chaque ligne de la table des grandeurs (« où l'écran la montre ; la condition
  d'affichage ; sa définition sur le monde ») et que l'en-tête de `grandeurs-affichees.js` décrit. Reproduction :
  `node -e 'import("./src/interface/grandeurs-affichees.js").then(m => console.log(m.GRANDEURS_J2[6]))'` →
  `{"id":"coeur",…,"champs":[11],"chemin":"coeur","colonnes":[]}`. Attendu : les trois colonnes, ou le manque dit dans D3
  (la table est un Choix au directeur).
- **m-2 (mineur, essai).** Dans J3-90, « sa grandeur est dans `observer()` du même tic » se lit `o[clé] !== undefined` :
  une grandeur `null` (par exemple `coeur: null`) passe, et la condition « sous une lentille ou une feuille ouverte à cet
  ancrage » n'est pas éprouvée (`observer(vue, { j2: true })`, sans état d'écran). L'ombre (la politique écran décide
  comme le Scripté sur `observer()` seul, 0 écart) porte la preuve forte ; l'auteur déclare la forme du relevé (E3).
  Attendu : une assertion de valeur non nulle, ou la limite dite au rapport.

Les deux non-atteintes déclarées ne sont pas des défauts du lot : le cahier ne demande pas que `npm run verifier-ecran`
rende 0 à chaque tâche 4, et J3-100 lit la présence de chaque commande « sur l'ensemble des lieux où sa notion est
ouverte » (partie 5) ; J3-89 se juge aux ancrages des chroniques qu'écrit I5-dédale.

## 7. Au directeur (je reprends, sans rien ajouter)

D1 à D6 de l'auteur sont reproduits par mes relevés : `verifier-ecran` rend 1 par les dix commandes jamais soumises que
Le dédale ouvre (D1) ; les graines 6 et 9 sont perdues par gestes alors que l'ombre n'a aucun écart et que le Scripté
les gagne (D2) ; `GRANDEURS_J2` est un Choix (D3, avec m-1) ; « directeur » sans levier quand le seuil tient et qu'un
critère manque (D4) ; `arene-ecran --lieu dedale` refuse encore (D5) ; J3-89 attend I5-dédale (D6). Rien n'est tranché
ici.

## 8. GitHub Actions

Relu par `gh api repos/…/actions/runs/<id>/jobs`, puis `actions/jobs/<id>/logs` : le workflow « Vérification »
déclenché par la poussée de 1ed1ff7 (run 49229926167, push, tâche 151451206210 ; run 49229933255, pull_request, tâche
151451228541). Les deux finissent en échec, avec `# tests 2151`, `# pass 2145`, `# fail 6` et les seuls `not ok` 432,
433, 550, 552, 553 et 2022 : les six de la dette, les mêmes que ma suite au conteneur. Ces runs ne sont pas une mesure
du lot : aucun critère n'y est porté, et ils ne comptent pas au budget des batteries.
