# Contre-épreuve du lot E4c (J3, décision 100 g, rang 20 bis)

Agent des contre-épreuves, qui n'a écrit aucun commit d'E4c. Copie propre : `git worktree add --detach /tmp/contre-e4c
5543d0a` (tête d'E4c, = origin/j3), et une copie jetable pour les mutations (`/tmp/contre-e4c-mut`), retirées à la fin.
Toutes les durées sont **sous charge** (4 cœurs partagés avec la file du J4, `nice -n 19`, mes mutations tournant en même
temps que la suite).

**Verdict : non tenu.** Les trois points livrés (100 g, 100 d, 100 c) sont reproduits, la suite et les vérificateurs
aussi ; mais le rapport du lot affirme au directeur que `phaseRelais` n'a de définition « ni dans le cahier ni dans la
conception » et propose une règle qui contredit la conception et le code déjà présent (D1, majeur). La correction est
de texte (lot-e4c.md § 3 et § 6) ; aucun code n'est en cause.

## 1. Ce qui est reproduit

| Point du rapport | Ma commande | Constat |
|---|---|---|
| Suite complète | `( time nice -n 19 npm test )` sur 5543d0a | 2 529 essais, 2 523 passent, 6 échouent : 522, 523, 642, 644, 645, 2334, la dette nommée, rien d'autre ; aucun intermittent R2. 34 min 11 s murales (processeur 89 min 30 s), sous charge |
| Vérificateur | `nice -n 19 npm run verifier` | code 0, « vérification : 229 fichiers, syntaxe correcte » |
| Registres | `node tools/verif-j3.mjs --taches` ; `--registre --cahier <cahier du J3>` | `ok: true`, 0 violation, attente « E4c-1 : aucune contre-épreuve inscrite » ; registre `ok: true`, 114 critères |
| 13 mutations du lot | depuis la copie propre : `nice -n 19 node tools/sondes/mutations-e4c.mjs /tmp/contre-e4c-mut` | code 0, 13 sur 13 prises, mêmes comptes que lot-e4c.md § 5.1 (CB2 1/7, CB3 2/7, CB6 2/7, C1 1/7, C2 3/7, C3 5/7, C4 5/7, C5 1/7, C6 1/7, C7 4/7, C8 1/7, C9 1/7, C10 1/20) ; 1 min 20 s murales |
| Essais de 100 c avant le code | copie jetable à 909f459 (essais neufs, code de 0f126a0) : `node --test tests/organes-e4c.test.mjs tests/organes.test.mjs tests/etat.test.mjs tests/outils-diagnostic.test.mjs` | 7 échecs : les quatre essais C × 4 (n° 16 à 19), la Citerne mordue (28), la scène de tous les champs (10), la fumée de mutations-e4c (68) — la liste du rapport (mon filtre de noms n'a pas filtré : 121 essais joués, 114 passent) |
| Essais de 100 g | copie jetable à d356425 : `node --test tests/organes-e4c.test.mjs` ; puis `mutations-e4c.mjs … --seules=CB2,CB3,CB6` | 3 sur 3 passent sur le code d'avant (le code était juste) ; sous mutation : CB2 1 sur 3, CB3 2 sur 3, CB6 2 sur 3, toutes prises. Le « 1 échec sur 29 » de CB2 vient d'un script hors dépôt : non reproduit tel quel, la prise l'est |
| Ordre essai/code (`git log -p`) | `git show --stat` de chaque commit | d356425 (essais seuls) → 0f126a0 (doc) → 909f459 (essais seuls, refontes citées) → 95067dc (code) → 92a4982 (sonde, sa fumée commise avant en 909f459) → 75aba56 → 5543d0a (doc, registres) |

### 1.1 Lecture du diff (61ab479..5543d0a, 27 fichiers)

- **Refontes d'essais** : `tests/organes.test.mjs` (Citerne mordue, stock lu avec facteurC) et `tests/etat.test.mjs`
  (`champs.facteurC` ajouté aux exclus de la scène de l'acte I, comme `travail.contactPression` avant lui) ; l'une et
  l'autre citent leur forme d'avant. Aucune assertion retirée ni affaiblie : le jumeau `a` garde facteurC 1, la lecture
  est la même au bit près hors Citerne.
- **Lecteurs de C·φ** : j'ai relu chaque lecture de `capacite`/`capaciteVeine` de `src/` et `tools/` qui ne porte pas
  facteurC (`grep … | grep -v facteurC`) : il ne reste que des rapports de capacités (transport l. 819, tissu l. 367, sel,
  veines, rendre, contact l. 264) où le facteur s'annule, et des commentaires. Les écritures φ += q/C (coeur.js l. 876,
  transport l. 796 et 833) et le partage de croissance (croissance.js l. 204) portent facteurC.
- **Passages** (`passagesCiterne`) : sortie avant entrée, sur la liste `cellulesC` ; une cellule morte, revenue à 1 par
  `retirer` (champ vivant), est ôtée de la liste sans toucher φ. Je n'y ai pas trouvé de double entrée ni de cellule
  laissée à 4.
- **Aucune donnée de lieu, aucune règle neuve** hors de 100 (c) ; aucune lecture de l'état logique par l'écran.
- **Aucun identifiant de personne** dans le diff.

### 1.2 Mes mutations (copie jetable, une à la fois, fichier rendu ; script hors dépôt)

Essais joués : `tests/organes-e4c.test.mjs`, `tests/organes.test.mjs`, `tests/etat.test.mjs` (32 essais) ; X4 et X5
aussi sur les 24 fichiers qui nomment la Citerne, plus `lignes`, `fusion` et `phage` (243 essais, 5 min 51 s murales).

| Id | Mutation | Résultat |
|---|---|---|
| X1 | **ordre** : `passagesCiterne` avant `refaireEffets` dans `refaireOrganes` | prise, 5 sur 32 |
| X2 | **signe** : à l'activation φ ← 4·φ au lieu de φ/4 | prise, 4 sur 32 |
| X3 | **oubli d'état** : `refaireOrganesRepris` ne relit pas la liste des cellules à 4 | prise, 2 sur 32 (600 tics et instantané ; « organes livrés ») |
| X4 | trésor rendu au cœur (coeur.js l. 871) sans facteurC | **survit** (0 sur 243) |
| X5 | partage de croissance (croissance.js, Ci) sans facteurC | **survit** (0 sur 243) |
| X6 | stock du corps marqué (`objectifs-acte2.js`, stockMarque) sans facteurC | survit (0 sur 32) |
| X7 | champ du stock de P de la trame (trame.js) sans facteurC | survit (0 sur 32) |
| X8 | stocks du Phage sans facteurC | survit (0 sur 32) |
| X9 | transport K = 1, chantier en trop, sans facteurC | survit (0 sur 32) |

Les trois mutations demandées (signe, ordre, oubli d'état) sont prises. X4 à X9 visent des lignes justes à la lecture,
mais qu'aucun essai ne garde (m1). Sonde à moi : une Citerne posée sur 20 cellules du front du disque d'essai
(`sceneDisqueNourri`, graine 3) : le disque ne pousse pas en 600 tics (200 cellules au début et à la fin), si bien que
X5 n'y change rien non plus (écart de matière relatif ≤ 1,7e-15 avec et sans X5).

## 2. Défauts

### D1 (majeur) — `phaseRelais` est défini ; le rapport dit le contraire au directeur et propose une règle qui le contredit

lot-e4c.md § 3 : « `phaseRelais` n'a de définition ni dans le cahier (cité l. 4227 et l. 6441 seulement) ni dans la
conception » ; § 6.1 (b) propose « `phaseRelais` = tic de naissance du relais modulo le battement de l'organisme ». Or :

- la conception (`travail/conception/revision3/revision3.md`, § 4 POULS, l. 1485) : « Au départ, prochain_c = 0 ; un
  relais part à 0 ou à T_o/2 (phaseRelais). » ; l. 1620 : « regler {parametre : cran | curiosite | garde | phaseRelais,
  valeur} » ; l. 45 : « Régler … Cœur : cran du pouls, Curiosité, Garde, phase des relais » ; l. 783 : la notion « Phase
  des relais » est celle du lieu 17, Les murs ;
- le code la porte déjà : `REGLAGES.phaseRelais` (parametres.js l. 224, sans valeur : notion d'après, fermée),
  `org.etat.verrous.phaseRelais` (corps.js l. 229), `phaseRelais` dans `NOMS_NOTIONS` (charger.js l. 81), et
  `coeurs[].phase`, « celle des relais » (modele.md l. 1914 ; coeur.js l. 646 : un cœur provisoire prend la phase de
  `coeurs[0]`).

`phaseRelais` est donc un réglage du joueur (0 ou T_o/2), fermé au J3 ; la proposition (b) en ferait une règle
automatique qui n'existe nulle part. De même, « Le code n'a aucun champ relais dans les cœurs … ajouter un champ aux
cœurs touche les empreintes du J2 » omet `coeurs[].phase`, déjà là pour les relais. Le reste du § 3 (sort du relais à
l'étiolement, « valeur enfermée », fenêtre de l'« extraction », face de la Boucle) est bien ouvert dans la conception
(l. 400, 405, 1693 à 1703) et peut aller au directeur tel quel.

**Attendu** : lot-e4c.md § 3 et § 6.1 corrigés (citer revision3.md l. 45, 1485, 1620 et le code ; retirer ou refaire la
proposition b : sous la notion fermée, un relais part à la phase par défaut, 0, comme le provisoire qui prend celle de
`coeurs[0]`) ; la ligne « auDirecteur » qui en découle refaite ; seconde contre-épreuve de cette correction.

### m1 (mineur) — six lectures de facteurC sans essai, dont deux de matière

X4 (trésor rendu au cœur) et X5 (partage de la croissance) sont des lignes de matière : fausses, elles créeraient ou
détruiraient du P et du S dès qu'un cœur rend son trésor sur une cellule de Citerne ou qu'une cellule de Citerne donne
naissance ; elles survivent à 243 essais, parce que l'essai de 600 tics (disque qui ne pousse pas, cellules choisies hors
des cœurs) n'atteint ni l'un ni l'autre cas. X6 (stockMarque : la victoire de Carmin se lit « 100 P en stock du corps
compté ») est la mesure du lieu suivant. **Attendu** : avant L3, un essai de matière exacte où une cellule de Citerne
active donne naissance et où un cœur rend son trésor sur une cellule à facteurC 4, et un essai où stockMarque et le
champ 36 de la trame (stock de P) lisent 4·C·φ ; X4 à X8 ajoutées à une sonde de mutations.

### m2 (mineur) — « la mort du site » est couverte par une phrase vide

lot-e4c.md § 1.4 : « un site qui meurt n'a plus de cellules de Citerne active ». Dans le code, un site voué ne meurt
jamais : seul un germe s'efface avec sa piste (sites-organe.js l. 305, `majGerme`) ; ce qui est couvert, c'est la mort des
cellules (essai « mort ») et l'étiolement. **Attendu** : la phrase le dit ; si le directeur veut une mort du site voué, c'est
une règle à trancher.

### Observations

- o1 : CB2 « 1 échec sur 29 » (d356425, rapport § 1.1) vient d'un script du scratchpad hors dépôt ; je reproduis la prise
  (1 sur 3 sur organes-e4c à d356425, 1 sur 7 à la tête), pas le compte.
- o2 : le coût du tic n'est pas mesuré ; la décision 144 (e) interdit toute mesure de coût pendant que l'autre file teste.

## 3. Critères portés

| Critère | Verdict |
|---|---|
| 100 (g) : les deux essais manquants (CB2 ; CB3, CB6) | tenu |
| 100 (d) : modele.md § 3.21 et § 3.3 suivent le code | tenu (relu) |
| 100 (c) : Citerne C × 4, essai de matière exacte d'abord | tenu (7 échecs avant le code, 13 sur 13 prises, mes signe, ordre et oubli d'état pris ; m1) |
| Sonde mutations-e4c et sa fumée | tenu |
| Rapport, registre, budget | non tenu (D1) |
| J3-53 point 8, Jardin, Enclos, ρ_jar, ρ_enc | non portés (au directeur) ; la raison donnée pour le relais est fausse en partie (D1) |
