# Lot K1 du J3 : pilotage

Lot K1 (cahier du J3, § 7.1, rang 2 ; partie 5 § 8.2 : « pilotage : essais.yml et batteries-j3.yml sur j3,
tools/releve-ci.mjs, tools/verif-j3.mjs, docs/v2/j3/taches.md, registre des critères » ; critères J3-108, J3-110,
J3-111 pour la part outils ; décision 49 du § 0.8). Une tâche, K1-1, sur `j3`, partie de 8b74c57 (contre-épreuve de P0).

## 1. Ce qui est fait

- **essais.yml sur j3.** Repris de la branche `essais/batteries-j2` (son essais.yml, lui-même repris de essais/lampe-1),
  tel quel hors de l'en-tête ; avec lui `essais/outils/tranche.sh` et `essais/outils/resume.cjs`, et l'essai
  `tests/essais-resume.test.mjs` de la même branche (en-tête seul changé). `fourche.sh` et `grandeurs.sh`, propres à J2-35
  et J2-51, restent sur essais/batteries-j2. Décision 49 : le moteur du J2, pas un second.
- **batteries-j3.yml (neuf).** Poussée sur `batteries/**` seulement. Tâche `plan` : `tools/verif-j3.mjs --batteries
  batteries/plan.json` (J3-110 ; un lieu non livré fait échouer la tâche, aucune tranche ne part), puis `--matrice`.
  Tâche `tranche` : une case par tâche (critère × lieu × automate ou variante × tranche d'au plus 25 graines),
  `max-parallel: 20`, `fail-fast: false`, 60 min, Node 22, `nice -n 19 node tools/tranche-ci.mjs` (4 processus, un par
  vCPU), lignes « @@ <case> » et « @@ tache » dans le journal, artefacts 5 jours. Tâche `agreger` : `node tools/arene.mjs
  --agreger out/*.jsonl`, chaque verdict en « @@ verdict ». Extension à 240 (D13) : une seconde poussée ajoute ses cases
  avec `"poussee": 2` ; la matrice ne porte que la poussée en cours. Aucune mesure de durée dans le workflow (D10).
  *Corrigé après contre-épreuve (D2, § 9) : le workflow ne lance aucun outil de mesure de temps, mais les lignes des
  parties portent le temps de calcul que l'outil mesure en CI (`performance.now`), et les résumés leur somme.*
- **verification.yml** ignore `essais/**` et `batteries/**` (`branches-ignore`), garde les étiquettes (`tags: ['**']`,
  sans quoi un filtre de branches seul couperait les poussées d'étiquettes) et `pull_request`. Avant ce lot, chaque
  poussée d'essai lançait aussi la vérification (par exemple les runs 48710017200 et 48742648751, en échec sur les
  branches d'essai). **publication.yml** ne part que de main ou à la demande, **moteurs.yml** que d'une étiquette
  `moteurs-*`, à la demande ou la nuit : vérifié par `tests/workflows-j3.test.mjs`, et au run réel (les poussées de
  `batteries/j3-k1-essai` et `essais/j3-k1-essai` n'ont lancé que « Batteries J3 » et « Essais », liste des runs par
  `gh api repos/…/actions/runs`).
- **tools/releve-ci.mjs (neuf).** API REST seule (`gh api`) : le run, ses tâches page après page (`per_page=100`), le
  journal de chaque tâche ; lignes « @@ » réunies par clé en JSONL, `releve.json` ; deux temps nommés : **temps de
  calcul** (somme des temps des parties publiés par « @@ tache » et « resume.txt ») et **occupation des machines**
  (somme des durées des tâches × 4 vCPU, la dépense de J3-109). `--comparer <case> <f.jsonl>` et `--verdicts <f.jsonl>`
  font la comparaison de J3-108 (égalité hors champs `temps` et `heures`). Testé hors réseau sur des journaux enregistrés
  (`tests/donnees/releve-ci/` : run 48696586848 d'essais/batteries-j2, et run 48759282472 de ce lot, réduits aux étapes
  utiles, nom du dépôt remplacé).
- **tools/tranche-ci.mjs (neuf).** Une case → 4 sous-tranches contiguës (comme tranche.sh), l'arène
  (`tools/arene.mjs`) ou l'automate à l'écran (`tools/arene-ecran.mjs`, J1-11 et J2-36), lignes réunies par graine.
- **tools/verif-j3.mjs (neuf).** `--batteries`, `--matrice` (J3-110) ; `--verdict <lieu> [relevés]` (la livraison d'un
  lieu par `tools/verif-<lieu>.mjs --verdict`) ; `--taches [--final]` (J3-111) ; `--registre [--cahier]`, `--liste`,
  `--criteres-md` (registre des critères).
- **Registre des critères** : `docs/v2/j3/criteres.json` (données : id, titre, partie, lots, commande, état, valeur,
  intervalle, charge, run, commit ; `lieu` et `releves` pour J3-64 à J3-69, `lieux` pour J3-71), et sa table rendue
  `docs/v2/j3/criteres.md` (le registre que J3-114 nomme). Les 114 critères J3-01 à J3-114 (§ 2.7), titres relevés
  dans le cahier, lot et commande tirés de chaque fiche (« Lot », première commande de « Mesure ») ; 14 commandes écrites
  à la main là où la fiche n'en nomme pas (J3-33, 45, 54, 55, 74, 75, 78, 80, 89, 93, 108, 109, 112, 114). L'essai
  `tests/criteres-j3.test.mjs` refuse un critère du cahier absent du registre (liste de référence :
  `tests/donnees/criteres-cahier-j3.tsv`, relevée par `node tools/verif-j3.mjs --cahier <cahier> --liste`).
- **tools/arene.mjs --agreger** garde, pour les lignes de l'automate à l'écran (J1-11, J2-36), l'agrégation de
  `tools/arene-ecran.mjs` (part de victoires, règle D13) ; avant, elles tombaient dans le résumé générique du J1
  (`{ critere: 11, nom: null, passe: true }`, sans intervalle). `arene-ecran.mjs` expose `agregerLignes` et
  `agreger36Lignes` ; ses commandes ne changent pas.
- **taches.md** : la ligne de P0 porte le hash 39f4460 en « Dernier commit » et sa contre-épreuve 8b74c57 (défaut 3 de
  contre-p0.md : « le hash, que `verif-j3 --taches` lira ») ; lignes de K1-1 et de sa contre-épreuve (à faire).
- **docs/v2/j3/batteries/budget.md** (J3-109, part outil) : dépense de K1, et runs d'essais du J3 relevés pour le compte.

## 2. Fichiers et API

| Fichier | Rôle |
|---|---|
| `.github/workflows/essais.yml` | repris de essais/batteries-j2 |
| `.github/workflows/batteries-j3.yml` | neuf : plan (J3-110), tranches, agrégation |
| `.github/workflows/verification.yml` | `branches-ignore: ['essais/**', 'batteries/**']`, `tags: ['**']` |
| `essais/outils/tranche.sh`, `essais/outils/resume.cjs` | repris de essais/batteries-j2 |
| `tools/releve-ci.mjs` | `lignesArobase`, `releverRun({ run, depot, api })`, `ecrireReleve`, `comparerLignes`, `sansTemps`, `VCPU` |
| `tools/tranche-ci.mjs` | `idCase`, `sousTranches`, `commandesCase`, `jouerCase`, `OUTILS`, `TRANCHE` |
| `tools/verif-j3.mjs` | `LIEUX_J3`, `lirePlan`, `matrice`, `verifierPlan`, `verdictLieu`, `lireCommits`, `lireTaches`, `verifierTaches`, `criteresDuCahier`, `verifierRegistre`, `registreMd`, `ETATS`, `BASE_J3`, `CASES_MAX` |
| `tools/arene.mjs`, `tools/arene-ecran.mjs` | agrégation des lignes de l'écran par `--agreger` |
| `docs/v2/j3/criteres.json`, `criteres.md` | registre des critères |
| `docs/v2/j3/batteries/budget.md` | J3-109 |
| `docs/v2/j3/batteries/k1-2026-12-11/` | relevé du run 48759282472, et les mêmes tranches au conteneur (`conteneur-*.jsonl`) |
| `docs/v2/j3/batteries/k1-2026-12-11-essais/` | relevé du run 48759286397 |

## 3. Essais

Sept fichiers neufs, 35 essais : `tests/releve-ci.test.mjs` (6), `tranche-ci.test.mjs` (4), `verif-j3.test.mjs` (11),
`criteres-j3.test.mjs` (6), `workflows-j3.test.mjs` (4), `essais-resume.test.mjs` (2, repris), `arene-agreger-ecran.test.mjs`
(2). Aucun essai existant n'est touché. *Corrigé après contre-épreuve (D9) : `verif-j3.test.mjs` comptait 11 essais et non
12 (`grep -c '^test('`) ; le total de 35 était juste, le détail faisait 36. Après la reprise (§ 9) : 45 essais.*

- **Vus en échec d'abord** (commit d5cd365, seul) : `node --test` sur les sept fichiers, 12 essais lus (les fichiers dont
  le module manque comptent pour un) : 11 en échec (`ERR_MODULE_NOT_FOUND` pour tools/releve-ci.mjs, tranche-ci.mjs,
  verif-j3.mjs ; essais/outils/resume.cjs absent ; workflows absents ou sans `branches-ignore` ; `--agreger` rendait le
  résumé générique), 1 qui passait déjà : le garde « publication.yml ne part que de main, moteurs.yml que d'une
  étiquette », qui fixe un état existant. Code en 082f206 : 34 sur 34.
- **Renforcés après le code** (d3d43e9, essais seuls) : deux mutations de l'auteur n'étaient pas prises : la garde
  « pas de relevé » ôtée de `verifierPlan` (le refus venait encore du commit manquant) et `estEssai` toujours vrai (un
  commit de documents passait pour un essai). Ajouts : relevé vide, critère non passé, relevé absent, chacun le reste en
  règle ; documents puis code sans essai. Et l'essai de non-régression sur le journal du run 48759282472, qui ne pouvait
  exister avant le run (il passe dès son ajout ; dit dans son commentaire).
- **Mutations appliquées par l'auteur** (puis rendues) : garde du relevé ôtée → 2 échecs ; `estEssai` toujours vrai → 1 ;
  verdict de l'outil du lieu ignoré → 1 ; contre-épreuve du même agent acceptée → 2 ; contre-épreuve tardive acceptée → 1
  (tests/verif-j3.test.mjs) ; `VCPU` = 1 → 1 (tests/releve-ci.test.mjs) ; `branches-ignore` ôté de verification.yml → 1
  (tests/workflows-j3.test.mjs) ; agrégation de l'écran débranchée → 2 (tests/arene-agreger-ecran.test.mjs).

## 4. Critères

| Critère | Valeur | Intervalle | Charge | Commande |
|---|---|---|---|---|
| J3-108 Batteries en CI : identité avec le conteneur | **en cours** (corrigé après contre-épreuve, D2 et § 9 : seuils 1 et 2 tenus, seuil 3 au directeur ; le registre disait « passe ») : run 48759282472 (branche `batteries/j3-k1-essai`, commit d426986 sur j3 = 082f206). J1-11 à Éveil, graines 1 à 25 : les 25 lignes relues des « @@ » égales ligne pour ligne à celles du conteneur hors temps de calcul (issue, tic de fin, empreinte et toutes les mesures) : `{"egales":25,"ecarts":[]}` ; 25 victoires sur 25, D13 « passe » (Wilson [0,867 ; 1]), tic médian 1 480. J2-38 à Premier contact, graines 1 et 2 : 2 sur 2 égales (tics 4 020 et 3 240, empreintes 4093001036 et 2070780170, les mêmes que contre-d92.md). Verdicts de la tâche `agreger` égaux à `arene --agreger` au conteneur hors temps : `{"egaux":true,"ci":2,"conteneur":2}`. Seuil 3 (« aucune mesure de temps n'est écrite par le workflow ») non tenu à la lettre : chaque ligne porte `temps` (mesuré en CI par l'outil), chaque « @@ tache » `tempsCalcul`, chaque verdict `temps` et `heures` | déterministe, 25 graines | conteneur 0,35 avant, 1,02 après (pas un verdict de temps) | `nice -n 19 node tools/arene-ecran.mjs --critere 11 --graines 1-25 --sortie c.jsonl` ; `node tools/arene.mjs --agreger c.jsonl c38.jsonl > v.jsonl` ; `node tools/releve-ci.mjs --run 48759282472 --comparer J1-11-eveil-ecran-1-25 c.jsonl --verdicts v.jsonl` (code 0) |
| J3-110 Lieux livrés avant les batteries | **outil livré** ; la tâche `plan` du run 48759282472 a lancé `verif-j3 --batteries` (journal : `{"lot":"k1",…,"lieux":["eveil","contact"],"ok":true}`) avant la matrice ; mutation nommée tenue (un plan avec Carmin, sans relevé : code 1, « pas de relevé J3-64 ») ; verdict sur les lieux de l'acte II à leur livraison | déterministe | — | `node tools/verif-j3.mjs --batteries batteries/plan.json` |
| J3-111 Une tâche, une contre-épreuve | **outil livré** ; sur b63cc08..d3d43e9 et le registre : **1 manquement**, P0 (09a7fe2 ajoute tools/repro-r2.mjs et tools/plafond-empreintes.mjs sans commit d'essais avant eux) ; en attente : P0-2 (sans commit sur j3) et K1-1 (contre-épreuve à faire) ; aucune fusion ; verdict final en Z1 | déterministe | — | `node tools/verif-j3.mjs --taches` (code 1, à cause de P0) |
| J3-109 (part outil) | occupation de K1 : 0,069 + 0,047 = **0,116 heure-cœur** ; temps de calcul 0,020 heure-cœur ; cumul des runs d'essais et de batteries du J3 au 11/12 : 25,67 heures-cœur (budget.md) | comptable | — | `node tools/releve-ci.mjs --run 48759282472` et `--run 48759286397` |

Le run d'essais 48759286397 (`essais/j3-k1-essai`, commit 095648b, deux tâches `essais/jobs/k1-J2-38-contact-{1,2}.sh`
par `essais/outils/tranche.sh`) : succès, J2-38 à Premier contact gagné aux graines 1 et 2 (tics 4 020, 3 240), relu par
releve-ci (`resume.txt` et `c-*.jsonl`) ; il prouve essais.yml posé sur j3.

Coût de la preuve de bout en bout : 0,116 heure-cœur d'occupation pour les deux runs (visé : moins de 0,2), 0,020 de
temps de calcul ; au conteneur, 27 parties (≈ 61 s de calcul, sous charge).

## 5. Ce qui attend les lieux

- J3-110 sur un lieu de l'acte II : `verifierPlan` lit J3-64 à J3-69 (`etat`, `releves`, `commit`), J3-71 (`lieux`), la
  tâche `<lot>-2` et sa contre-épreuve au registre des tâches, les données du lieu depuis le relevé ; tout est écrit et
  essayé sur un registre fabriqué. Les outils `tools/verif-<lieu>.mjs` n'existent pas encore (`--verdict carmin` le dit et
  rend un code non nul). Le chemin `--verdict` est essayé sur Premier contact (relevés d86 du J2 : passe ; un relevé seul :
  refus).
- Le registre des recalages (J3-84, lot L1) : sa forme n'est pas écrite ; en attendant, J3-110 refuse un lieu dont les
  données ont changé depuis le commit de son relevé (`git diff` sur `src/logique/lieux/<lieu>.json`), ce qui couvre l'effet
  d'un recalage sans lire le registre. L1 pourra brancher la lecture de recalages.md.
- `tools/arene.mjs` ne connaît pas encore les critères du J3 (`--critere` en chaîne, `--lieu` des six lieux : lot A1).
  `tranche-ci` passe le critère tel quel à l'arène ; une case J3 jouera dès A1.

## 6. Écarts et divergences

- **`gh run view` → `gh api`.** La partie 5 § 7.2 écrit que releve-ci lit `gh run view <id> --log`, et J3-109 les durées
  par `gh run view --json jobs` ; la décision 49 (§ 0.8) et la consigne du lot imposent l'API REST : suivi.
- **Dossier du relevé** : `docs/v2/j3/batteries/k1-2026-12-11/` (forme `<lot>-<date>` de la partie 5) ; les branches
  s'appellent `batteries/j3-k1-essai` et `essais/j3-k1-essai` (consigne du lot) et non `batteries/j3-k1-<date>`.
- **Identité de J3-108 « hors temps »** : les lignes portent leur temps de calcul (`temps`, en ms pour l'automate à
  l'écran, en s pour l'arène) et les verdicts leur somme (`temps`, `heures`) ; ces champs diffèrent forcément entre deux
  machines. La comparaison les ôte, et rien d'autre. Lecture de « aucune mesure de temps n'est écrite par le workflow » :
  le workflow ne mesure aucune durée (ni perf.mjs, ni uptime, ni time) ; les temps de calcul des lignes sont un compte
  (budget), jamais un verdict. Au directeur s'il veut une autre lecture (proposition : celle-ci).
- **J3-108 joué avec J2-38** dans la même poussée : la consigne demandait une matrice de 2 tâches sur un critère de
  l'acte I ; la poussée porte J1-11 (la tranche que J3-108 nomme) et J2-38 sur 2 graines (l'exemple de la consigne).
- **Limite de la matrice** : la partie 5 demandait de la vérifier à la première poussée. Non vérifiée par une poussée
  (une matrice de 257 tâches coûterait de l'ordre de 4 heures-cœur d'occupation) ; la documentation de GitHub Actions la
  donne à 256 tâches par matrice ; `lirePlan` refuse plus de 250 cases par poussée.
- **Lieux de l'acte I livrés par le J2** : J3-110 ne parle que des lieux de l'acte II ; pour qu'un plan puisse jouer un
  lieu de l'acte I (J3-108, non-régression), verif-j3 les tient pour livrés par la décision 93 du J2, tant que leurs
  données n'ont pas changé depuis b63cc08. C'est une lecture, au directeur (une refonte de La lampe par P0-2 la rouvre).
- **Dossier des essais** : `essais.yml` garde l'impression de `uptime` de tranche.sh (moteur du J2 tel quel) ; les
  essais ne sont pas des batteries et D10 ne leur donne aucun verdict de temps.

## 7. Au directeur

1. **P0 sous J3-111** (défaut 2 de contre-p0.md). `verif-j3 --taches` relève 09a7fe2 : deux outils de diagnostic hors du
   jeu (tools/repro-r2.mjs, tools/plafond-empreintes.mjs) sans commit d'essais avant eux. K1 dit : un outil de `tools/`
   est du code et tombe sous la règle (J3-111 : « chaque commit de code »). Proposition : (a) un essai de fumée par outil,
   ajouté par une tâche de P0, et l'écart de l'historique arrêté par une décision citée au registre des tâches ; ou (b) une
   exemption écrite des outils de diagnostic hors du jeu, que verif-j3 lirait. Tant qu'aucune n'est prise, `--taches` rend
   le code 1.
2. **P0-2 et l'ordre des contre-épreuves.** La passe de conception (P0-2) n'a aucun commit sur j3 et sa contre-épreuve
   est à faire alors que K1 a commencé ; verif-j3 la tient « en attente » (l'ordre ne se lit pas sur l'historique d'une
   tâche sans commit), pas en manquement. Proposition : garder cette lecture pour les tâches d'essais seules.
3. **Les essais comptent-ils au plafond de 219 heures-cœur ?** Les runs d'essais du J3 relevés au 11/12 occupent déjà
   24,69 heures-cœur (P0-2 : 15,36 sur essais/lampe-3, 9,28 sur essais/acte1-b) ; les batteries, 0,069. La décision 49 dit
   « les batteries et les essais tournent sur GitHub Actions » et fixe le plafond sans dire s'il couvre les essais.
   Proposition : budget.md compte les deux, et le plafond s'applique au total.
4. **Lieux de l'acte I tenus pour livrés par le J2** (§ 6) : proposition, garder cette lecture.
5. **Lecture « hors temps » de J3-108** (§ 6) : proposition, la garder. *Remplacé après contre-épreuve : voir § 9, « Au
   directeur », point 1 (proposition : la voie (b), aucune durée écrite par le workflow).*

## 8. npm test, vérification

Au dernier passage, sur d3d43e9 plus les documents de ce rapport (non commis alors), sous `nice -n 19`, avec un autre
agent au travail sur la machine (sous charge) :

- `nice -n 19 npm test` : 1 507 essais, 1 501 passent, 6 échouent, en 921 s (sous charge). Les six sont ceux de la dette
  nommée, et eux seuls : les deux coupes de tronc (contournée, vraie boucle ; essais 324 et 325), l'exploration
  clairsemée (418), les deux famines du tiers lointain (graines 1 à 5 et 1 à 20 ; 420 et 421), « trésor : à deux
  nutriments … base de non-régression prise à 05807ab » (1434). Aucun intermittent R2 d'allocation dans ce passage.
- `tests/criteres-j3.test.mjs` rejoué seul après la dernière retouche de `criteres.json` et de `criteres.md` : 6 sur 6.
- `npm run verifier` : « 188 fichiers, syntaxe correcte ».
- `node tools/verif-j3.mjs --registre --cahier <cahier>` : ok, 114 critères (1 passe, 4 en cours, 109 à faire).
- `node tools/verif-j3.mjs --taches` : code 1, un seul manquement, 09a7fe2 de P0 (§ 7, point 1) ; P0-2 et K1-1 en attente
  de leur contre-épreuve.

## 9. Corrections après contre-épreuve

Contre-épreuve de K1-1 : `docs/v2/j3/contre-k1.md` (4a7f5e7), verdict « non tenu » (deux majeurs, D1 et D2 ; sept
mineurs, D3 à D9). K1-1 est repris dans sa propre ligne du registre des tâches (ci-dessous, « Registre ») : essais
4b0a8b2, code 135924b, puis pour une faute neuve essai 074f4f6 et code b8da0d3. Chaque défaut a été rejoué avant
d'être corrigé ; tous sont réels. Rien sous `src/` : aucune donnée de lieu, aucune règle de jeu ; aucun essai existant
n'est affaibli, sauté, renommé ni retiré (les essais neufs sont ajoutés à la fin de leur fichier).

### 9.1 Défauts

| Défaut | Reproduction rejouée | Essai (vu en échec à 4b0a8b2) | Correction (135924b) | Preuve |
|---|---|---|---|---|
| **D1** (majeur) l'essai « J3-111 : l'historique se lit par git log » échoue dans la Vérification de j3 | `gh api …/actions/jobs/149906014075/logs` (run 48762577538, 95264b3) : `# fail 7`, les six de la dette et `not ok 1458 - J3-111 : l'historique se lit par git log` ; au conteneur, `git clone --depth 1 --branch j3 file:///home/user/plasmode-j3` puis `node --test tests/verif-j3.test.mjs` : 1 échec sur 11, `git log b63cc08..8b74c57 : fatal: ambiguous argument` | tests/workflows-j3.test.mjs, « verification.yml clone tout l'historique (fetch-depth: 0) » | `fetch-depth: 0` au checkout de verification.yml ; l'essai J3-111 n'est pas touché | Vérification de j3 à 135924b (run 48767268167, tâche 149922074919, journal lu par `gh api`) : `fetch-depth: 0` au checkout, `# tests 1516`, `# fail 6`, les six de la dette et eux seuls ; `ok 1461 - J3-111 : l'historique se lit par git log` |
| **D2** (majeur) J3-108 inscrit « passe » sur une lecture non tranchée | journaux enregistrés du run 48759282472 : 25 champs `"temps"` dans la tâche J1-11 (149894826056), `"tempsCalcul":47.271` sur « @@ tache », `temps` et `heures` sur les verdicts (149895035061) ; l'outil les mesure par `performance.now()` (tools/arene-ecran.mjs, l. 67) | tests/criteres-j3.test.mjs, « J3-108 n'est « passe » que si le journal de son run ne porte aucune durée, ou par une décision du directeur citée » | voie (a) de la contre-épreuve : J3-108 revient « en cours » au registre (seuils 1 et 2 tenus, seuil 3 au directeur) ; la phrase « aucune mesure de durée écrite par le workflow » est retirée du registre, de l'en-tête de batteries-j3.yml, du § 1 et du § 4 ; budget.md dit que le temps de calcul est mesuré en CI par les outils. La voie (b) change ce que les outils écrivent en CI : au directeur (§ 9.4) | l'essai lit le journal enregistré du run que cite le registre ; il refuse « passe » tant que ce journal porte une durée, sauf décision citée (champ `decision`) |
| **D3** une case sans lieu échappe à J3-110 | `echo '{"lot":"l8","cases":[{"critere":"J3-64","automate":"expert","graines":[1,25]}]}' \| node tools/verif-j3.mjs --batteries -` : `"lieux":[],"ok":true`, code 0 | tests/verif-j3.test.mjs, « toute case du plan nomme son lieu » | `lirePlan` exige le lieu de chaque case (partie 5 § 7.2 : « liste de cases : critère, lieu, automate, tranche de graines ») | la même commande : `plan : case J3-64 sans lieu …`, code 1 ; le plan de d426986 reste accepté |
| **D4** une contre-épreuve inscrite avant sa tâche est acceptée | registre fabriqué, contre-épreuve de A-1 avant a1a1a1a : `{"ok":true,"violations":[]}` | tests/verif-j3.test.mjs, « la contre-épreuve suit le dernier commit de sa tâche » | règle « contre-épreuve prématurée » : le commit de la contre-épreuve suit le dernier commit de sa tâche (J3-111 : « une tâche, une contre-épreuve » ; P5 § 8.1 : la contre-épreuve suit la tâche) | `verif-j3 --taches` sur le dépôt : seul le manquement de P0 (09a7fe2) reste |
| **D5** mutation MC6 (empreinte ôtée de la comparaison) survit | copie jetable, `k !== 'empreinte'` ajouté à `sansTemps` : 6 sur 6 passaient | tests/releve-ci.test.mjs, « J3-108 compare l'empreinte » : passe sur le code (il était juste) ; sous MC6, sur le code final, 1 échec sur 9, lui | aucune (le code était juste ; il manquait l'essai) | MC6 prise |
| **D6** des lignes en double comptées une fois | `comparerLignes([...co, ...co], co)` (25 lignes) : `{"egales":25,"ecarts":[]}` | tests/releve-ci.test.mjs, « une ligne en double, d'un côté ou de l'autre, est un écart » | `comparerLignes` relève chaque partie en double (`double` : « ci » ou « conteneur ») ; `--comparer` rend alors le code 1 | 25 écarts sur l'exemple ; la vraie comparaison de J2-38 (ci-dessous) reste égale |
| **D7** l'échec de `arene --agreger` masqué | `bash -e -c 'false \| sed s/^/x/'` : code 0 ; journal 149895035061 : `shell: /usr/bin/bash -e {0}` | tests/workflows-j3.test.mjs, « batteries-j3.yml ne masque aucun échec » | `defaults: run: shell: bash` (pipefail sur chaque étape) ; la matrice est lue dans une variable avant d'être écrite (une substitution en argument d'`echo` masquait aussi son échec) | journal du run 48767322678 : `shell: /usr/bin/bash --noprofile --norc -e -o pipefail {0}` à chaque étape |
| **D8** la tâche plan ne vérifie pas que la branche n'ajoute que batteries/plan.json | lecture de `verifierPlan` : aucune comparaison à j3 | tests/verif-j3.test.mjs, « une branche de batteries n'ajoute à j3 que batteries/plan.json » ; tests/workflows-j3.test.mjs, « la tâche plan vérifie … avant la matrice » | `tools/verif-j3.mjs --branche origin/j3` (`git diff --name-only --no-renames origin/j3...HEAD` : exactement `batteries/plan.json`), première étape de la tâche plan | run 48767352421 (`batteries/j3-k1-2026-12-11-refus`, un fichier de trop) : `branche refusée : … batteries/de-trop.txt`, tâche plan en échec, tranche et agreger sautées ; run 48767322678 (`batteries/j3-k1-2026-12-11-reprise`) : `{"base":"origin/j3","ok":true,"fichiers":["batteries/plan.json"]}`, puis J3-110 et la tranche |
| **D9** nombres d'essais faux | `grep -c '^test('` sur les sept fichiers : 6, 4, 11, 6, 4, 2, 2 | — (documents) | § 3 corrigé : `verif-j3.test.mjs` (11), total 35 ; le « 34 essais neufs » était le compte à 082f206 et ne figure dans aucun fichier du dépôt | après la reprise : 9, 4, 14, 7, 7, 2, 2, soit 45 |

**Faute neuve, trouvée en relevant le run 48767352421.** `node tools/releve-ci.mjs --run 48767352421` échouait :
`gh api repos/drake-calahan/plasmode/actions/jobs/149922448581/logs : gh: HTTP 404` (une tâche sautée n'a pas de
journal). Essai d'abord (074f4f6, tests/releve-ci.test.mjs, « un run dont des tâches sont sautées se relève » : 1 échec
sur 9), puis `releverRun` ne lit plus le journal d'une tâche sautée (b8da0d3). Le run se relève :
`docs/v2/j3/batteries/k1-2026-12-11-refus/releve.json` (plan 6 s en échec, deux tâches sautées).

### 9.2 Runs de la reprise

- **48767322678**, `batteries/j3-k1-2026-12-11-reprise` (b81eaae = 135924b plus `batteries/plan.json` : J2-38 à
  Premier contact, graine 1) : succès ; plan 8 s, tranche 12 s, agreger 8 s, soit 28 s et 0,031 heure-cœur. La partie
  est gagnée au tic 4 020, comme au premier run ; `node tools/releve-ci.mjs --run 48767322678 --comparer
  J2-38-contact-scripte-1-1 <ligne de la graine 1 de conteneur-J2-38-contact-scripte-1-2.jsonl>` :
  `{"egales":1,"ecarts":[]}`. Relevé : `docs/v2/j3/batteries/k1-2026-12-11-reprise/`.
- **48767352421**, `batteries/j3-k1-2026-12-11-refus` (3aa273a = b81eaae plus `batteries/de-trop.txt`) : échec voulu à
  l'étape `--branche`, 6 s, 0,007 heure-cœur. Relevé : `docs/v2/j3/batteries/k1-2026-12-11-refus/`.
- budget.md : K1 passe à 0,153 heure-cœur d'occupation ; cumul du J3 25,71 heures-cœur. Aucune Vérification ne part de
  ces deux branches (liste des runs par `gh api repos/…/actions/runs`).

### 9.3 Essais et mutations

Essais vus en échec avant le code, à 4b0a8b2 (commit seul) : 8 sur 36 dans les quatre fichiers touchés (workflows-j3
3 sur 7, verif-j3 3 sur 14, releve-ci 1 sur 8, criteres-j3 1 sur 7) ; l'essai de D5 passait déjà, et il prend MC6.
À 074f4f6 : 1 sur 9 (releve-ci). Après le code : 45 sur 45 dans les sept fichiers du lot.

Mutations appliquées dans une copie jetable de b8da0d3, une à une, puis rendues ; chacune fait échouer au moins un
essai : contre-épreuve prématurée ôtée (3 échecs, tests/verif-j3.test.mjs) ; à la borne, `pc < t.p1` (2) ; case sans
lieu acceptée (3) ; `--branche` qui accepte d'autres fichiers (3), un plan absent (3), une base inconnue (3) ; doublons
ignorés (1, tests/releve-ci.test.mjs) ; journal d'une tâche sautée lu (1) ; `fetch-depth: 0` ôté de verification.yml
(1, tests/workflows-j3.test.mjs) ; `shell: bash` ôté de batteries-j3.yml (1) ; étape `--branche` ôtée (1) ; J3-108
remis « passe » (2, tests/criteres-j3.test.mjs) ; MC6 de la contre-épreuve (1, tests/releve-ci.test.mjs).

### 9.4 Registre

Le correctif passe par le registre des tâches (`docs/v2/j3/taches.md`), dans la ligne de K1-1 et non dans une ligne
neuve : une seconde ligne « tâche » ferait de la reprise « la tâche suivante », et `verif-j3 --taches` relèverait alors
la contre-épreuve non tenue de K1-1 comme un manquement (une tâche suivie d'une autre sans contre-épreuve tenue). La ligne
de K1-1 porte désormais tous ses commits (dernier commit de code : b8da0d3) et les mutations de la reprise ; celle de sa
contre-épreuve porte son hash, 4a7f5e7 ; une seconde contre-épreuve de K1-1 est inscrite « à faire ». `node
tools/verif-j3.mjs --taches` : code 1, un seul manquement, 09a7fe2 de P0 (§ 7, point 1) ; P0-2 et K1-1 en attente de
leur contre-épreuve.

### 9.5 Au directeur

1. **J3-108, seuil 3** (D2). La voie (a) est appliquée parce qu'elle ne fait que retirer une affirmation : J3-108 est
   « en cours ». Pour le fermer, deux voies, au choix du directeur :
   - (b), proposée par la contre-épreuve et reprise ici : le workflow n'écrit plus aucune durée. Il faut alors que
     `tools/tranche-ci.mjs` ôte `temps` des lignes qu'il réécrit et `tempsCalcul` de « @@ tache », et que la tâche agreger
     n'écrive ni `temps` ni `heures` ; le « temps de calcul » sort de budget.md, et J3-109 garde l'occupation des
     machines, que le cahier demande (« la dépense réelle tirée des durées des tâches »). Une nouvelle poussée de J3-108
     (25 parties de J1-11 et la comparaison au conteneur) coûte de l'ordre de 0,07 heure-cœur, comme le run 48759282472.
   - ou une décision qui lit « aucune mesure de temps » comme « aucun outil de mesure lancé par le workflow, et aucun
     verdict de temps » ; elle se cite au registre (champ `decision` de J3-108), et l'essai de D2 accepte alors « passe ».
   Proposition : (b).
2. **Le lieu exigé pour toute case** (D3). Lecture stricte de la partie 5 § 7.2. Conséquence : une case de scène du J1 ou
   du J2 sans lieu (par exemple J2-03 au duel) ne peut pas entrer dans un plan de batteries du J3 ; aucune batterie du
   cahier n'en joue (J3-108 joue J1-11 à Éveil, la non-régression du J1 et du J2 passe par J3-112). Proposition : garder.
3. **La reprise d'une tâche après une contre-épreuve non tenue** (§ 9.4). Proposition : elle se fait dans la ligne de la
   tâche, qui garde son code ; la contre-épreuve non tenue reste inscrite ; une nouvelle contre-épreuve suit.
4. **essais.yml** (repris tel quel du J2, décision 49) a la même faiblesse que D7 dans sa tâche plan
   (`ls … | xargs … | sed … | jq … | jq …` sous `bash -e` sans pipefail). Non changé ici : le moteur du J2 est repris
   tel quel. Proposition : `defaults: run: shell: bash` à la prochaine tâche qui le touche.
5. Les points 1 à 4 du § 7 restent ouverts tels quels ; le point 5 est remplacé par le point 1 ci-dessus.

### 9.6 npm test, vérification

Sur b8da0d3 (le code final de la reprise ; seuls des documents suivent), sous `nice -n 19`, avec un autre agent au
travail sur la machine (charge 3,5 à 4,3 sur 4 cœurs, sous charge) :

- `nice -n 19 npm test` : `# tests 1517`, `# pass 1511`, `# fail 6`, `# skipped 0`, `# todo 0`, en 914 s (sous charge).
  Les six sont ceux de la dette nommée, et eux seuls : 324 et 325 (coupe de tronc contournée, vraie boucle), 419
  (exploration clairsemée), 421 et 422 (famine du tiers lointain, graines 1 à 5 et 1 à 20), 1438 (« trésor : à deux
  nutriments … base de non-régression prise à 05807ab »). Aucun intermittent R2. Le passage a commencé sur 135924b ;
  les fichiers changés ensuite (tools/releve-ci.mjs et son essai) ont été lus à leur tour, comme le montre l'essai
  1079, « un run dont des tâches sont sautées … se relève », passé ; ils sont rejoués seuls après coup : 9 sur 9.
- Dans la CI du projet, sur 135924b : 1 516 essais, les six de la dette seuls (§ 9.1, D1).
- `npm run verifier` : « vérification : 188 fichiers, syntaxe correcte ».
- `node tools/verif-j3.mjs --taches` : code 1, le seul manquement de P0 (09a7fe2) ; P0-2 et K1-1 en attente.
- `node tools/verif-j3.mjs --registre --cahier <cahier>` : ok, 114 critères (109 « a faire », 5 « en cours » dont J3-108,
  aucun « passe »).
