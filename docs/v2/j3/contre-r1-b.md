# Seconde contre-épreuve de la tâche R1 du J3 (R1-1)

**Tâche éprouvée.** Les corrections de R1 après sa première contre-épreuve (contre-r1.md, commit 99e50d4, « non tenu » :
majeur D1, mineurs m1 à m3). Rapport de l'auteur : lot-r1.md § 8. Commits, dans l'ordre
(`git log --oneline 99e50d4..c969c53`) :
- 95413a7, essais seuls (tests/aides/trois-souches.mjs, tests/rivale.test.mjs, tests/outils-diagnostic.test.mjs : D1, m1,
  m3, N14 attendue) ;
- 57b756c, code de m3 (tools/perf.mjs seul) ;
- 4934f4b, outil : mutation N14 (tools/sondes/mutations-r1.mjs seul) ;
- c969c53 : rapport (lot-r1.md § 3, § 6, § 8) et registres (criteres.json, criteres.md, taches.md).

`git show --stat` le montre : 95413a7 ne touche que tests/, 57b756c que tools/perf.mjs, 4934f4b que la sonde des
mutations, c969c53 que docs/. Le code du lot (src/) ne change pas : pour D1, l'auteur dit que le code était juste et que
c'est l'essai qui ne le mordait pas ; je l'ai vérifié (§ 1 et § 3).

**Cadre.** Décision 70 (f) du § 0.10 : une tâche corrigée est contre-éprouvée de nouveau avant la tâche suivante ; décision
99 : « E4b → R1 → R2 (Carmin) ». J'ai relu les décisions 96 à 99 (§ 0.17) et cherché au cahier ce qui trancherait les
trois points que l'auteur porte au directeur (scène à trois souches, ordre du sort, `prise` par paire) : rien ne les
tranche. Le § 2.7 de la partie 2 (l. 3564) dit seulement qu'« une rivale peut mordre, couper, pousser et traiter le cœur à
merci d'une autre rivale », sans ordre entre plusieurs mercis. La l. 3565 met `prise` par paire, et le § 9 range « rivale
contre rivale » au lot R5. J3-23 (l. 1934 à 1945) donne « une graine pour (a) ». L'auteur ne refuse aucun défaut.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de R1.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-r1-b, à c969c53 : la copie propre (npm test, verifier, registres, partie à trois souches) ;
- /tmp/contre-r1-b-mut, à c969c53 : la copie jetable des mutations, une à la fois, chaque fichier rendu après
  (`git status --short` vide à la fin) ;
- /tmp/contre-r1-b-avant : à 71155a5 (le code d'avant le lot, avec l'aide neuve copiée), puis à 95413a7, 57b756c et
  4934f4b pour l'ordre essai puis code.

Mes sondes restent au scratchpad de la session, dossier `contre-r1-b/` : `mutations.mjs` (MV1, MV2, MG), les relevés
`ts-*.json`, `npm-test.log`, `mutations-auteur.jsonl`, `mes-mutations.jsonl`. Toute durée est prise au conteneur, **sous
charge** (4 cœurs partagés), sous `nice -n 19`, avec au plus 2 processus lourds à la fois.

**Verdict : tenu.** D1 est corrigé. La partie de 6 000 tics à trois souches met maintenant des candidats de Morsure d'une
rivale sur l'autre (79 à 23 décisions) et deux Morsures. Son compte `horsVue` regarde toute action qui vise une cellule,
et il mord : ma mutation MV2 donne 210 actions hors de la vue. L'essai échoue sous N1, N3, N9 et MG, et sur le code d'avant
le lot. m1 et m3 sont corrigés, essai d'abord, et vus échouer sous leur mutation. m2 est rejoué et dit au rapport comme
reste connu de R5, ce que le cahier range bien à R5. Les 14 mutations de l'auteur sont prises. `npm test` donne 1 983
essais, et seuls les six de la dette échouent. `verifier` rend le code 0 et les registres sont ok. Il ne reste aucun défaut
bloquant ou majeur ; je note un mineur neuf (n1, la fragilité de l'assertion « ≥ 1 Morsure ») et deux remarques.

## 1. Les défauts de la première contre-épreuve

| Défaut | Rejoué (commande) | Constat | Verdict |
|---|---|---|---|
| D1 (majeur) : la partie de 6 000 tics n'éprouvait pas les trois souches | à c969c53, `nice -n 19 node tests/aides/trois-souches.mjs 6000 1`, deux fois (deux processus) | les deux lignes sont identiques au bit près (`cmp`). 1 200 décisions, 106 actions (95 Appels d'étendue, 11 Morsures). `surRivaleParGenre` vaut {Morsure : 2}, `horsVue` 0, 1 200 feuilles, 0 fausse. Candidats : `morsureRivale` 79, `decisionsSurRivale` 23, `coupeRivale` 0. Cellules à la fin : 733, 39, 112 ; empreintes 2399323008 et 426525199. 11 s réel sous charge. Ce sont les chiffres de l'auteur (lot-r1.md § 8.1) | tenu |
| D1 : sur le code d'avant le lot | /tmp/contre-r1-b-avant à 71155a5, l'aide neuve copiée, même commande | 64 actions, toutes des Appels d'étendue. `surRivale` 0, et tous les candidats à 0 (`morsureRivale` 0, `decisionsSurRivale` 0). Les trois assertions neuves de l'essai échouent donc avant le lot | tenu |
| D1 : sous mutation | sonde de l'auteur (N1, N3, N9), ma sonde (MG : la Morsure ne vise que le joueur ; MV2) | l'essai des 6 000 tics (n° 33) échoue sous N1 (2 sur 34), N3 (5 sur 34), N9 (2 sur 34) et MG (2 sur 34). N10 ne le touche pas, faute de candidat de coupe sur une rivale à la graine 1 ; l'auteur le dit, et N10 reste prise par l'essai dessiné n° 31 (1 sur 34) | tenu |
| D1 : `horsVue` couvre toute action à cellule | lecture du diff 99e50d4..95413a7 de l'aide ; MV2 (l'Appel de gisement accepte un gisement non révélé), avec l'aide relancée sous la mutation | l'aide regarde l'Appel d'étendue, de gisement et de flair, la Poussée, la Morsure, le sort et la coupe. Rétracter et le cran ne visent aucune cellule. Sous MV2 : `horsVue` 210, la première à tic 2 (Carmin, Appel de gisement 6 en (79, 79)), et l'essai n° 33 échoue (1 sur 34). Le compte n'est plus vide | tenu |
| m1 (mineur) : ordre du sort entre plusieurs mercis | sonde de l'auteur, N14 (= MD de contre-r1.md) | prise, 1 sur 34 (n° 34, l'essai neuf « deux cœurs à merci de deux adversaires au même tic »). Le choix est au directeur, point 7 du § 6 de lot-r1.md | tenu |
| m2 (mineur) : `prise` n'est pas par paire | `grep -rn "etatJ2.prise" src/logique` | lu à rivale.js l. 477 (g_R) et estimateurs.js l. 146 (Rancune). Cumulé à contact.js l. 271 (`if (!vict.joueur) vict.etatJ2.prise += q`, tout attaquant) et à coupe.js l. 258 (le joueur seul). Le reste est dit aux § 3, § 6 (point 8) et § 8.3 de lot-r1.md, avec la lettre de la l. 3565 du cahier | tenu (reste de R5, que le cahier lui donne) |
| m3 (mineur) : témoin d'Azur à l'acte 0 | fumée de `perf --rivales` à 95413a7, puis à 57b756c ; ma mutation (témoin remis à l'acte 0) | 95413a7 : « expected: 2 », en échec ; 57b756c : passe ; témoin mis à l'acte 0 dans la copie jetable : « expected: 1, actual: 0 », en échec | tenu |

## 2. Les refus de l'auteur

Aucun. Les trois points que l'auteur porte au directeur (§ 6, points 6 à 8 de lot-r1.md) ne sont tranchés par aucune
décision des § 0.9 à § 0.17. Ils ne sont pas inventés en silence : chacun est écrit comme un **Choix**, avec sa
proposition, conformément au § 6.2 de la partie 1.

## 3. Ordre essai puis code, et mutations

### 3.1 Ordre essai puis code

Commande : dans /tmp/contre-r1-b-avant, `nice -n 19 node --test --test-name-pattern="perf.mjs --rivales|mutations-r1"
tests/outils-diagnostic.test.mjs` à chaque commit.

| Essai | Au commit d'essai | Au commit de code |
|---|---|---|
| fumée de `perf --rivales` (m3) | 95413a7 : en échec, « expected: 2 » | 57b756c : passe |
| fumée de `mutations-r1` (N1 à N14) | 95413a7 : en échec ; encore à 57b756c | 4934f4b : passe |
| l'essai des 6 000 tics (D1) | 95413a7 : passe sur le code ; le code est juste, ce que l'auteur dit | aucun code ; échoue sur le code d'avant le lot et sous N1, N3, N9, MG, MV2 |
| l'ordre du sort (m1) | 95413a7 : passe sur le code ; il garde un **Choix** déjà codé | aucun code ; échoue sous N14 |

Les lignes ôtées des essais (`git diff 99e50d4 c969c53 -- tests/`) sont l'en-tête de l'aide (forme d'avant citée), la
position par défaut de la goutte (60, 100 devenue 87, 68 ; citée), le relevé et le compte `horsVue` refondus (chaque
ancien cas reste compté, l'Appel de gisement l'est plus strictement), l'appel en ligne de commande élargi à `cx cy`, et la
liste attendue de la fumée (`length: 13` devenue 14, forme d'avant citée). Aucun seuil n'est affaibli, aucun essai n'est
renommé ni retiré. Le nom de la fumée dit encore « porte N1 à N13 » alors qu'elle attend N1 à N14 : c'est la règle (on ne
renomme pas un essai), et l'en-tête le dit.

### 3.2 Mutations

**Celles de l'auteur.** Commande : depuis la copie propre, `nice -n 19 node tools/sondes/mutations-r1.mjs
/tmp/contre-r1-b-mut --json`, code 0. **14 sur 14 prises**, mêmes comptes que lot-r1.md § 8.5 : N1 2 sur 34 (n° 28 et 33),
N2 1, N3 5, N4 1, N5 5, N6 2, N7 1, N8 1, N9 2 (n° 30 et 33), N10 1 (n° 31), N11 à N13 1 sur 3, N14 1 sur 34 (n° 34).

**Les miennes** (scratchpad, `contre-r1-b/mutations.mjs`, une à la fois, `node --test tests/rivale.test.mjs` dans la copie
jetable ; 52 s réel pour les trois, sous charge) :

| Mutation | Genre | Résultat |
|---|---|---|
| MG : la Morsure ne vise que le joueur (`if (q !== 1) continue;` dans la boucle des adversaires) | oubli | prise, 2 sur 34 (n° 30, et n° 33, l'essai des 6 000 tics) |
| MV2 : l'Appel de gisement accepte un gisement non révélé | condition | prise, 1 sur 34 (n° 33 : `horsVue` 210) |
| MV1 : les candidats de Morsure sans la pénombre (`revele[j] === 0` ôté) | condition | **survit**, 0 sur 34 (remarque 2) |

`git status --short` de la copie jetable : vide après chaque passe.

## 4. Suite complète, vérificateur, registres

- **`nice -n 19 npm test`** à c969c53 : **1 983 essais**, 1 977 passent, **6 échouent : les six de la dette**, et rien
  d'autre : n° 421 (coupe de tronc contournée), 422 (vraie boucle), 535 (exploration clairsemée), 537 et 538 (les deux
  famines du tiers lointain), 1876 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun
  intermittent d'allocation. 985 s réel, sous charge.
- **CI de c969c53** (`gh api …/actions/runs?head_sha=c969c53…`, puis le journal du job) : run 49101102747 (push), job
  151039191738 « verifier » : 1 983 essais, 1 977 passent, et les mêmes six échouent (421, 422, 535, 537, 538, 1876). Le
  run 49101106074 (pull_request) était encore en cours quand j'ai écrit ce rapport.
- **`npm run verifier`** : code 0, « vérification : 217 fichiers, syntaxe correcte ».
- **Registres** : `node tools/verif-j3.mjs --taches` ok, aucune violation. Les attentes sont P0-2 et la contre-épreuve de
  R1-1, que cette ligne lève. `--registre --cahier <cahier du J3>` ok : 114 critères (8 passe, 26 en cours, 79 à faire,
  1 échoue). J3-23 est « en cours » ; (a) est tenu sur la nouvelle scène, et (b) n'est pas tenu en voie 2 (O-8). Les
  valeurs inscrites sont celles que j'ai rejouées.
- **Graines 2 à 4**, même scène, pour information (`trois-souches.mjs 6000 g`) : ce sont les chiffres de l'auteur.
  Graine 2 : 896 décisions, un sort d'Azur sur Carmin, qui meurt. Graine 3 : 0 action sur une rivale, 167 candidats de
  Morsure sur une rivale. Graine 4 : une coupe étrangère sur une rivale, 358 candidats. `horsVue` vaut 0 partout, et il
  n'y a aucune feuille fausse.

## 5. Défauts

### n1 (mineur, neuf) : l'assertion « ≥ 1 Morsure sur une autre rivale » est accordée à une graine et à une position

**Constat.** La scène (87, 68) a été choisie parmi 21 positions, et c'est la seule où, à la graine 1, une Morsure part
d'une rivale sur l'autre et où les trois souches vivent jusqu'au bout (lot-r1.md § 8.1). La partie en fait 2 sur 1 200
décisions. Sur la même scène, l'assertion « ≥ 1 Morsure sur une autre rivale et trois souches vivantes » tient à la graine
1 seulement : la graine 2 perd Carmin, la graine 3 n'agit pas sur une rivale, la graine 4 coupe au lieu de mordre. La
règle de J3-23 (« une graine pour (a) ») l'autorise, et l'auteur le dit au point 6. Mais un lot qui touche Carmin ou la
croissance (R2, qui vient juste après, décision 99) fera probablement échouer cet essai pour une raison étrangère à R1. La
garde robuste contre N3 et N9, ce sont les candidats : `morsureRivale` vaut 53 à 358 sur les graines 1 à 4.

**Reproduction.** `nice -n 19 node tests/aides/trois-souches.mjs 6000 g`, pour g de 1 à 4 (§ 4).

**Attendu.** Au point 6 du § 6 de lot-r1.md, ou dans l'en-tête de l'essai : dire que les deux Morsures sont propres à la
graine 1 et à cette position, et qu'un lot qui change Carmin devra refondre cette assertion, en citant sa forme d'avant
(on ne l'affaiblit pas). Proposition au directeur : garder l'essai tel quel jusqu'à L7 (L'étau), comme le propose
l'auteur. On peut aussi ajouter, sans rien ôter, une passe sur les graines 1 à 4 qui exige seulement des candidats sur une
autre rivale ; c'est la propriété qui mord N3 et N9.

## 6. Remarques

1. **J3-23 (b)** n'est pas remesuré par la reprise. Il ne dépend pas de l'acte : `grep -n "etat.acte"
   src/logique/rivales/*.js` ne rend rien, et l'auteur trouve les mêmes candidats à l'acte posé (Azur 42, Carmin 40, Azur
   seule 38). Il reste « en cours » et suit O-8.
2. **MV1 survit** : on peut ôter la pénombre des candidats de Morsure. Dans une partie, une cellule voisine du corps est
   toujours révélée, parce que `revelerAutour` (sol.js l. 256, rayon 60 en pas 5 et 7) passe à chaque naissance. La
   mutation y est donc sans effet, et `horsVue` ne peut pas la voir. Seul un essai dessiné, qui mettrait `revele` à 0
   sous une cellule adverse au contact, la prendrait. Ce test de pénombre date du J2, hors de R1 : je ne le compte pas
   comme défaut de R1. Je le signale au lot R5 (« rivale contre rivale »).

## 7. Au directeur

- n1 ci-dessus, avec le point 6 de lot-r1.md (scène de J3-23 (a)).
- Les points 7 (ordre du sort : le premier adversaire par numéro croissant) et 8 (`prise` par paire à R5) de lot-r1.md
  sont des Choix bien portés. Aucune décision du cahier ne les tranche.
