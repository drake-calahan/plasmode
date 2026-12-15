# Contre-épreuve de D129-c (l'essai 129 (b) et 143 de J3-111 refondu pour la référence de fusion de PR 1)

**Tâche éprouvée.** D129-c, du directeur : 19de434 (essai seul, `tests/verif-j3.test.mjs`, essai « J3-111, décisions
129 (b) et 143 ») et 79862d6 (ligne D129-c du registre `docs/v2/j3/taches.md`). L'assertion sur la sortie de
`verif-j3 --taches` ne refuse plus tout « commit hors tâche » de l'historique, mais seulement une violation qui porte sur
be2281b ou sur un commit d'ui-u1 (be2281b^1..be2281b^2) : sur la référence de fusion de PR 1 (v2 dans main), GitHub
ajoute sa fusion et le commit 529eeda de main.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de D129-c.

**Copies jetables.** `git worktree add --detach /tmp/c129c-j3 79862d6` et `git worktree add --detach /tmp/c129c-fusion
FETCH_HEAD` (après `git fetch origin main`, tête 529eeda), retirées à la fin par `git worktree remove --force`. Chaque
mutation est remise après son essai (`git status --short` vide). Mes scripts sont restés au bloc-notes de la session.

## 1. Points

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Portée | `git diff --stat 19de434^ 19de434`, `19de434 79862d6` | 19de434 : `tests/verif-j3.test.mjs` seul (+5 −1) ; 79862d6 : `taches.md` seul (+1) ; aucun code | conforme |
| Forme d'avant | `git show 19de434` | citée en commentaire, mot pour mot, avec la raison (D129-c) | conforme |
| Sur j3 | à 79862d6 : `node --test tests/verif-j3.test.mjs` ; `node tools/verif-j3.mjs --taches` | 26 sur 26 ; code 0, `ok: true`, 0 violation, attentes P0-2 et D129-c (celle-ci) | conforme |
| Fusion simulée | à 529eeda : `git -c user.name=x -c user.email=x@x merge --no-ff 79862d6` (8528901) | `--taches` : 2 violations, « fusion » 8528901 et « commit hors tâche » 529eeda, aucune sur ui-u1 ni be2281b. Essai refondu : 26 sur 26 ; essai d'avant (`git show 19de434^:tests/verif-j3.test.mjs`) : 1 échec sur 26, n° 25 | conforme |

## 2. Mutations de `tools/verif-j3.mjs`

À 79862d6, une à la fois ; `node --test tests/verif-j3.test.mjs` (26 essais), puis `verif-j3 --taches`.

| Mutation | Essais | `--taches` | Sort |
|---|---|---|---|
| M1 `FUSIONS_EXTERIEURES` vidée | 1 sur 26 : n° 25 | 64 violations (hors tâche, essais avant le code) | prise |
| M2 filtre qui n'ôte rien (`return commits`) | 1 sur 26 : n° 25 | 64 violations | prise |
| M3 filtre qui ôte aussi la fusion | 1 sur 26 : n° 25 | ok, be2281b hors des excusées | prise |
| M4 entrée be2281b ôtée d'`EXCEPTIONS_TACHES` | 2 sur 26 : n° 18, 25 | 1 violation, « fusion » be2281b | prise |
| X1 (à moi) la ligne de commande sans le filtre (`principal`) | 1 sur 26 : n° 25, à la ligne 562, l'assertion refondue elle-même | 64 violations | prise |
| X2 (à moi) la tête d'ui-u1 gardée (`m^1..m^2^`) | 1 sur 26 : n° 25 | ok | prise |
| X3 (à moi) le dernier commit de chaque tâche hors de son intervalle (`i < t.p1`) | 7 sur 26 : n° 13, 14, 15, 17, 18, 21, 26 ; **n° 25 passe** | 52 « commit hors tâche », sur des commits de j3 | prise, mais plus par n° 25 (o1) |

M1 à M3 sont prises par les assertions d'avant l'assertion refondue (table, filtre) ; X1 montre que la refondue mord
seule quand la ligne de commande perd le filtre.

## 3. Verdict : tenu

La refonte ne touche que l'essai, cite sa forme d'avant, passe sur j3 et sur une fusion simulée dans main où l'ancienne
échoue. Les quatre mutations demandées et deux des miennes sont prises par n° 25.

- **Bloquants** : aucun. **Majeurs** : aucun. **Mineurs** : aucun.
- **Observations** :
  - o1 : l'essai n° 25 ne garde plus `--taches` contre un « commit hors tâche » sur un commit de j3 hors d'ui-u1 (X3 le
    passe) ; c'est voulu (la référence de fusion de PR en porte un légitime), et d'autres essais prennent X3. Aucun essai
    ne demande `--taches` vert sur j3 entier : c'est à lire à la main avant chaque contre-épreuve, comme ici.
  - o2 : la ligne D129-c du registre dit « fusion simulée de 79a924a » ; rejouée ici sur 79862d6 : même résultat.
