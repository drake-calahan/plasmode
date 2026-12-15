# Contre-épreuve du lot K1 du J3 (pilotage)

Tâche éprouvée : K1-1 (registre des tâches), commits d5cd365 (essais seuls), 082f206 (code), d3d43e9 (essais renforcés),
95264b3 (rapport `docs/v2/j3/lot-k1.md`, relevés, budget, registre). Branches d'essai : d426986 (`batteries/j3-k1-essai`,
run 48759282472) et 095648b (`essais/j3-k1-essai`, run 48759286397).

Agent : l'agent des contre-épreuves, qui n'a écrit aucun commit du lot K1. Travail fait dans une copie propre
(`git worktree add --detach … 95264b3`), plus une copie jetable pour les mutations et une copie à d5cd365 pour revoir
les essais en échec, retirées à la fin. Cahier lu : § 0.1, § 0.8 (décision 49), § 7.1 (P5 § 8.1 à 8.3), § 8, P5 § 7
(batteries en CI), J3-108 à J3-114 (P5 § 10.F), J3-84, D10 (P5 § 0.3).

**Verdict : non tenu (renvoyé)**, à cause de deux défauts majeurs (§ 3, D1 et D2). Les outils sont justes pour
l'essentiel : J3-108 se reproduit ligne pour ligne, et les mutations nommées par le cahier sont prises. Mais un essai neuf
échoue dans la Vérification de `j3`, et le registre tient J3-108 pour « passe » sur une lecture que le directeur n'a pas
encore tranchée.

## 1. Ce que j'ai rejoué

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| `npm test` (sous charge, 2 à 5 sur 4 cœurs) | `nice -n 19 npm test` dans la copie propre à 95264b3 | 1 507 essais, 1 501 passent, 6 échouent, 825 s. Les six sont ceux de la dette nommée et eux seuls : 324 et 325 (coupe de tronc contournée, vraie boucle), 418 (exploration clairsemée), 420 et 421 (famine du tiers lointain, graines 1 à 5 et 1 à 20), 1434 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun intermittent R2. Ni « skipped » ni « todo ». | tenu au conteneur |
| `npm test` dans la Vérification de `j3` | `gh api repos/…/actions/runs/48762577538/jobs`, puis `actions/jobs/149906014075/logs` | **7 échecs** : les six de la dette, plus l'essai 1458 « J3-111 : l'historique se lit par git log » (`git log b63cc08..8b74c57 : fatal: ambiguous argument`). Reproduit au conteneur sur un clone `--depth 1` de j3 (1 échec sur 11 dans tests/verif-j3.test.mjs). Voir D1. | non reproduit (CI) |
| `npm run verifier` | `nice -n 19 npm run verifier` | « vérification : 188 fichiers, syntaxe correcte » | tenu |
| Essais avant le code | `git show --stat` des quatre commits ; `node --test` des sept fichiers neufs dans une copie à d5cd365 | d5cd365 ne touche que tests/ (13 fichiers) ; 082f206 porte le code ; d3d43e9 ne touche que tests/ (une seule ligne existante changée, une regex resserrée de `/relevé J3-64/` à `/pas de relevé J3-64/`) ; 95264b3 ne touche que docs/. À d5cd365 : `# tests 12`, `# fail 11`, `# pass 1` (le garde de publication.yml et moteurs.yml), comme le dit l'auteur. | tenu |
| Essais existants | `git diff --diff-filter=M --name-only 8b74c57 95264b3 -- tests` | aucun essai existant modifié ; aucun retiré | tenu |
| Données et règles du jeu | `git diff --stat 8b74c57 95264b3 -- src` | rien sous src/ : aucune donnée de lieu, aucune règle, aucune lecture d'état par l'écran | tenu |
| Repris de essais/batteries-j2 | `git diff origin/essais/batteries-j2:<f> HEAD:<f>` | tranche.sh et resume.cjs identiques ; essais.yml et essais-resume.test.mjs : en-tête seul changé | tenu |
| Runs de CI | `gh api …/runs/<id>` puis `…/runs/<id>/jobs` | 48759282472 « Batteries J3 », d426986, succès, 4 tâches de 7 + 15 + 21 + 19 = 62 s, soit 0,0689 heure-cœur à 4 vCPU ; 48759286397 « Essais », 095648b, succès, 3 tâches de 10 + 16 + 16 = 42 s, soit 0,0467 | tenu |
| Branches d'essai | `git diff --stat 082f206 d426986` et `082f206 095648b` | d426986 n'ajoute que `batteries/plan.json`, 095648b que deux `essais/jobs/*.sh` ; le code joué en CI est celui de la tête (`git diff --stat 082f206 95264b3 -- tools src .github essais` est vide) | tenu |
| Aucune Vérification sur les branches d'essai | `gh api "…/actions/runs?created=>=2026-12-10T12:00:00Z"` | aucune Vérification pour `batteries/j3-k1-essai` ni pour `essais/j3-k1-essai` | tenu |
| Lignes « @@ » recomptées | journaux des 7 tâches lus par `gh api …/actions/jobs/<id>/logs` | J1-11 : 25 lignes et une « @@ tache » ; J2-38 : 2 lignes et une « tache » ; agreger : 2 « @@ verdict » ; essais : une « resume.txt » et une `c-*.jsonl` par tâche. La tâche plan imprime `{"lot":"k1","poussee":1,"cases":2,"lieux":["eveil","contact"],"ok":true,"refus":[]}` avant la matrice. | tenu |
| Relevés commis | `node tools/releve-ci.mjs --run <id> --sortie <tmp>`, puis `cmp` avec docs/v2/j3/batteries/k1-2026-12-11*/ | les 9 fichiers sont identiques octet pour octet ; journaux enregistrés de tests/donnees/releve-ci/ : leurs lignes « @@ » ont la même empreinte md5 que les journaux réels | tenu |
| Budget (J3-109, part outil) | durées des tâches de tous les runs de `essais/lampe-3`, `essais/acte1-b`, `essais/p0-plafond` par `gh api` | 218 tâches, 13 822 s, 15,357 ; 103 tâches, 8 356 s, 9,284 ; 1 tâche, 821 s, 0,912 heure-cœur : les chiffres de budget.md (total 25,67 avec K1) | tenu |
| Registre des critères | liste tirée du cahier par mon propre `grep` des titres `**J3-nn …**`, `diff` avec tests/donnees/criteres-cahier-j3.tsv ; lots comparés à la ligne « **Lot** » de chaque fiche ; `node tools/verif-j3.mjs --registre --cahier <cahier>` | 114 critères, liste identique, aucun doublon, 0 lot différent ; `ok: true`, 109 « a faire », 4 « en cours », 1 « passe » ; la copie du cahier sur le montage est identique au cahier du scratchpad (`cmp`) | tenu |
| J3-111 (outil) | `node tools/verif-j3.mjs --taches` | code 1 ; une violation, « essais avant le code », 09a7fe2 de P0 ; en attente : P0-2 (sans commit sur j3) et K1-1 | tenu |
| J3-110 (outil) | `--batteries` sur le plan de d426986 : code 0 ; sur un plan avec Carmin (J3-77) : code 1, « pas de relevé J3-64 … ; J3-71 non passée … ; tâche de livraison L3-2 absente » ; `--verdict carmin` : code 1 | comme le rapport | tenu (avec le défaut mineur D3) |

## 2. J3-108 rejoué

Au conteneur, sous `nice -n 19`, charge 2,26 au début et 2,03 à la fin (sous charge, sans verdict de temps) :

```
nice -n 19 node tools/arene-ecran.mjs --critere 11 --graines 1-25 --sortie c11.jsonl
nice -n 19 node tools/arene.mjs --critere J2-38 --lieu contact --variante scripte --graines 1-2 --sortie c38.jsonl
node tools/arene.mjs --agreger c11.jsonl c38.jsonl > v.jsonl
```

- **Lignes** : comparées par mon propre script, sans `tools/releve-ci.mjs`, aux lignes « @@ » du journal relu par `gh api`
  (seul le champ `temps` est ôté). J1-11 : 25 lignes de CI, 25 au conteneur, 25 égales, 0 écart. Champs comparés :
  critere, lieu, automate, forme, graine, duree, issue, gagne, ticGagne, commandes, gestes, cellules, empreinte. 25
  victoires, tics de 1 290 à 1 940 ; graine 1 : tic 1 400, empreinte 2214464264. J2-38 : 2 sur 2 égales (tics 4 020 et
  3 240, empreintes 4093001036 et 2070780170). Mes 25 lignes égalent aussi `conteneur-J1-11-eveil-ecran-1-25.jsonl` de
  l'auteur.
- **Verdicts** : les 2 lignes de `arene --agreger` au conteneur égalent les 2 « @@ verdict » de la tâche agreger, hors
  `temps` et `heures`. J1-11 : 25 sur 25, D13 « passe », Wilson [0,867 ; 1], tic médian 1 480.
  `node tools/releve-ci.mjs --run 48759282472 --comparer J1-11-eveil-ecran-1-25 c11.jsonl --verdicts v.jsonl` rend
  `{"egales":25,"ecarts":[]}` et `{"egaux":true,"ci":2,"conteneur":2}`.
- **Troisième seuil, « aucune mesure de temps n'est écrite par le workflow »** : non reproduit à la lettre. Le journal
  de la tâche J1-11 porte sur chaque ligne `"temps":6091` et la suite, mesurés en CI par
  `temps: Math.round(performance.now() - t0)` (tools/arene-ecran.mjs, l. 67). « @@ tache » porte `"tempsCalcul":47.271`
  et « @@ verdict » porte `"temps":47271`. budget.md publie un « temps de calcul » tiré de ces durées. Voir D2.

Seuils 1 et 2 : reproduits. Seuil 3 : dépend d'une lecture que l'auteur a lui-même soumise au directeur (lot-k1.md, § 6 et
§ 7 point 5).

## 3. Défauts

### Majeurs

- **D1. Un essai neuf échoue dans la Vérification de `j3`.** Le run 48762577538 (Vérification, poussée de 95264b3) compte
  7 échecs : les six de la dette, plus l'essai 1458 « J3-111 : l'historique se lit par git log » de
  tests/verif-j3.test.mjs. `actions/checkout@v4` y clone à une profondeur de 1, et `lireCommits({ base: 'b63cc08', tete:
  '8b74c57' })` ne trouve pas ces commits. Reproduction : `git clone --depth 1 --branch j3 …`, puis
  `node --test tests/verif-j3.test.mjs` donne 1 échec sur 11, avec le même message. Le rapport dit « Les six sont ceux de
  la dette nommée, et eux seuls » : c'est vrai au conteneur, pas dans la CI du projet. J3-112 demande 0 échec hors de la
  dette. **Attendu** : la Vérification de `j3` ne relève que les six. Par exemple, `fetch-depth: 0` à l'étape checkout de
  verification.yml (comme la tâche plan de batteries-j3.yml). Le correctif et son essai passent par le registre des
  tâches, et l'essai n'est pas affaibli.
- **D2. J3-108 est inscrit « passe » sur une lecture que le directeur n'a pas tranchée, avec un relevé inexact.**
  docs/v2/j3/criteres.json (J3-108, `valeur`) écrit : « aucune mesure de durée écrite par le workflow ». Or le journal du
  run 48759282472 porte les durées de chaque partie mesurées en CI, la somme `tempsCalcul` et le `temps` du verdict
  (§ 2). D10 dit : « Les temps se mesurent sur la machine cloud ou au banc, jamais en CI ». La lecture « un compte, pas
  une mesure » est au directeur (lot-k1.md, § 7 point 5), mais le registre la tient pour acquise. **Attendu** : l'une de
  ces deux voies, au choix du directeur. (a) J3-108 reste « en cours », avec les seuils 1 et 2 tenus et le seuil 3 au
  directeur, et la phrase inexacte est corrigée. (b) Le workflow n'écrit plus aucune durée : `temps` est ôté des lignes
  réécrites et du verdict, et « temps de calcul » disparaît de budget.md. La dépense de J3-109 reste l'occupation tirée
  des durées des tâches, que le cahier demande. Aucun des deux ne change une donnée de jeu.

### Mineurs

- **D3. J3-110 : une case sans `lieu` n'est pas vérifiée.** `echo '{"lot":"l8","cases":[{"critere":"J3-64","automate":
  "expert","graines":[1,25]}]}' | node tools/verif-j3.mjs --batteries -` rend `"lieux":[],"ok":true` et le code 0. Il en
  va de même pour `J3-73c` sans lieu. La faille est latente : aujourd'hui `tools/arene.mjs` refuse un critère du J3, donc
  la tranche échouerait. Mais elle s'ouvre dès A1. Le cahier liste « critère, lieu, automate, tranche de graines » pour
  chaque case (P5 § 7.2). **Attendu** : `lirePlan` exige `lieu` pour toute case J3 (ou déduit le lieu du critère), avec
  un essai.
- **D4. J3-111 accepte une contre-épreuve inscrite avant la tâche.** Sur un registre fabriqué où la contre-épreuve de A-1
  pointe un commit antérieur au premier commit de A-1, `verifierTaches` rend `ok: true` sans violation. Seul le « trop
  tard » est contrôlé (`pc > suivante.p0`), pas le « trop tôt ». Le registre réel le rend facile à manquer : une cellule
  « Premier commit » qui ne cite qu'un hash antérieur (« après 95264b3 ») serait prise pour celui de la contre-épreuve.
  **Attendu** : exiger que le commit de la contre-épreuve suive le dernier commit de sa tâche, avec un essai.
- **D5. Mutation qui survit : l'empreinte peut sortir de la comparaison de J3-108.** Si `sansTemps` ôte aussi
  `empreinte`, `tests/releve-ci.test.mjs` passe 6 sur 6. Le seuil de J3-108 nomme l'empreinte. **Attendu** : un essai
  où seule l'empreinte diffère.
- **D6. `comparerLignes` compte une fois des lignes de CI en double.** 50 lignes de CI (25 en double) contre 25 au
  conteneur rendent `{"egales":25,"ecarts":[]}`, et `--comparer` rend le code 0. **Attendu** : refuser les doublons, ou
  exiger autant de lignes de chaque côté.
- **D7. L'échec de `arene --agreger` est masqué dans la tâche agreger.** L'étape `node tools/arene.mjs --agreger
  out/*.jsonl | sed …` tourne sous `shell: /usr/bin/bash -e {0}` (journal de la tâche 149895035061, l. 150), sans
  `pipefail`. `bash -e -c 'false | sed …'` rend 0. **Attendu** : `set -o pipefail`, ou `shell: bash`.
- **D8. La tâche plan ne vérifie pas que la branche de batteries n'ajoute que `batteries/plan.json`** (P5 § 7.2 : « elle
  porte le fichier batteries/plan.json et rien d'autre de neuf »). `verifierPlan` lit les données des lieux et l'historique
  à HEAD de la branche, sans comparer la branche à `j3` (tools/verif-j3.mjs, l. 107 à 132). **Attendu** : un contrôle
  dans la tâche plan, ou une lecture écrite au rapport et soumise au directeur.
- **D9. Les nombres d'essais du rapport sont faux.** tests/verif-j3.test.mjs compte 11 essais (`grep -c '^test('`), pas
  12. Les sept fichiers en comptent 35. Le détail du § 3 de lot-k1.md fait 36, et le résumé du lot dit « 34 essais
  neufs » (34 était le compte à 082f206, avant l'essai ajouté par d3d43e9).

## 4. Mutations

Appliquées une à une dans une copie jetable de 95264b3, puis rendues (`git status` propre à la fin) :

| Mutation | Essais lancés | Résultat |
|---|---|---|
| MC1, signe : contre-épreuve tardive, `pc > suivante.p0` devient `pc < suivante.p0` (verif-j3.mjs, l. 225) | tests/verif-j3.test.mjs | 2 échecs sur 11 (historique conforme ; chaque manquement relevé) : **prise** |
| MC2, ordre : lignes de la tranche triées par graine décroissante (tranche-ci.mjs, l. 77) | tests/tranche-ci.test.mjs | 1 échec sur 4 (vraie tranche de 2 graines) : **prise** |
| MC3, oubli d'état : `vues.add(id)` ôté de `lirePlan`, une case en double est acceptée | tests/verif-j3.test.mjs | 1 échec sur 11 (plan mal formé) : **prise** |
| MC4, nommée par J3-110 : un lieu de l'acte II lu comme livré par le J2 (`if (L.acte === 1)` devient `if (true)`) | tests/verif-j3.test.mjs | 2 échecs sur 11 (« mutation nommée » ; « un lieu de l'acte II passe ») : **prise** |
| MC5, nommée par J3-110 : étape `verif-j3 --batteries` ôtée de la tâche plan de batteries-j3.yml | tests/workflows-j3.test.mjs | 1 échec sur 4 : **prise** |
| MC6 : `empreinte` ôtée de la comparaison de J3-108 (releve-ci.mjs, l. 104) | tests/releve-ci.test.mjs | 0 échec sur 6 : **survit** (D5) |
| M3 de l'auteur : `VCPU = 1` | tests/releve-ci.test.mjs | 1 échec : prise |
| M4 de l'auteur : `branches-ignore` ôté de verification.yml | tests/workflows-j3.test.mjs | 1 échec : prise |
| M6 de l'auteur : agrégation de l'écran débranchée (`deLEcran` toujours faux) | tests/arene-agreger-ecran.test.mjs | 2 échecs : prise |
| M8 de l'auteur : contre-épreuve du même agent acceptée | tests/verif-j3.test.mjs | 2 échecs : prise |

## 5. Lecture du diff

- Aucun essai affaibli, sauté ni retiré. Aucune donnée de lieu changée. Aucune règle de jeu touchée : rien sous src/.
  Aucun nom de personne ni d'appareil ajouté : le nom du dépôt figure dans les relevés, comme il figurait déjà dans
  README.md, LISEZMOI.md et docs/v2/j2/ à b63cc08.
- Les lectures de l'auteur sont écrites et soumises au directeur. Il y en a trois : lieux de l'acte I tenus pour livrés
  par la décision 93 du J2 ; J3-108 « hors temps » ; essais comptés au plafond. Une seule est prise pour acquise dans le
  registre, J3-108 (D2).
- La modification de tools/arene.mjs (`--agreger` garde l'agrégation D13 des lignes de l'automate à l'écran) suit
  `arene-ecran.mjs --agreger`. Elle est couverte par deux essais, et M6 est prise.
- taches.md : les hash de P0 et de sa contre-épreuve ont été remplis, comme le demandait le défaut 3 de contre-p0.md.

## 6. Au directeur

1. Seuil 3 de J3-108 (D2) : la lecture « un temps de calcul est un compte » ou la voie (b), aucune durée écrite par le
   workflow. Proposition : (b). Elle ne coûte rien au cahier, puisque J3-109 se tient par l'occupation, et elle supprime
   la question.
2. Les cinq points du § 7 de lot-k1.md restent ouverts tels quels : P0 sous J3-111 (09a7fe2), P0-2 en attente, essais au
   plafond, lieux de l'acte I, J3-108 hors temps. Je les ai reproduits sans y ajouter de constat contraire.

## 7. Ce qui reste à faire avant la tâche suivante

D1 et D2, par une tâche inscrite au registre (essai d'abord : par exemple un essai qui lit le checkout de
verification.yml), puis une nouvelle contre-épreuve. Les mineurs D3 à D8 peuvent suivre dans la même tâche. D3 doit être
fermé au plus tard avec A1.
