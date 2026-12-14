# Contre-épreuve de D129-a (décision 129 (a) du J3 : la fusion de j3-murs et la contre-épreuve de R7 dans la table de J3-111)

**Tâche éprouvée.** D129-a, du directeur : b4620d3 (essais seuls, `tests/verif-j3.test.mjs`), 3d8e419 (code,
`tools/verif-j3.mjs`, table `EXCEPTIONS_TACHES`), a222fe4 (ligne du registre `docs/v2/j3/taches.md`). Elle inscrit à la
table deux violations nées de la fusion 738d478 (j3-murs, lot P1 mené en parallèle) : « fusion » sur 738d478 et
« contre-épreuve tardive » de R7 sur df0687b. Une exception ne doit excuser que ce commit sous cette règle.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de D129-a.

**Copie jetable.** `git worktree add --detach /tmp/contre-d129 a222fe4`, retirée à la fin par
`git worktree remove --force`. Tout sous `nice -n 19`. Après chaque mutation, `git checkout --` du fichier (copie propre,
`git status --short` vide à la fin). Mes scripts sont restés au bloc-notes de la session.

## 1. Points

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Portée des commits | `git diff --stat 738d478 b4620d3`, `b4620d3 3d8e419`, `3d8e419 a222fe4` | b4620d3 : `tests/verif-j3.test.mjs` seul (+19 −2) ; 3d8e419 : `tools/verif-j3.mjs` seul (+4 −1) ; a222fe4 : `docs/v2/j3/taches.md` seul (+1). b4620d3 a pour parent 738d478, donc son code est celui de 738d478 | conforme |
| Diff 4ea1b21..a222fe4 sur les trois fichiers | `git diff 4ea1b21..a222fe4 -- tools/verif-j3.mjs tests/verif-j3.test.mjs docs/v2/j3/taches.md` | deux entrées gelées ajoutées (738d478 « fusion », df0687b « contre-épreuve tardive », décision « 129 (a) ») ; le test 74 (a) garde la liste entière des commits de la table, dans l'ordre ; essai neuf 129 (a) ; le reste du diff vient de P1 (essai 123 (c), lignes de P1 au registre) | conforme |
| Essais vus en échec sur le code de 738d478 | à b4620d3 : `node --test tests/verif-j3.test.mjs` | 2 échecs sur 24 : n° 18 (74 (a), liste des commits de la table) et n° 24 (129 (a), entrées absentes) ; `verif-j3 --taches` y relève `fusion` 738d478 et `contre-épreuve tardive` df0687b (R7-1), plus `commit hors tâche` b4620d3, état transitoire levé par a222fe4 | conforme (2 sur 2, comme dit au registre) |
| Essais au bout | à a222fe4 : `node --test tests/verif-j3.test.mjs` | 24 sur 24 | conforme |
| J3-111 au bout | à a222fe4 : `node tools/verif-j3.mjs --taches` | code 0, `ok: true`, `violations: []` ; excusées : 738d478/fusion/129 (a), df0687b/contre-épreuve tardive/R7-1/129 (a), et les trois anciennes (09a7fe2, f68eda0, 7ece9fa) ; attentes : P0-2 et D129-a (sa contre-épreuve, celle-ci) | conforme |
| L'ordre lu de l'historique | `git log --reverse --date=iso b63cc08..a222fe4` | les commits de P1 (dc4eccb, 15:33) se lisent avant df0687b (19:40) et 4ea1b21 (20:31) : la contre-épreuve de R7 est bien après le premier commit de P1 ; la violation est réelle et ne vient que de la fusion | conforme |
| La table n'excuse rien d'autre (synthétique) | `verifierTaches` avec la table du code | 738d478 « commit hors tâche » : relevée ; df0687b « essais avant le code » : relevée ; df0687b « fusion » : relevée ; 738d478 « contre-épreuve tardive » : relevée ; une autre fusion (abcdef1) à côté de 738d478 : relevée, 738d478 seule excusée | conforme |
| La table n'excuse rien d'autre (sur le dépôt de la copie) | fusion fabriquée par `git commit-tree HEAD^{tree} -p HEAD -p 4ea1b21`, puis `--taches` ; puis la contre-épreuve de P1 lue à 3d8e419 (case réécrite dans la copie), puis `--taches` | `ok: false`, seule violation `fusion` 6df1396 ; puis `ok: false`, seule violation `contre-épreuve tardive` 3d8e419 (P1). Les cinq excusées restent les mêmes | conforme |

## 2. Mutations

Dans la copie, une à la fois, chacune remise après ; `node --test tests/verif-j3.test.mjs` (24 essais), puis
`verif-j3 --taches`.

| Mutation | Essais | Sort |
|---|---|---|
| M1 entrée 738d478 ôtée | 2 sur 24 : n° 18 (74 (a), liste) et n° 24 (129 (a)) ; `--taches` relève `fusion` 738d478 | prise |
| M2 entrée df0687b ôtée | 2 sur 24 : n° 18 et n° 24 ; `--taches` relève `contre-épreuve tardive` df0687b | prise |
| M3 738d478 sous « contre-épreuve tardive » | 1 sur 24 : n° 24 ; `--taches` relève `fusion` 738d478 | prise |
| M4a décision de 738d478 en « 129 (b) » | 1 sur 24 : n° 24 | prise |
| M4b décision de df0687b en « 129 (b) » | 1 sur 24 : n° 24 | prise |
| X1 (à moi) une entrée « fusion » excuse toute fusion (le filtre de la table) | 2 sur 24 : n° 14 (chaque manquement est relevé) et n° 17 (69 (f), une fusion reste relevée) | prise |
| X2 (à moi) une entrée 129 (a) excuse toute violation de sa règle (toute contre-épreuve tardive, toute fusion) | 3 sur 24 : n° 14, 17 et 18 (74 (a) : la table du code n'excuse pas une autre contre-épreuve tardive) | prise |
| X3 (à moi) une entrée de plus : 4ea1b21 (la vraie contre-épreuve de R7) sous « contre-épreuve tardive » | 1 sur 24 : n° 18 (liste entière des commits) | prise |
| X4 (à moi) une entrée 129 (a) excuse son commit sous toute règle (code qui nomme la décision) | 0 sur 24 ; `--taches` inchangé | survit ; équivalente sur l'historique (738d478 et df0687b n'ont aucune autre violation) ; la règle générale « même commit, même règle » est gardée par le n° 18 sur des entrées fabriquées ; non comptée comme défaut |
| X5 (à moi) les fusions ne sont plus lues (`git log --no-merges` dans `lireCommits`) | 0 sur 24 ; `--taches` `ok: true`, et 738d478 disparaît des excusées | survit, non équivalente : m1 |

Pour X5, l'assertion proposée au § 3 (m1), ajoutée dans la copie : 24 sur 24 sans mutation, 1 échec sur 24 (n° 24)
sous X5.

## 3. Verdict : tenu

Les deux violations de la fusion sont excusées, chacune sous sa seule règle et sous sa seule décision ; toute autre
violation, du même commit sous une autre règle ou d'un autre commit sous la même règle, reste relevée, en synthétique et
sur l'historique réel de la copie. L'ordre essais puis code est tenu (b4620d3 vu échouer 2 sur 2 sur le code de 738d478).
Les mutations demandées sont toutes prises.

- **Bloquants** : aucun.
- **Majeurs** : aucun.
- **Mineurs** :
  - m1 : l'essai 129 (a) vérifie sur le dépôt que 738d478 et df0687b ne sont pas dans `violations`, mais pas qu'elles
    sont dans `excusees` (les essais 74 (a) et 123 (c) le font pour les leurs). X5 (fusions non lues) survit : la règle
    « fusion » pourrait s'éteindre sur le dépôt sans qu'un essai le voie. Assertion proposée, vue prendre X5 :
    `assert.deepEqual(sortie.excusees.filter(x => x.decision === '129 (a)').map(x => [x.regle, x.commit]).sort(), [['contre-épreuve tardive', 'df0687b'], ['fusion', '738d478']], c.stdout);`
  - m2 : df0687b n'est pas le commit de la contre-épreuve de R7 (4ea1b21), mais le hash que verif-j3 lit dans sa case
    (« juste après df0687b ») ; la raison de l'entrée et la ligne du registre disent « la contre-épreuve de R7 (df0687b) »
    sans le dire. Pour T2 (74 a), le hash avait été reporté dans la case. Sans effet sur le contrôle : 4ea1b21 se lit
    aussi après dc4eccb.
