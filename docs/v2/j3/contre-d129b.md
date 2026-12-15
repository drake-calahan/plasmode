# Contre-épreuve de D129-b (décisions 129 (b) et 143 du J3 : la fusion d'ui-u1 dans j3, FUSIONS_EXTERIEURES)

**Tâche éprouvée.** D129-b, du directeur : be2281b (fusion d'ui-u1, lots U1a à U1e, dans j3, conflits résolus à la main ;
l'essai du marqueur de raid de `tests/lentilles-acte2.test.mjs` refondu sur la forme U1, 143 e), 1340bff (essais seuls,
`tests/verif-j3.test.mjs`), 818cd1c (code, `tools/verif-j3.mjs` : entrée be2281b « fusion » à `EXCEPTIONS_TACHES`, table
`FUSIONS_EXTERIEURES`, `sansBranchesExterieures`), 447a47e (ligne D129-b du registre `docs/v2/j3/taches.md`). J3-111 doit
lire j3 sans les commits de be2281b^1..be2281b^2, garder la fusion (excusée sous « fusion », 129 b) et rien ôter de j3.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de D129-b.

**Copie jetable.** `git worktree add --detach /tmp/contre-d129b 447a47e`, mise à 1340bff puis à 4cd3134 (la tête d'ui-u1)
le temps d'un rejeu, et rendue à 447a47e ; retirée à la fin par `git worktree remove --force`. Tout sous `nice -n 19`.
Chaque mutation est remise après son essai (copie propre, `git status --short` vide à la fin). Mes scripts sont restés au
bloc-notes de la session.

## 1. Points

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Portée des commits | `git diff --stat be2281b 1340bff`, `1340bff 818cd1c`, `818cd1c 447a47e` | 1340bff : `tests/verif-j3.test.mjs` seul (+37 −2), son parent est be2281b, donc son code est celui de la fusion ; 818cd1c : `tools/verif-j3.mjs` seul (+25 −2) ; 447a47e : `docs/v2/j3/taches.md` seul (+1) | conforme |
| Essais vus en échec sur le code de be2281b | à 1340bff : `node --test tests/verif-j3.test.mjs` | 2 échecs sur 26 : n° 18 (74 (a), liste des commits de la table) et n° 25 (129 (b) et 143, essai neuf). L'assertion du m1 de contre-d129 (n° 24) passe déjà : c'est une garde neuve sur un état déjà vrai, vue prendre X10 ci-dessous | conforme (2 sur 26, comme dit au registre) |
| Essais au bout | à 447a47e : `node --test tests/verif-j3.test.mjs` | 26 sur 26 | conforme |
| J3-111 au bout | à 447a47e : `node tools/verif-j3.mjs --taches` | code 0, `ok: true`, `violations: []` ; excusées : 738d478/fusion/129 (a), be2281b/fusion/129 (b), 09a7fe2, f68eda0, 7ece9fa, df0687b ; attentes : P0-2 et D129-b (sa contre-épreuve, celle-ci) | conforme |
| Ce que le filtre ôte | `sansBranchesExterieures(lireCommits())` contre `git rev-list be2281b^1..be2281b^2`, `--first-parent b63cc08..HEAD`, `b63cc08..be2281b^1` | 916 commits lus depuis b63cc08, 805 gardés, 111 ôtés = exactement les 111 de be2281b^1..be2281b^2 (49b6aa2, lot U1a, 14/12 19:26, à 4cd3134, seconde contre-épreuve d'u1e) ; tous ont U1 ou u1 au sujet ; aucun n'est sur la ligne des premiers parents de j3, aucun n'est atteint depuis be2281b^1 ; la fusion be2281b est gardée. Base commune : 63f7fb1 (la tête de j3-murs, P1), donc aucun commit de v2 hors U1 n'est ôté | conforme |
| Sans le filtre | `verifierTaches` sur les 916 | 64 violations : 63 « commit hors tâche » et 1 « essais avant le code » sur 1fa4fd2 (R9b-1) ; aucune ne porte sur un commit de j3. Des 111 commits d'ui-u1, 19 ne touchent que docs/ ; des 92 commits de code, 63 sont hors de tout intervalle de tâche et 29, lus par leur date, tombent dans un intervalle de j3 (R8-1 : 2, R9-1 : 15, R9b-1 : 4, I4-1 : 8) : sans le filtre ils y seraient comptés en silence, et l'un d'eux précède le premier essai de R9b-1. Avec le filtre : 0 violation, aucun commit d'U1 dans un intervalle | conforme (voir o1) |
| La fusion n'est pas lue comme du code | `git log --name-only` (lireCommits) | une fusion n'y a pas de fichiers : be2281b n'est relevée que sous « fusion », excusée ; ses lignes résolues à la main ne passent pas par la règle des essais d'abord (143 e l'accorde pour la refonte de l'essai du raid) | conforme |
| Sonde des mutations d'I4 | depuis le dépôt : `node tools/sondes/mutations-i4.mjs /tmp/contre-d129b` (et `--verifier`) | 22 prises sur 22, chaque motif trouvé une fois ; M1 (le marqueur de menace sans le raid) gardé tel quel (143 e) et pris (1 sur 8, lentilles-acte2 n° 8) ; 44 s | conforme |

## 2. Mutations du code de D129-b

Dans la copie, une à la fois, chacune remise après ; `node --test tests/verif-j3.test.mjs` (26 essais), puis
`verif-j3 --taches`.

| Mutation | Essais | `--taches` | Sort |
|---|---|---|---|
| M1 entrée be2281b ôtée d'`EXCEPTIONS_TACHES` | 2 sur 26 : n° 18 (74 (a), liste) et n° 25 | `fusion` be2281b relevée | prise |
| M2 `FUSIONS_EXTERIEURES` vidée | 1 sur 26 : n° 25 | 64 violations (63 hors tâche, essais avant le code 1fa4fd2) | prise |
| M3a décision de l'exception be2281b en « 129 (a) » | 2 sur 26 : n° 24 (m1 de contre-d129) et n° 25 | inchangé (ok) | prise |
| M3b décision de `FUSIONS_EXTERIEURES` en « 143 (b) » | 1 sur 26 : n° 25 | inchangé (ok) | prise |
| M4 le filtre ôte aussi la fusion | 1 sur 26 : n° 25 | ok, mais be2281b disparaît des excusées | prise |
| M5 le filtre ôte fusion^1 entier (`rev-list m^1 m^2` : tout j3 avant la fusion) | 5 sur 26 : n° 17, 18, 19, 24, 25 | 55 « commit absent » | prise |
| X1 (à moi) l'ordre inversé, `m^2..m^1` (ôte les commits de j3 depuis la base commune) | 2 sur 26 : n° 24, 25 | 104 violations (commit absent, hors tâche) | prise |
| X2 (à moi) le signe du filtre inversé (ne garde que la branche) | 5 sur 26 : n° 17, 18, 19, 24, 25 | 148 violations | prise |
| X3 (à moi) le filtre qui n'ôte rien (`return commits`) | 1 sur 26 : n° 25 | 64 violations | prise |
| X4 (à moi) la ligne de commande sans le filtre (`principal`) | 1 sur 26 : n° 25 | 64 violations | prise |
| X5 (à moi) la fusion cherchée parmi les commits à un parent (`parents === 1`) | 1 sur 26 : n° 25 | 64 violations | prise |
| X9 (à moi) be2281b inscrite sous « commit hors tâche » au lieu de « fusion » | 1 sur 26 : n° 25 | `fusion` be2281b relevée | prise |
| X10 (à moi) les fusions non lues (`--no-merges` dans `lireCommits`), le X5 de contre-d129 | 2 sur 26 : n° 24, 25 | 64 violations ; 738d478 et be2281b hors des excusées | prise (le m1 de contre-d129 est fait) |
| X11 (à moi) le filtre ôte aussi fusion^1 seul (e91abf0, la contre-épreuve d'E3b) | 1 sur 26 : n° 25 | ok | prise |
| X6 (à moi) sans la condition `parents > 1` | 0 sur 26 | inchangé | survit ; équivalente : be2281b est une fusion ; sur une entrée qui nommerait un commit simple, la mutée lèverait une erreur (`rev-list h^1..h^2`) au lieu de passer |
| X7 (à moi) oubli d'état : `otes` remis à neuf à chaque entrée de la table | 0 sur 26 | inchangé | survit ; équivalente sur la table d'aujourd'hui (une seule entrée), non sur une table de deux : m1 |
| X8 (à moi) `rev-list --first-parent m^1..m^2` | 0 sur 26 | inchangé | survit ; équivalente : ui-u1 n'a aucune fusion entre 63f7fb1 et 4cd3134 |
| X12 (à moi) la fusion absente de la liste traitée quand même (`m = { hash: f.commit }`) | 0 sur 26 | inchangé | survit ; équivalente : une branche dont la fusion n'est pas dans l'intervalle lu n'y a aucun commit |

## 3. La résolution des conflits de be2281b

Relu : `git show be2281b --cc` sur `src/interface/hud.js`, `ecran-j2.js`, `lentilles.js`, `vue-ecran.js`,
`src/jeu/principal.js`, `docs/v2/trame.md`, et `git diff be2281b^1 be2281b -- tests/lentilles-acte2.test.mjs`. Contrôle
mécanique : pour ces sept fichiers, chaque ligne ajoutée d'un côté depuis la base commune 63f7fb1 (j3 : I4 et ce qui a
précédé ; ui-u1 : U1a à U1e) est cherchée dans le résultat. Seules manquent les lignes d'un conflit, et chacune est
réunie dans sa ligne résolue. Des 16 fichiers que `--cc` montre, seuls ces sept portent des lignes qui ne sont chez aucun
parent (hud.js 5, lentilles-acte2 6, trame.md 4, ecran-j2.js 1, lentilles.js 1, principal.js 1) ; les neuf autres
(controle.js, textes/acte1.js et acte2.js, page.js, trame-format.js, trame.js, aides/fabrique-trame.mjs,
trame-format.test.mjs, trame-j2.test.mjs) sont des fusions propres.

- **Marqueur de menace** (hud.js) : l'ordre est annonces de la trame (Scalpel, puis Lampe annoncée ou allumée, forme U1a
  avec `mot`, `titre`, `ligne`, `reste`), menaces datées du lieu (U1e, 138 a : avant le tic d'annonce, `prevue`), raid
  (I4, épingle de genre 10), Vigilance (forme U1). Rien n'est perdu : `resteMenace`, les menaces datées, le raid et son
  décompte, la Vigilance y sont. Le raid passe par `marqueurRaid` : `{ genre, texte }` d'I4, plus `mot: 'Menace'`,
  `titre` = le texte, `ligne: ''`, `reste: 0` (comme la Vigilance d'U1). `modeleJ2` passe toujours `lieuEcran.menaces`.
- **Étiquettes de la toile** (ecran-j2.js) : la police et la hauteur à l'échelle (U1a, U1-1) et le paramètre `ton` (I4, le
  Front commun) réunis dans la même ligne ; le Front commun, la pastille du Troc, la grille à 2 colonnes, la feuille de
  Troc sous le fantôme (I4) et la feuille en cartes (U1c) sont là ; les menaces passent par `tracerMenace` (U1a).
- **Feuilles** (hud.js) : la feuille de la rivale à l'acte I garde `u1` (U1d, la borne de l'Humeur) ; à l'acte II, celle
  d'I4 (`feuilleRivaleActe2`) ; Troc, Tribut, `confirmerInactif` (I4) et `modeleJ2` d'U1 (u1, pause, `placePouls`) réunis.
- **Imports** (hud.js, lentilles.js, principal.js) : réunis (`chargerContres` et `ecranDuLieu` ; `resteMenace`,
  `celluleAzur`, `etatAzur`, `relationsDe`, `contactAvec`).
- **vue-ecran.js** : `greffesPortees` (E3) et les fonctions d'Azur d'U1c à U1e (`celluleAzur`, `etatAzur`, `choixAzur`,
  `suivreAzur`, `repereAzur`, `celluleDeliee`) côte à côte.
- **trame.md** : les lignes 23, 24, 39 et 45 de j3 (greffes, Troc proposé, relations, aperçu du Troc) aux décalages d'U1a
  (+8 : 9 796, 9 956, 14 972, 17 388 + kN), l'errata d'U1a et le paragraphe du raid de R9 gardés.
- **L'essai du marqueur de raid** (lentilles-acte2, n° 8) : les deux `deepEqual` comparent l'objet entier ; la forme
  d'avant (`{ genre: 'raid', texte: 'Raid · 0:18' }` et `… 'Raid en cours' }`) est citée en commentaire ; genre et texte y
  gardent leurs valeurs et quatre clés s'ajoutent : au moins aussi fort. H1 (`mot` vide) et H2 (la forme d'I4 rendue)
  le font échouer.

Mutations de la résolution, une à la fois, jugées par les 47 fichiers du § 4 (367 essais) :

| Mutation | Essais | Sort |
|---|---|---|
| H1 le raid sans `mot` | 1 (lentilles-acte2 n° 8) | prise |
| H2 le raid à la forme d'I4 (`{ genre, texte }`) | 1 (lentilles-acte2 n° 8) | prise |
| H5 les menaces datées non passées (`modeleJ2`) | 1 (menace-u1e, U1e (a)) | prise |
| E1 l'étiquette sans `ton` | 1 (lentilles-acte2, J3-87) | prise |
| E4 la ligne du Front commun ôtée | 1 (lentilles-acte2, J3-87) | prise |
| H3 le raid avant le Scalpel et la Lampe | 0 | survit : m3 |
| H4 la Vigilance avant le raid | 0 | survit : m3 |
| H6 la feuille de la rivale à l'acte I sans `u1` | 0 | survit : m2 (survit aussi à 4cd3134) |
| E2 l'étiquette en 14 px fixe (sans l'échelle) | 0 | survit : m2 (survit aussi à 4cd3134) |
| E3 les menaces de la toile à la forme d'avant U1 (sans `tracerMenace`) | 0 | survit : m2 (survit aussi à 4cd3134) |
| H7 `m.fantome.inactif` toujours faux | 0 | survit ; hunk venu de j3 sans conflit : trou d'I4 (`confirmerInactif` est essayé seul, rivale-acte2, pas son branchement), hors de D129-b |

## 4. Essais et vérifications rejoués

À 447a47e, sous `nice -n 19` :
- `npm run -s verifier` : code 0 (229 fichiers, syntaxe correcte), 5 s ;
- `node --test` sur 47 fichiers : `tests/verif-j3.test.mjs`, `lentilles-acte2`, `juger-mutation`, `rivale-acte2`,
  `controle-acte2`, et les 42 dont le nom contient ecran, hud, u1, menace ou trame (`ls tests/ | grep -E
  'ecran|hud|u1|menace|trame'`) : **367 essais, 367 passent, 0 échec**, 2 min 12 s. Aucun échec, ni hors dette ni de la
  dette connue. La suite complète n'est pas relancée (la CI la fait).

## 5. Verdict : tenu

La fusion d'ui-u1 est excusée sous « fusion » et sous 129 (b) seulement ; J3-111 ne lit aucun des 111 commits
d'ui-u1, garde la fusion et tous les commits de j3 ; `--taches` est vert. L'ordre essais puis code est tenu (1340bff vu
échouer 2 sur 26 sur le code de be2281b). Toutes les mutations demandées sont prises ; les survivantes du code de D129-b
sont équivalentes sur l'historique. La résolution des conflits ne perd rien de l'un ou l'autre côté ; la refonte de
l'essai du raid cite sa forme d'avant et est plus forte.

- **Bloquants** : aucun.
- **Majeurs** : aucun.
- **Mineurs** :
  - m1 : l'essai 129 (b)/143 ne passe jamais une table de deux fusions à `sansBranchesExterieures` ; X7 (l'ensemble
    `otes` remis à neuf à chaque entrée, seule la dernière branche ôtée) survit, équivalente tant que la table n'a
    qu'une entrée. Assertion proposée (après « sans table, rien n'est ôté »), vue passer sur le code et prendre X7 :
    `const p1 = new Set(git('rev-list', '738d478^1..738d478^2'));`
    `assert.deepEqual(verif.sansBranchesExterieures(tous, { fusions: [{ commit: '738d478' }, ...F], depot: RACINE }).map(c => c.hash), tous.filter(c => !branche.has(c.hash) && !p1.has(c.hash)).map(c => c.hash));`
  - m2 : trois lignes que la fusion a résolues à la main ne sont gardées par aucun essai : `texteRivale({ …, u1 })` de
    la feuille de la rivale à l'acte I (H6), la police à l'échelle des étiquettes de la toile (E2), `tracerMenace` des
    menaces de la toile (E3). La résolution est juste (lue au `--cc`), mais une résolution qui les perdrait passerait.
    Trous hérités d'ui-u1 : les trois survivent aussi à 4cd3134 (297 essais des mêmes noms de fichiers). Assertion
    proposée pour H6, dans l'essai I3 de `tests/hud-j2.test.mjs`, vue passer et prendre H6 :
    `assert.ok(feuilleDe(vue(), { genre: 'rivale', org: 2, x: 80, y: 61 }, { notions: TOUTES, u1: true }).vu.some(l => /Humeur − 1 · au plus \+ 5/.test(l)));`
  - m3 : l'ordre du marqueur de menace (annonces, menaces datées, raid, Vigilance), que la fusion réécrit dans le
    commentaire, n'est tenu par aucun essai : H3 et H4 survivent. Trou hérité d'I4 (l'essai du raid ne pose ni annonce
    ni Vigilance). Il compterait en jeu le jour où une Vigilance non nulle ou une annonce coïncide avec un raid :
    l'essai devrait poser un raid avec une Vigilance non nulle, puis avec une annonce de Scalpel.
- **Observations** :
  - o1 : le cahier (§ 0.30) dit que J3-111 relève « la fusion et 63 commits hors tâche » ; il relève aussi « essais avant
    le code » sur 1fa4fd2 (R9b-1), née du même entrelacement par dates, et 29 commits de code d'U1 tombent sans bruit
    dans les intervalles de R8-1, R9-1, R9b-1 et I4-1. Le filtre ôte le tout ; l'essai n° 25 le tient (il compare la liste
    lue à « tous moins la branche »), mais ne regarde, sans le filtre, que les « hors tâche ».
  - o2 : le raid rend `reste: 0` alors que son décompte est connu ; aucun code ne lit `reste` du marqueur aujourd'hui.
