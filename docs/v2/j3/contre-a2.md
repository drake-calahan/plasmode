# Contre-épreuve du lot A2 du J3 : les candidats de l'expert Troc, accepter, Tribut, Pacte et Fusionner

Je suis l'agent des contre-épreuves et je n'ai écrit aucun commit du lot A2. Méthode du § 7.1 du cahier (partie 5
§ 8.1) :
- chaque essai rejoué ;
- l'ordre essai/code relu dans `git log -p`, puis rejoué commit par commit dans des copies jetables (`git archive`) ;
- les 25 mutations du lot appliquées une à une, plus des mutations à moi : un signe, un ordre, deux oublis d'état, et
  trois sur les conditions que nomme le critère du § 7.1 (« Humeur < +5 pour Pacte et Fusionner, trésor insuffisant
  pour Troc et Tribut ») ;
- le diff lu ligne à ligne ;
- la CI relue par `gh api`.

Tout s'est fait au conteneur (4 cœurs partagés, charge relevée entre 1,4 et 6,2), sous `nice -n 19`, avec au plus deux
processus lourds. **Tous les temps sont pris sous charge.**

Copie propre : `/tmp/contre-a2` (`git worktree add --detach`, 420f325, la tête de A2-1). Copies jetables (`git archive`)
dans le dossier de travail : une à chacun des commits c54d864, 65a7576, 767594d, 0519336, 3a52377, 7ec542c, 59bb97d et
f51b34a, et deux à 420f325 pour les mutations.

**Verdict : tenu.** Tout ce qu'affirme le rapport (lot-a2.md) est reproduit :
- la preuve du § 7.1 (A2 (6)) passe ;
- les 8 essais passent, 62 sur 62 avec les essais de l'expert d'avant ;
- 25 mutations sur 25 sont prises, avec le même nombre d'échecs que le tableau du § 5.3 ;
- couloir-a1 redonne les chiffres de lot-a1.md ;
- dans `npm test`, seuls les six essais de la dette échouent ;
- le vérificateur sort avec le code 0, et `verif-j3` dit ok.

Il ne reste aucun défaut bloquant ni majeur. Il reste deux mineurs (m1 et m2, § 5), et des points pour le directeur
(§ 6).

## 1. Ordre essai/code (J3-111)

`git log --stat 96d5930..420f325` donne cet ordre :
1. 344d288 : budget.md seul ;
2. c54d864 : l'essai seul ;
3. 65a7576 : expert.js seul ;
4. 767594d : l'essai seul ;
5. 0519336, 3a52377, 7ec542c, 59bb97d : expert.js seul, un commit par candidat ;
6. f51b34a : objectifs-acte2.js seul ;
7. a96a0b2 : la fumée seule ;
8. 907d679 : la sonde ;
9. 3bf7fce : des commentaires seuls ;
10. 420f325 : les documents.

Après 767594d, `git diff 767594d 420f325 -- tests/expert-a2.test.mjs` est vide : aucun essai n'a été refondu après coup.

J'ai rejoué `nice -n 19 node --test tests/expert-a2.test.mjs` à chaque commit, dans une copie de son arbre :

| Commit | Essais | Passent | Échouent | Ce qui passe |
|---|---|---|---|---|
| c54d864 (essais, sans code) | 3 | 0 | 3 | — |
| 65a7576 (Troc) | 3 | 1 | 2 | A2 (1) |
| 767594d (essais d'après) | 8 | 1 | 7 | A2 (1) |
| 0519336 (accepter) | 8 | 2 | 6 | + A2 (2) |
| 3a52377 (Tribut) | 8 | 3 | 5 | + A2 (3) |
| 7ec542c (Pacte) | 8 | 4 | 4 | + A2 (4) |
| 59bb97d (Fusionner) | 8 | 7 | 1 | + A2 (5), (6), (7) |
| f51b34a (ΔA) | 8 | 8 | 0 | + A2 (8) |

C'est exactement le relevé du rapport (§ 1.2) et du registre : chaque essai est vu échouer, et il est commis avant le
code qui le fait passer. Le test de fumée de `mutations-a2.mjs` (a96a0b2) précède le script (907d679).
`node tools/verif-j3.mjs --taches` sort avec `ok: true` et aucune violation. Ses seules attentes sont P0-2 (d'avant) et
A2-1, la tâche que cette contre-épreuve vient inscrire.

## 2. Critères portés

| Critère | Verdict | Constat |
|---|---|---|
| § 7.1, la preuve du lot : sur une scène à deux organismes en contact, l'expert propose chacun des cinq actes quand ses conditions sont réunies, et aucun quand elles ne le sont pas | reproduit | A2 (6) passe. `deciderExpert` rend le Troc, le Tribut, accepter, le Pacte et Fusionner, et la règle accepte chacun (`refusDe` rend null). Avec un trésor insuffisant, ou à Humeur +4 pour le Pacte et pour la Fusion, la liste ne contient que le code 0, et la décision est null. Les mutations C1, C2 et C3 (§ 3.2) font échouer A2 (6). |
| Les candidats `traiter {troc}`, `accepter`, `traiter {tribut}`, `traiter {pacte}` et `traiter {fusionner}`, avec leurs prix et leur ΔA | reproduit | Les essais A2 (1) à (5) et A2 (8) passent. J'ai recalculé à part la valeur de la Fusion sur la scène de A2 (5) : ΔR = 129,4 = 100 (les trésors) + 29,4 (la matière vue), le chiffre de lot-a2.md § 2. Chaque condition du candidat est confrontée à la règle (§ 4). |
| Chaque candidat a son essai d'abord, vu échouer, commis seul, puis branché dans un autre commit | reproduit | § 1. |
| L'expert rejoue sans régression ses critères d'avant | reproduit | Les essais de l'expert passent 62 sur 62 en 29,7 s réel : expert-acte2, expert, objectifs-acte2, arene-acte2, plus les 8 essais d'expert-a2 (54 + 8). `nice -n 19 node tools/sondes/couloir-a1.mjs` (9,7 s) : bras munis, 5 victoires sur 5 ; l'expert gagne aux tics 730, 760, 730, 790 et 790, le novice aux tics 730, 760, 730, 730 et 790 ; 3 `deplacerCoeur` ; le cœur finit en [73,52] ; bras privés, 0 victoire. Ce sont les chiffres de lot-a1.md § 3. |
| Mutations sous `tools/sondes`, avec un test de fumée (décisions 78 f et 86 j) | reproduit | 25 sur 25 prises (§ 3.1). Les motifs `--verifier` des sondes a1, i2, i2b, l1 et a2 sortent avec le code 0, et chaque motif est trouvé une fois (21, 15, 22, 19 et 25 lignes). |
| `npm test` (seule la dette peut échouer) et `npm run verifier` | reproduit | `nice -n 19 npm test -- --test-concurrency=2` : 2 302 essais, 2 296 passent, 6 échouent, 18 min 17 s réel. Les six échecs sont ceux de la dette : 450, 451, 570, 572, 573 et 2135. Rejoués seuls (`--test-name-pattern`, une seule concurrence), ils échouent 6 sur 6, en 1 min 12 s. Aucun intermittent R2. `nice -n 19 npm run verifier` sort avec le code 0 (« 227 fichiers, syntaxe correcte »). `verif-j3 --registre` dit ok, avec 114 critères. |

**CI.** Le run 49450036719 (Vérification, événement pull_request, 420f325), job 152220928687, a été relu par
`gh api …/actions/jobs/152220928687/logs` : `# tests 2302`, `# pass 2296`, `# fail 6`, les mêmes six (450, 451, 570, 572,
573, 2135). Le run de poussée 49450029644 était encore en cours au moment de cette contre-épreuve.

## 3. Mutations

### 3.1 Celles du lot

Commande : `nice -n 19 node tools/sondes/mutations-a2.mjs <copie jetable de 420f325>`. Résultat : **25 sur 25 prises**,
en 1 min 8 s réel. Le nombre d'échecs de chaque mutation est celui du tableau de lot-a2.md § 5.3 :

| Échecs | Mutations |
|---|---|
| 6 | X2t |
| 4 | X2a, X2b |
| 3 | X2f |
| 2 | X2c, X2r, X2u |
| 1 | toutes les autres |

Le cahier ne nomme aucune mutation pour A2. Son critère nomme des conditions ; je les ai mutées moi-même, en C1 à C3
(§ 3.2), en plus de X2r (le Pacte à Humeur +4) et de X2t (Fusionner sans ses conditions).

### 3.2 Les miennes

Script : `nice -n 19 node mutations-contre.mjs <copie jetable de 420f325>`. Le script se trouve dans le dossier de
travail de cette contre-épreuve, pas dans le dépôt. Les mutations sont appliquées une à une ; l'essai rejoué est
`tests/expert-a2.test.mjs`. Durée : 25,9 s réel.

| Id | Mutation | Échecs sur 8 | Verdict |
|---|---|---|---|
| S1 | signe : le prix du Tribut ajouté au lieu d'être ôté (`3·h + v_J·x`) | 1, A2 (3) | prise |
| O1 | ordre : la tranche du code 11 rangée par acte décroissant | 2, A2 (3) et A2 (7) | prise |
| E1 | oubli d'état : `donsRonde` oublié dans le gain d'Humeur (Troc, accepter) | 1, A2 (1) | prise |
| E2 | oubli d'état : une cellule à contactN 255 (elle ne perd pas) comptée dans l'attrition | 1, A2 (4) | prise |
| C1 | critère : le trésor du Troc non vérifié | 2, A2 (1) et A2 (6) | prise |
| C2 | critère : le trésor du Tribut non vérifié | 3, A2 (3), (6) et (7) | prise |
| C3 | critère : l'Humeur ≥ 5 du Pacte non vérifiée | 2, A2 (4) et A2 (6) | prise |
| T1 | à titre d'information (écart E4 du rapport) : la tranche du code 11 non triée | 0 | survit, comme déclaré (m2) |
| T2 | à titre d'information : la garde `fusionFaite` de l'expert ôtée | 0 | survit ; mutation équivalente, car `conditionsFusion` la vérifie déjà (sa condition c5) |

## 4. Lecture du diff

- **Conditions de la règle.** J'ai comparé chaque candidat à `troc.js`, `fusion.js` et `commandes.js` (`troquer`,
  `tributer`, `pactiser`, `fusionnerC`, `accepter`).
  - **Troc.** On retrouve le contact, l'Humeur ≥ 0, le cœur du joueur choisi par `coeurJoueur` sur la cellule de
    contact, le trésor ≥ x, le y de `trocRendu`, et le contrôle du débordement des deux côtés.
  - **Tribut.** On retrouve le trésor ≥ x et le plafond de la rivale ; il n'y a aucune condition d'Humeur.
  - **Pacte.** On retrouve le contact, `sousPacte` et `PACTE.seuil`.
  - **Fusionner.** On retrouve `fusionFaite`, le contact et `conditionsFusion`.
  - **accepter.** On retrouve `propositionOuverte`. Le y recalculé suit la même formule que `yDe`, et les débordements
    sont vérifiés dans l'ordre de `accepterTroc`.
  - **Humeur gagnée.** Le gain d'Humeur (`humeurEchange`) suit `echanger`. Pour accepter, le net vu de la rivale est
    bien `v_R(k2)·y − v_R(k1)·x`.
  - **Écart.** Le seul écart à la règle est m1 (§ 5).
- **Règles et données.** Aucune règle ni aucune donnée de lieu ne change : le diff ne touche ni `commandes.js`, ni
  `troc.js`, ni `fusion.js`, ni aucun JSON de lieu. `estimerActeII` (objectifs-acte2.js) n'a qu'un appelant, l'expert :
  `grep estimerAvancement` sur `src/` et `tools/` ne trouve que lui.
- **Ce qui n'est pas tranché.** Les formes de ΔR et de ΔA ne sont pas écrites au cahier. Elles sont portées en Choix,
  A2-1 à A2-10, au directeur. Le Choix de la partie 4 § 3.2 (« l'expert compte aussi l'Humeur gagnée, par le terme ΔR
  de la partie 2 (valeur d'une Humeur) ») couvre le terme 3·h. Aucune règle neuve n'est entrée en silence.
- **Vue de l'expert.**
  - Pour vérifier les conditions, l'expert lit chez la rivale le trésor de chaque nutriment et son plafond. La trame
    (champ 23, colonne 9) ne publie que son trésor total de S. Le fantôme du Troc (`src/jeu/fantome.js`, qui appelle
    `trocRendu`) rend au joueur le y et le refus que donne cette lecture. Le Choix A2-7 couvre ce point ; je le renvoie
    au directeur avec E1.
  - L'écart E1 (`conditionsFusion` lit la biomasse de toutes les cellules de la rivale) est vérifié dans `fusion.js`
    (`biomasse`, condition c4). La trame publie la matière de la rivale en S (`bilan.matiere[0]`, champ 23, colonne 8),
    pas sa biomasse Σ m. E1 reste donc tel que l'auteur le déclare.
  - Rien n'est lu par l'écran : l'expert est dans `src/jeu/` et lit le monde, comme avant le lot.
- **Relevés.** Les chiffres du rapport que j'ai recomptés sont tous reproduits : les échecs de chaque mutation, les 54
  essais d'avant, couloir-a1, le compte de la suite, les six de la dette et la valeur 29,4 de la Fusion. Aucun ne paraît
  inventé ni recopié.

## 5. Défauts

- **m1 (mineur).** Pacte et Fusionner ne sont pas proposés quand la rivale n'a pas de cœur principal, c'est-à-dire que
  tous ses cœurs sont provisoires (de même quand `coeurJoueur` rend −1). Pourtant, la règle accepte alors le Pacte. La
  cause est la garde `if (hj < 0 || hr < 0) continue;` de `candidatsActesII`, qui couvre les quatre actes, alors que
  seuls le Troc et le Tribut lisent ces cœurs.
  - Reproduction : sur `sceneTroc` (notions troc, tribut, pacte, fusionner), avec le trésor du joueur à [10, 10],
    l'Humeur de la rivale à 5 et `contactN` à 5 sur la cellule (46, 15), il y a 1 candidat Pacte. Après
    `H.provisoire = 1` sur chaque cœur de la rivale, `coeurPrincipal` vaut −1 et il ne reste aucun candidat Pacte, alors
    que `executer` du Pacte n'est pas refusé (`refusDe` rend null).
  - Attendu : seuls le Troc et le Tribut sont soumis à cette garde.
  - Cet état est rare, et aucun essai du critère n'y touche.
- **m2 (mineur, déclaré E4).** Aucun essai ne garde le tri par (rivale, acte) de la tranche du code 11 : la mutation T1
  survit. Le départage de `deciderExpert` se fait sur les champs (V, code, cible, acte), donc ce tri ne compte que pour
  la troncature à 64 candidats (E3).

## 6. Au directeur (rien de tranché ici)

- Les Choix A2-1 à A2-10 de lot-a2.md § 4, que je reprends sans avis contraire.
- E1 : la lecture de la biomasse non révélée de la rivale par `conditionsFusion`.
- La lecture, par l'expert, du trésor de chaque nutriment de la rivale et de son plafond (A2-7), plus large que ce que
  publie la trame.
- m1 : proposer que la garde des cœurs ne porte que sur le Troc et le Tribut, avec un essai d'abord.

## 7. Commandes

Toutes ont été lancées dans `/tmp/contre-a2` (420f325), sous `nice -n 19` :
- `npm test -- --test-concurrency=2`
- `npm run verifier`
- `node --test tests/expert-acte2.test.mjs tests/expert.test.mjs tests/objectifs-acte2.test.mjs tests/arene-acte2.test.mjs tests/expert-a2.test.mjs`
- `node tools/sondes/couloir-a1.mjs`
- `node tools/sondes/mutations-a2.mjs <copie>`
- `node tools/sondes/mutations-<a1|i2|i2b|l1|a2>.mjs . --verifier`
- `node --test --test-concurrency=1 --test-name-pattern="coupe de tronc est contournée|coupe d'une vraie boucle|exploration sans cible reste clairsemée|tiers lointain survit au plus|base de non-régression prise à 05807ab" tests/coupe.test.mjs tests/emergence.test.mjs tests/tresor.test.mjs`
- `node tools/verif-j3.mjs --taches` et `--registre`
- `gh api repos/drake-calahan/plasmode/actions/jobs/152220928687/logs`
