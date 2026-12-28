# Seconde contre-épreuve du lot L2-5 du J3

**Tâche éprouvée.** Les corrections du lot L2-5 après sa première contre-épreuve (contre-l2-5.md, commit 5d1ff50,
« non tenu » : bloquant D1, majeurs D2 et D3, mineurs m1 à m4). Rapport de l'auteur : lot-l2-5.md § 10. Commits, dans
l'ordre (`git log --oneline 5d1ff50..39a6fc1`) :
- 0d46c27, essais seuls (D1) : `tests/politique-dedale.test.mjs` (17), `tests/automate-ecran-acte2.test.mjs`
  « J3-100 (L2-5, Le dédale, graine 9, décision 118 b) » ;
- 4b7c4d5, code (D1) : `src/interface/automates/politique-dedale.js`, étape 5 bis, le raccord ;
- 05b0434, essai seul (m1) : `tests/carnet-acte2.test.mjs` (10) ;
- b22e83f, essai seul (m2) : `tests/juger-mutation.test.mjs` (5) ;
- 66d879f, code (m2) : `avecCompilation` dans `tools/sondes/juger-mutation.mjs`, et les vingt et une sondes
  `tools/sondes/mutations-*.mjs` ;
- b5a92b4, essais seuls (m3) : carnet-acte2 (11), et (9) refondu ;
- b6617a4, code (m3) : `src/interface/carnet.js` (`pageVue()`), `src/jeu/principal.js` (l'entrée reprise) ;
- cd8dd65, commentaires seuls (`principal.js`) ; 71d9d1d, motif de M10 dans `mutations-i5d.mjs` ;
- 39a6fc1, rapport et registres (`lot-l2-5.md` § 10, `taches.md`, `batteries/budget.md`).

`git show --stat` : 0d46c27, 05b0434, b22e83f et b5a92b4 ne touchent que `tests/` ; les commits de code ne touchent que
`src/interface`, `src/jeu` et `tools/sondes`. `git diff --stat 5d1ff50 39a6fc1 -- src/logique` est vide : aucune règle ni
donnée de lieu ne change. Dans `git diff 5d1ff50 39a6fc1 -- tests`, les seules lignes ôtées sont l'assertion de
carnet-acte2 (9) et son commentaire ; la forme d'avant est citée en commentaire. Aucun essai n'est sauté, renommé ni
retiré. Les dix titres commencent par « v2 : ». Les deux dernières lignes non vides de chaque message ont la même empreinte
md5 (cf2c2497) que les deux lignes demandées, 10 sur 10. Le diff ne contient aucun autre identifiant de modèle.

**Cadre.** Décision 70 (f) : une tâche corrigée est contre-éprouvée de nouveau avant la tâche suivante. Décision 121 :
« L2-5 … 118 b est son cœur. Si ce lot ne tient pas, la suite s'arrête. » L'auteur refuse D3 et m4. J'ai cherché aux § 0.9
à 0.23 (décisions 58 à 121) ce qui les trancherait. Seule la décision 69 (f) en parle : « La violation permanente 09a7fe2
de P0 … est inscrite dans une table d'exceptions de verif-j3 (commit, raison, décision 69) ». Une entrée de
`EXCEPTIONS_TACHES` porte donc le numéro d'une décision (`tools/verif-j3.mjs`, lignes 291 à 294 : 69 (f) et 74 (a)), et
aucune décision ne vise f68eda0. Le refus est fondé sur le cahier. L'attendu de la première contre-épreuve (« La violation
dite au directeur, avec la proposition de l'inscrire à EXCEPTIONS_TACHES ») est rempli par lot-l2-5.md § 10.4 et § 10.8,
point 3.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de L2-5.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-l25-b, à 39a6fc1 : la copie propre (suite complète, vérificateurs, sondes rejouées) ;
- /tmp/contre-l25-b-avant : 0d46c27, puis b22e83f, b5a92b4 et 05b0434 (ordre essai/code), et 0d46c27 pour le Scripté
  d'avant ;
- /tmp/contre-l25-b-mut, à 39a6fc1 : la copie jetable des mutations et du banc (`git status --short` vide après chaque
  passe ; les captures du banc y restent, non versées).

Mes scripts et sorties restent au bloc-notes de la session (`scripte-empreintes.mjs`, `mutations-b.mjs`,
`invalide-b.mjs`, et ceux de la première contre-épreuve, rejoués : `ombre-inverse.mjs`, `g9.mjs`). Toute durée est prise
au conteneur, **sous charge** (4 cœurs partagés, `nice -n 19`, au plus deux processus lourds à la fois ; `uptime` a donné
jusqu'à 6,17 pendant `npm test`). Aucun verdict de temps.

**Verdict : tenu.** Chaque correction est reproduite par mes commandes. Chaque essai neuf a été vu en échec avant son code,
et une mutation de chaque correction le fait échouer. Le refus de D3 et m4 est fondé sur la décision 69 (f). Aucun défaut
bloquant ni majeur ne reste. Deux mineurs neufs (n1, n2 : deux propriétés du raccord sans essai) et une remarque au
directeur (n3) sont notés au § 4.

## 1. Ordre essai puis code

| Commit | Rejoué | Résultat |
|---|---|---|
| 0d46c27 (essais seuls, code de 5d1ff50) | `nice -n 19 node --test --test-name-pattern='politique-dedale \(17\)\|graine 9, décision 118 b'` | `# tests 2`, `# fail 2` : la graine 9 par gestes est perdue, et aucun Appel de raccord ne part |
| b22e83f (essai seul, code de 05b0434) | juger-mutation (5) | `# fail 1` sur 1 (`avecCompilation` absent) |
| b5a92b4 (essais seuls, code de 66d879f) | carnet-acte2 (9) et (11) | `# fail 2` sur 2 |
| 05b0434 (essai seul, code inchangé) | carnet-acte2 (10) | passe (1 sur 1). Le code était juste ; l'essai échoue sous X4 (§ 2, Y5) |

Chaque commit de code suit ses essais. `nice -n 19 node tools/verif-j3.mjs --taches` à 39a6fc1 rend `"ok": false` avec
une seule violation, « essais avant le code », L2-5, f68eda0. C'est D3, permanent, porté au directeur. Aucun commit des
corrections n'est en violation, et aucun commit n'est hors tâche.

## 2. Mutations des corrections (copie jetable, une à la fois, juge commun du dépôt)

Pour chaque mutation : un motif unique remplacé, le texte muté lu par `compileApres`, les essais nommés joués
(`node --test --test-name-pattern`), un jugement `avecCompilation(jugerEssais(…), lu)`, puis le fichier remis.

| Id | Mutation | Essai | Verdict |
|---|---|---|---|
| Y1 | le raccord ôté (`if (false) voulus.unshift(`) | politique-dedale (17) | prise, 1 sur 1 |
| Y1b | idem | J3-100 graine 9 | prise, 1 sur 1 (11 s) |
| Y2 | la cellule de raccord la plus **proche** du corps | (17) ; J3-100 graine 9 | prise, 1 sur 1 ; prise, 1 sur 1 |
| Y3 | le raccord en queue des Appels voulus (`push` au lieu de `unshift`) | (17) ; J3-100 graine 9 | **SURVIT** ; **SURVIT** (n1) |
| Y4 | la garde de portée du raccord ôtée (`PORTEE_APPEL`) | (17) | **SURVIT** (n2) |
| Y5 | X4 : la remise à zéro de la lecture ôtée | carnet-acte2 (10) | prise, 1 sur 1 |
| Y5b | X4 à moitié : seulement `page === null` | (10) | prise (le changement de rang) |
| Y5c | X4 à moitié : seulement le rang | (10) | prise (la page null) |
| Y6 | `avecCompilation` rend le jugement tel quel | juger-mutation (5) | prise, 1 sur 1 |
| Y6b | une sonde (mutations-r5) juge sans la lecture | (5) | prise, 1 sur 1 |
| Y7 | `pageVue()` rend une copie | carnet-acte2 (11) | prise, 1 sur 1 |
| Y8 | `principal.js` : `ecranJ2.carnet({ rang: rangJ2, page: carnet.pageVue() })` (un objet par image) | carnet-acte2 (9) | prise, 1 sur 1 |
| Y9 | la page ouverte non figée | (11) | prise, 1 sur 1 |

Sur 15 mutations, 12 sont prises ; Y3 et Y4 survivent (§ 4). La sonde de l'auteur,
`nice -n 19 node tools/sondes/mutations-l25.mjs /tmp/contre-l25-b-mut`, rend N1 à N13, **13 sur 13 prises**, code 0, en
16 s. Les vingt et une sondes `tools/sondes/mutations-*.mjs . --verifier` rendent toutes le code 0.

**La reproduction de m2, rejouée** (`invalide-b.mjs`, le script `invalide.mjs` de la première contre-épreuve, jugé
désormais par `avecCompilation`). La mutation qui ne compile pas dans `juger-mutation.mjs` (`fichiers.push(nom); } else`)
fait toujours échouer juger-mutation (1) par son nom, mais elle est jugée **MUTATION INVALIDE** (`compileApres` :
« SyntaxError: Unexpected token 'else' »). Celle de `page.js` est jugée de même. Avant la correction, la première était
« prise ».

## 3. Les défauts de la première contre-épreuve

### D1 (bloquant) : 118 (b), corrigé

- **Par gestes, graines 1 à 10** (`nice -n 19 node tools/sondes/dedale-ecran-l24.mjs --graines 1-10 --json`, 128 s) :
  **10 sur 10**. Tics [5 760, 5 920, 6 320, 5 910, 6 170, 6 180, 5 970, 6 090, 6 270, 6 620] ; refus « notion fermée »
  0 ; directes 0 ; écarts d'ombre 0. La graine 9 est gagnée au tic 6 270, avec pasCoeur 152 et un refus « autres » ;
  la graine 7 a un geste manqué. Ce sont les chiffres du rapport, à l'identique.
- **Par gestes, graines 11 à 20** (`… --graines 11-20 --json`, 118 s) : **10 sur 10**. Tics [6 380, 6 640, 6 220,
  6 130, 6 140, 6 220, 5 990, 5 970, 5 760, 5 450], refus « notion fermée » 0, directes 0, écarts d'ombre 0.
- **Le Scripté inchangé.** Mon script `scripte-empreintes.mjs` fait jouer `jouerScripte('dedale')` jusqu'à 7 300 tics,
  avant (0d46c27, code de 5d1ff50) et après (39a6fc1). Il calcule l'empreinte sha256 des décisions et des empreintes de
  partie. Graines 1 à 30, options par défaut : **30 empreintes sur 30 identiques**. Les 30 parties sont gagnées ; les
  tics des graines 1 à 10 sont [5 770, 6 130, 6 150, 5 760, 6 440, 6 230, 6 240, 5 900, 7 100, 6 230]. Les options
  `parade: false`, `garde: false`, `sansGrandir` et `traine` sont identiques aussi, sur les graines 1 à 5. Deux
  ablations changent : voir n3.
- **L'ombre inverse** (`ombre-inverse.mjs` de la première contre-épreuve, graines 1 à 10, bruit 12) : 0 écart. Les
  décisions sont [28, 25, 35, 27, 22, 28, 33, 33, 41, 38], et les dix parties sont gagnées.
- **Les pas du cœur sur la graine 9** (`g9.mjs`). Par gestes : gagnée au tic 6 270, commande 152, faim 8, refuge 1.
  Le Scripté de la même graine : gagné au tic 7 100, commande 148, faim 8, refuge 1. Le va-et-vient de la première
  contre-épreuve (commande 74, faim 25) a disparu.
- **L'essai garde la correction** : Y1, Y1b, Y2 et Y2b sont prises (§ 2), comme C1 à C3 de l'auteur.
- `nice -n 19 npm run verifier-ecran` : code 0. Le dédale est gagné au tic 5 760, avec refus {notion 0, autres 0}.

Le seuil de 118 (b) est tenu : 10 sur 10 de 1 à 10, et au moins 9 sur 10 de 11 à 20 (10 sur 10), sans refus « notion
fermée » ni commande directe. La correction touche le Scripté de L2. L'auteur le porte au directeur, ce qui est la
seconde voie prévue par l'attendu de D1. C'est un changement de politique : il n'y a ni règle neuve ni donnée de lieu,
`src/logique` est intact.

### D2 (majeur) : diagnostic corrigé

Le § 10.3 de lot-l2-5.md retire la lecture « divergence du tic 1 » et les propositions (a) à (c), avec une note en tête
du rapport (lignes 8 et 9). Il nomme la coupe du corps au tic 4 119 et le va-et-vient entre Déplacer le cœur et la faim.
Les chiffres qu'il cite (commande 74 et faim 25 avant, 152 et 8 après) sont ceux que je mesure (§ 3, D1). La proposition
qui vise l'impasse (le raccord) est faite et mesurée. L'attendu est rempli.

### D3 (majeur) et m4 : refusés à bon droit

`verif-j3 --taches` rend la seule violation f68eda0 (§ 1). Le refus est fondé sur la décision 69 (f) (voir Cadre). Le
point est porté au directeur avec une proposition : l'entrée d'`EXCEPTIONS_TACHES`, l'essai d'abord, ou bien `ok: false`
jugé en Z1. Ce n'est plus un défaut de la tâche. La décision reste à prendre.

### m1, m2 et m3 : corrigés

- **m1** : carnet-acte2 (10) prend X4 et ses deux moitiés (Y5, Y5b, Y5c).
- **m2** : `avecCompilation`, et la lecture du texte muté dans les vingt et une sondes. La reproduction de la première
  contre-épreuve est maintenant jugée invalide (§ 2). Y6 et Y6b sont prises.
- **m3** : `pageVue()` rend la page figée, sans copie, et `principal.js` reprend l'objet `entreeCarnet`. Y7, Y8 et Y9
  sont prises.
- **Le carnet au navigateur, rejoué.** La correction m3 change la boucle de `principal.js` ; je l'ai donc vue jouer.
  Commande : `CAPTURES_PREFIXE=contreb nice -n 19 node tools/conteneur.mjs tools/banc/dedale-l25.mjs` (graine 2,
  823 × 707), dans la copie jetable, en 133 s. Résultat : code 0, huit captures, erreurs []. La page neuve paraît au
  tic 5 220 et la fin au tic 5 820, comme au rapport. J'ai regardé deux captures : le bouton « Carnet / page neuve » en
  jeu, et la page du jour 13 rouverte depuis la carte de fin.

## 4. Défauts neufs et remarques

- **n1 (mineur) : la place du raccord en tête n'a pas d'essai.** Le code et son en-tête disent « en tête des Appels
  d'étendue » (`voulus.unshift`), mais Y3 (`push`) survit à politique-dedale (17) et à J3-100 graine 9. Dans la scène de
  (17) et dans la graine 9, aucun point de passage n'est en avant du front quand le raccord part : il est seul dans
  `voulus`, et l'ordre ne compte pas. L'ordre compte quand le raccord et deux points coexistent. `voulus` a alors trois
  entrées (`APPELS_CHEMIN` vaut 2), et le troisième Appel ne passe que par un jeton libre ou une épingle à remplacer.
  Ni l'ordre ni ce troisième Appel ne sont gardés par un essai. Attendu : un cas de (17) où un point de passage reste
  en avant du front coupé, qui montre le raccord Appelé le premier. Ou bien le rapport dit que l'ordre est indifférent.
- **n2 (mineur) : la portée du raccord n'a pas d'essai.** Y4 (la garde `!(distances[i] < PORTEE_APPEL)` ôtée) survit à
  (17). Attendu : un cas de (17) où la seule cellule de l'écart est hors de portée, et où rien ne part.
- **n3 (remarque au directeur, pas un défaut de la tâche) : deux ablations du Scripté changent.** Sous `remplir: true`
  (graines 1 à 5) et sous `dehors: false` (graine 3), les empreintes des décisions diffèrent entre 0d46c27 et 39a6fc1.
  Les parties restent perdues avant comme après. Par exemple, `remplir`, graine 5 : 60 décisions avant, 48 après. Ces
  options ne sont pas le Scripté adopté : la décision 115 (a) prend garde et dehors par défaut, et `remplir` est un
  morceau de la marche économe de L2R, faux par défaut. J3-64 à J3-70 lisent le Scripté par défaut, inchangé sur les
  graines 1 à 30. La phrase du rapport « les décisions sont identiques avant et après » vaut donc pour le Scripté par
  défaut. Les mesures d'ablation datées (L2R, L2D), si on les rejoue à la tête, ne donnent plus les mêmes décisions.
- **Remarque, préexistante.** Le Scripté gagne la graine 9 au tic 7 100, à 100 tics de la fin datée (7 200), avant comme
  après la correction. C'est sa marge la plus mince sur les graines 1 à 30 (les 29 autres gagnent au plus tard au tic
  6 540). Le lot ne la change pas.

## 5. Suite complète, vérificateurs

- `nice -n 19 npm test` (copie propre, 39a6fc1) : **2 197 essais, 2 191 passent, 6 échouent**, en 1 365 s (22 min 45 s,
  sous charge). Ce sont les six de la dette, et eux seuls : 448 (coupe de tronc contournée), 449 (vraie boucle), 566
  (exploration clairsemée), 568 et 569 (famine du tiers lointain), 2065 (« trésor : à deux nutriments … base de
  non-régression prise à 05807ab »). Aucun échec intermittent d'allocation de R2.
- `nice -n 19 npm run verifier` : code 0 (« vérification : 223 fichiers, syntaxe correcte »).
- `nice -n 19 npm run verifier-ecran` : code 0 (§ 3).
- `nice -n 19 node tools/verif-j3.mjs --taches` : `"ok": false`, une seule violation (f68eda0, D3, au directeur). Après
  ma ligne de `taches.md`, L2-5 n'attend plus sa contre-épreuve.
- Aucun run de CI ; 0 heure-cœur.

## 6. Au directeur

1. **118 (b) est tenu par le raccord**, un changement du Scripté de L2, et non par une règle. Pour le Scripté adopté, les
   décisions sont identiques sur les graines 1 à 30 (§ 3). L'accord demandé par l'auteur (lot-l2-5.md § 10.8, point 1)
   reste à donner. n3 dit ce qui bouge hors du Scripté adopté.
2. **D3 et m4** : f68eda0 à `EXCEPTIONS_TACHES` par décision (essai d'abord), ou `ok: false` jugé en Z1. Le refus de
   l'auteur est fondé sur la décision 69 (f).
3. **n1 et n2** : je propose deux cas de plus à politique-dedale (17), au prochain lot qui touche `politique-dedale.js`.
   Ce sont des mineurs ; ils n'arrêtent pas la suite.
4. Selon la décision 121, L2-5 tenu ouvre R6, et la fusion de j3 dans v2 avec la publication de l'aperçu /v2/ « sont
   envisagées ».
