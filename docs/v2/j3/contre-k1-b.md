# Seconde contre-épreuve du lot K1 du J3 (corrections de K1-1)

Tâche éprouvée : la reprise de K1-1 après sa première contre-épreuve (`docs/v2/j3/contre-k1.md`, 4a7f5e7, « non tenu »).
Commits : 4b0a8b2 (essais seuls), 135924b (code), 074f4f6 (essai seul), b8da0d3 (code), 1affc02 (rapport
`docs/v2/j3/lot-k1.md` § 9, relevés, budget, registres). Branches de batteries : b81eaae
(`batteries/j3-k1-2026-12-11-reprise`, run 48767322678) et 3aa273a (`batteries/j3-k1-2026-12-11-refus`, run
48767352421).

Agent : l'agent des contre-épreuves, qui n'a écrit aucun commit du lot K1. Copie propre :
`git -C /home/user/plasmode-j3 worktree add --detach /tmp/contre-k1b 1affc02`. Deux copies jetables, retirées à la fin :
une à 4b0a8b2 puis 074f4f6 pour voir les essais en échec, une à 1affc02 pour les mutations. Cahier lu : § 0.1, § 0.8,
§ 0.9 (décisions 58 à 65, surtout 62), § 7, § 7.1 (P5 § 8.1 à 8.3), § 8 (P5 § 9).

**Verdict : tenu.** Les huit corrections de code (D1 à D8) et celle du rapport (D9) se reproduisent sur 1affc02, comme
la faute neuve de `releve-ci` (tâche sautée). Chaque essai a été commis seul et vu en échec avant son code. Chaque
correction a sa mutation, et chacune fait échouer son essai. La Vérification de `j3` ne relève plus que les six échecs
de la dette, sur 135924b comme sur 1affc02. Il reste trois défauts mineurs (§ 4), à reprendre dans la tâche T1, qui
touche les mêmes fichiers (décisions 62 a et e). Aucun n'est bloquant ni majeur.

## 1. Chaque défaut de contre-k1.md, rejoué sur 1affc02

| Défaut | Reproduction rejouée (commande) | Constat sur 1affc02 | Verdict |
|---|---|---|---|
| **D1** (majeur) l'essai J3-111 échouait dans la Vérification de `j3` (clone à un seul commit) | `gh api repos/…/actions/runs/48767268167/jobs`, puis `actions/jobs/149922074919/logs` (135924b) ; de même pour les runs 48769744865 (poussée de 1affc02, tâche 149930516408) et 48770217378 (1affc02, événement pull_request, base v2) | `fetch-depth: 0` au checkout. 135924b : `# tests 1516`, `# fail 6` ; 1affc02 (les deux runs) : `# tests 1517`, `# pass 1511`, `# fail 6`, `# skipped 0`, `# todo 0`. Les six échecs sont ceux de la dette, et eux seuls (324, 325, 419, 421, 422, 1438) ; `ok 1462 - J3-111 : l'historique se lit par git log` | tenu |
| **D2** (majeur) J3-108 inscrit « passe » sur une lecture non tranchée | `docs/v2/j3/criteres.json` lu ; `node tools/verif-j3.mjs --registre --cahier <cahier>` | J3-108 est « en cours ». La valeur dit « seuils 1 et 2 tenus », et « seuil 3 non tenu à la lettre, au directeur ». La phrase « aucune mesure de durée écrite par le workflow » n'apparaît plus, ni dans le registre ni dans l'en-tête de batteries-j3.yml. Registre : `ok: true`, 114 critères (109 « a faire », 5 « en cours », aucun « passe ») | tenu (voir m3 au § 4) |
| **D3** une case sans lieu échappait à J3-110 | `echo '{"lot":"l8","cases":[{"critere":"J3-64","automate":"expert","graines":[1,25]}]}' \| node tools/verif-j3.mjs --batteries -`, de même pour `J3-73c`, `"lieu":null` et `"lieu":0` ; plan de d426986 | « plan : case J3-64 sans lieu … », code 1 (de même pour J3-73c et `null`) ; `lieu inconnu 0`, code 1 ; le plan de d426986 reste accepté (code 0, lieux eveil et contact) ; une case à Carmin reste refusée avec ses trois raisons | tenu |
| **D4** une contre-épreuve inscrite avant sa tâche était acceptée | mon script (registre fabriqué Z-1, Y-1 ; `verifierTaches`) ; `node tools/verif-j3.mjs --taches` | contre-épreuve avant la tâche, puis entre ses commits : `["contre-épreuve prématurée"]` ; après : `[]` ; après la tâche suivante : `["contre-épreuve tardive"]`. Sur le dépôt : code 1, et un seul manquement, 09a7fe2 de P0 ; P0-2 et K1-1 sont en attente | tenu (voir m1) |
| **D5** la mutation MC6 (empreinte ôtée) survivait | MC6 dans la copie jetable de 1affc02 | 1 échec sur 9 (« J3-108 compare l'empreinte ») ; une empreinte changée sur une seule des 25 vraies lignes de J1-11 donne `egales 24`, un écart | tenu |
| **D6** les lignes en double étaient comptées une fois | mon script sur les vraies lignes (`k1-2026-12-11/J1-11-…` et `conteneur-J1-11-…`) ; `node tools/releve-ci.mjs --run 48759282472 --comparer J1-11-eveil-ecran-1-25 <25 lignes du conteneur en double>` | CI en double : 25 écarts (`double: "ci"`) ; une ligne du conteneur en double : 1 écart ; normal : 25 égales, 0 écart. `--comparer` sur le fichier en double : code 1 ; sur le vrai fichier : code 0, 25 égales | tenu |
| **D7** l'échec de `arene --agreger` était masqué | journaux des tâches 149922263657 (plan) et 149922474827 (agreger) du run 48767322678 ; `bash -e -o pipefail -c 'false \| sed s/^/x/'` ; `bash -e -o pipefail -c 'm=$(false); echo apres'` | `shell: /usr/bin/bash --noprofile --norc -e -o pipefail {0}` à chaque étape des deux tâches. Les deux commandes rendent 1 (une substitution dans une affectation fait échouer l'étape). Sans variable, `bash -e -c 'echo "m=$(false)"'` rend 0 : d'où la matrice lue dans `m` | tenu |
| **D8** la tâche plan ne vérifiait pas que la branche n'ajoute que `batteries/plan.json` | runs 48767322678 et 48767352421 lus par `gh api` (tâches et journaux) ; `git diff --stat 135924b b81eaae`, `git diff --stat b81eaae 3aa273a` | b81eaae = 135924b plus `batteries/plan.json` seul ; journal : `{"base":"origin/j3","ok":true,"fichiers":["batteries/plan.json"],"refus":[]}`, puis `--batteries` et la matrice. 3aa273a ajoute `batteries/de-trop.txt` : « branche refusée : … batteries/de-trop.txt », `exit code 1`, et la tranche et agreger sont sautées. Aucune Vérification n'a tourné sur ces deux branches (`gh api …/actions/runs?created>=…`) | tenu (voir m2) |
| **D9** les nombres d'essais du rapport étaient faux | `grep -c '^test('` sur les sept fichiers | 9, 4, 14, 7, 7, 2, 2, soit 45 : c'est le compte du § 9.1 de lot-k1.md. Le § 3 dit 35 au premier passage, avec `verif-j3.test.mjs` à 11. Mais les comptes de mutations du § 9.3 ne se reproduisent pas tous : voir m1 | tenu (voir m1) |
| Faute neuve : `releve-ci` lisait le journal d'une tâche sautée (HTTP 404) | `node tools/releve-ci.mjs --run 48767352421 --sortie <tmp>` et `--run 48767322678`, puis `diff -r` avec `docs/v2/j3/batteries/k1-2026-12-11-{refus,reprise}/` | code 0 pour les deux runs ; les fichiers sont identiques à ceux qui sont commis | tenu |

J3-108, sur la reprise : `node tools/releve-ci.mjs --run 48767322678 --comparer J2-38-contact-scripte-1-1 <ligne de la
graine 1 de conteneur-J2-38-contact-scripte-1-2.jsonl>` rend `{"lignesCI":1,"egales":1,"ecarts":[]}`, avec le code 0.

## 2. L'essai précède le code

- `git show --stat` : 4b0a8b2 ne touche que quatre fichiers sous `tests/` (123 lignes ajoutées) ; 074f4f6 ne touche
  que `tests/releve-ci.test.mjs` ; 135924b et b8da0d3 portent le code (`tools/`, `.github/`, `docs/`) ; 1affc02 ne
  touche que `docs/`.
- `git diff 4a7f5e7 1affc02 -- tests` : seulement des ajouts (aucune ligne retirée), en fin de fichier. Aucun essai
  existant n'est modifié, sauté, renommé ni retiré. Rien n'a changé sous `src/` (`git diff --stat 4a7f5e7 1affc02 -- src` est vide).
- Copie à 4b0a8b2, `node --test` fichier par fichier : workflows-j3 3 échecs sur 7 (D1, D7, D8), verif-j3 3 sur 14 (D3,
  D4, D8), releve-ci 1 sur 8 (D6), criteres-j3 1 sur 7 (D2). Cela fait 8 sur 36, comme le dit l'auteur. L'essai de D5
  passait déjà, ce que l'auteur dit aussi.
- Copie à 074f4f6 : releve-ci 1 échec sur 9, `error: 'gh api repos/depot/plasmode/actions/jobs/2/logs : gh: HTTP 404'`.

## 3. Mutations des corrections

Appliquées une à une dans la copie jetable de 1affc02 par un script à moi, puis rendues (`git status --porcelain` vide à
la fin) :

| Mutation | Essais lancés | Résultat |
|---|---|---|
| D1 : `fetch-depth: 0` ôté de verification.yml | tests/workflows-j3.test.mjs | 1 échec sur 7 : prise |
| D2 : J3-108 remis « passe » | tests/criteres-j3.test.mjs | 2 sur 7 (l'essai de D2, et la table rendue) : prise |
| D2 bis : J3-108 « passe », avec `"decision": "décision 62 (e)"`, table rendue par `--criteres-md` | tests/criteres-j3.test.mjs ; `--registre` | 0 sur 7 ; registre `ok: true`, 1 « passe » : **survit** (m3) |
| D3 : ancienne garde (case sans lieu acceptée) | tests/verif-j3.test.mjs | 1 sur 14 : prise |
| D4 : règle « contre-épreuve prématurée » ôtée (`if (false)`, puis ligne supprimée) | tests/verif-j3.test.mjs | 1 sur 14 : prise |
| D4 bis : à la borne, `pc <= t.p1` devient `pc < t.p1` | tests/verif-j3.test.mjs | 0 sur 14 : **survit** (m1) |
| D4 ter : borne au premier commit, `pc < t.p0` | tests/verif-j3.test.mjs | 1 sur 14 : prise |
| D5 (MC6) : `empreinte` ôtée par `sansTemps` | tests/releve-ci.test.mjs | 1 sur 9 : prise |
| D6 : doublons ignorés | tests/releve-ci.test.mjs | 1 sur 9 : prise |
| D7 : `defaults: run: shell: bash` ôté | tests/workflows-j3.test.mjs | 1 sur 7 : prise |
| D7 bis : matrice écrite par `echo "matrice=$(node …)"` | tests/workflows-j3.test.mjs | 1 sur 7 : prise |
| D8 : étape `--branche origin/j3` ôtée de la tâche plan | tests/workflows-j3.test.mjs | 1 sur 7 : prise |
| D8 bis : `verifierBranche` accepte d'autres fichiers | tests/verif-j3.test.mjs | 1 sur 14 : prise |
| D8 ter : plan absent accepté | tests/verif-j3.test.mjs | 1 sur 14 : prise |
| D8 quater : base inconnue acceptée | tests/verif-j3.test.mjs | 1 sur 14 : prise |
| D8 quinquies : `git diff <base>..HEAD` (deux points) au lieu de `<base>...HEAD` | tests/verif-j3.test.mjs | 0 sur 14 : **survit** (m2) |
| Faute neuve : le journal d'une tâche sautée est lu | tests/releve-ci.test.mjs | 1 sur 9 : prise |

## 4. Défauts

### Bloquants et majeurs

Aucun.

### Mineurs

- **m1. D4 à la borne : la mutation `pc < t.p1` survit, et les comptes du § 9.3 de lot-k1.md ne se reproduisent pas.**
  Si la contre-épreuve cite le dernier commit de sa tâche (pc égal à t.p1), la tâche s'éprouverait elle-même. Elle est
  refusée par `pc <= t.p1`, mais aucun essai ne joue ce cas : la mutation laisse passer les 14 essais. Le § 9.3 écrit
  « à la borne, `pc < t.p1` (2) ». Il écrit aussi 3 échecs pour « contre-épreuve prématurée ôtée », « case sans lieu
  acceptée » et pour les trois mutations de `--branche`. J'en compte 1 pour chacune, sur `node --test
  tests/verif-j3.test.mjs` (`# fail 1`). **Attendu** : dans l'essai de D4, un registre où la contre-épreuve pointe le
  dernier commit de sa tâche, refusé comme « contre-épreuve prématurée » ; et le § 9.3 corrigé.
- **m2. D8 : la forme à trois points n'est tenue par aucun essai.** Avec `<base>..HEAD`, une branche de batteries partie
  d'une tête de `j3` serait refusée dès que `j3` avance. C'est le cas ordinaire du § 8.1 : une batterie en CI pendant
  qu'une tâche avance. Je l'ai rejoué sur la vraie branche. Dans une copie à b81eaae (partie de 135924b),
  `node tools/verif-j3.mjs --branche 1affc02` rend `ok: true`, avec `batteries/plan.json` seul. Sous la mutation, il rend
  `ok: false` et liste `docs/v2/j3/batteries/budget.md` et les relevés de 1affc02. Le code est juste. **Attendu** : un
  essai où la base a avancé depuis la création de la branche, par exemple dans un dépôt git temporaire, ou sur les
  commits réels b81eaae et 1affc02 si le clone de la Vérification les porte.
- **m3. L'essai de D2 accepte « passe » sur toute décision citée, et la décision 62 (e) ferme cette porte.** L'essai lit
  le journal du run cité. Il accepte « passe » si ce journal ne porte aucune durée, ou si le champ `decision` contient
  le mot « décision ». Dans la mutation D2 bis, J3-108 « passe » sur le run 48759282472, dont les journaux portent
  `temps`, `tempsCalcul` et `heures`, avec `"decision": "décision 62 (e)"` : l'essai et `--registre` l'acceptent. Or la
  décision 62 (e) prend la voie (b) : le workflow n'écrit plus aucune durée, et une nouvelle poussée ferme J3-108.
  **Attendu** : dans T1, qui applique 62 (e), J3-108 ne passe que sur le journal d'un run sans durée ; la seconde
  branche de l'essai est ôtée, ou bornée à une décision qui la nomme. C'est un resserrement, pas un affaiblissement.

## 5. La décision 62 et ce qui est déjà commis

Les questions de K1 sont tranchées par la décision 62 (§ 0.9). Je ne les compte pas comme défauts. Voici, point par
point, si ce qui est commis à 1affc02 les contredit :

- **(a) Essais de fumée des outils de diagnostic** (tâche T1). Pas de contradiction : `verif-j3 --taches` relève
  toujours 09a7fe2 de P0, sans exemption. À noter : ce manquement est inscrit dans l'historique, et aucun essai ajouté
  plus tard ne l'effacera. Au contrôle final, `--taches --final` le relèvera encore (voir § 6).
- **(b) Une tâche d'essais seuls est en attente, pas en manquement.** Conforme : P0-2 figure dans les `attentes` de
  `--taches`.
- **(c) Le plafond porte sur les essais et les batteries ensemble.** Les chiffres sont conformes : le total de 25,71
  heures-cœur compte les deux. Je l'ai recalculé : batteries 62 + 28 + 6 = 96 s, soit 0,107 ; essais 15,36 + 9,28 +
  0,047, soit 24,69 ; Vérification d'essai 0,91 ; K1 138 s, soit 0,153. Mais budget.md écrit encore que la question
  « est une question au directeur ». Cette phrase est périmée, à reprendre par la prochaine tâche qui touche budget.md.
- **(d) Les lieux de l'acte I sont livrés tant que leurs données ne changent pas.** Conforme : `verifierPlan` refuse un
  lieu de l'acte I dont `src/logique/lieux/<lieu>.json` a changé depuis b63cc08.
- **(e) J3-108, voie (b).** Ce n'est pas encore fait, et c'est attendu : 62 (e) va à T1 (décision 65). Le registre dit
  « en cours », ce qui ne contredit pas la décision. Mais l'en-tête de batteries-j3.yml et budget.md disent encore que le
  seuil 3 est « au directeur ». Les relevés de la reprise (`tache.jsonl`, `verdict.jsonl`) portent encore `tempsCalcul`,
  `temps` et `heures`. T1 retire tout cela, et resserre l'essai (m3).
- **(f) Toute case nomme son lieu.** Conforme : c'est la correction de D3.

## 6. npm test, vérification, au directeur

- `nice -n 19 npm test` dans la copie propre à 1affc02, sous charge : charge 0,02 au départ, 3,59 à la fin (4,52 sur
  5 min), sur 4 cœurs, 880 s. Résultat : `# tests 1517`, `# pass 1511`, `# fail 6`, `# cancelled 0`, `# skipped 0`,
  `# todo 0`. Les six échecs sont ceux de la dette nommée, et eux seuls : 324 et 325 (coupe de tronc contournée, vraie
  boucle), 419 (exploration clairsemée), 421 et 422 (famine du tiers lointain, graines 1 à 5 et 1 à 20), 1438 (« trésor :
  à deux nutriments … base de non-régression prise à 05807ab »). Aucun intermittent R2.
- `nice -n 19 npm run verifier` : « vérification : 188 fichiers, syntaxe correcte ».
- Le diff ne contient aucun nom de personne ni d'appareil : sur les lignes ajoutées de 4a7f5e7 à 1affc02, la seule
  occurrence est le nom du dépôt, dans les relevés, comme avant.
- **Au directeur.** (1) Le manquement 09a7fe2 de P0 sous J3-111 est permanent. Proposition : le contrôle final le cite
  avec la décision 62 (a) au lieu de le compter comme une faute neuve, et l'outil ne change pas. (2) Rien d'autre :
  m1 à m3 se reprennent dans T1, qui touche tools/verif-j3.mjs, l'essai de D2 et J3-108.
- **Registre.** La ligne de cette contre-épreuve remplace la ligne « à faire » de K1-1 dans `docs/v2/j3/taches.md`.
  Son commit, « v2 : contre-épreuve, corrections de K1 », ne peut pas citer son propre hash. La tâche suivante (T1) le
  reporte dans la colonne « Premier commit » avant son premier commit, comme 4a7f5e7 l'a été à la reprise de K1-1.
  D'ici là, `verif-j3 --taches` tient K1-1 en attente (« contre-épreuve sans commit dans l'historique »).
