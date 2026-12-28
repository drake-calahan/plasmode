# Contre-épreuve du lot I2b (tâche I2-2)

Agent des contre-épreuves, qui n'a écrit aucun commit du lot I2b. Tête éprouvée : 2a31c3c (branche j3), dans une copie
propre (`git worktree add --detach /tmp/contre-i2b 2a31c3c`). L'ordre essai puis code est rejoué dans une copie jetable
(`/tmp/contre-i2b-h`), posée tour à tour à chaque commit d'essai et de code, puis à 2a31c3c pour les mutations, une à la
fois, le fichier rendu après chaque passage (`git status --short` vide à la fin). Toute durée est prise au conteneur,
**sous charge** (4 cœurs partagés), sous `nice -n 19`, avec au plus 2 processus lourds à la fois. Mes sondes restent au
scratchpad de la session, dossier `ci2b/` : `mutations.mjs` (mes mutations et celles que les en-têtes d'essais nomment).

Pièces lues :
- cahier du J3 : § 0.16 (décisions 92 à 95), § 0.15 (89 g, 90 e), § 7.1 (rang 8 bis), § 8 et partie 5 § 9 ; partie 5
  § 2.2, § 2.3, § 2.5, § 3.1, § 3.3, § 5.1 à § 5.3 ; critères J3-85 à J3-101 (§ 10.A à § 10.D) ;
- lot-i2b.md ; les lignes du registre (taches.md, criteres.json, budget.md) ;
- le diff 9839c74..2a31c3c, ligne à ligne (code, essais, trame.md, outils, registres).

**Verdict : renvoyé** (« non tenu » au registre). Les points imposés 92 (e), 92 (a, n1) et 94 (f) se reproduisent, comme
J3-88 (cœur, objectif), J3-89, J3-90 et J3-91 pour leur part I2, et la chaîne de J3-100 sur le couloir. Chaque essai a été
commis avant son code, et je l'ai vu échouer avant le code. Les 13 mutations de l'auteur sont prises, mes 7 aussi.
`npm test` donne 1 914 essais, et seuls les six de la dette échouent, en local comme en CI.

Mais un défaut majeur reste, **D1** : `npm run verifier-ecran` ne joue aucun lieu livré. Un lieu livré avec sa politique
écran est passé sous silence, et l'outil rend « tous les seuils tiennent », code 0, sur le seul couloir. C'est l'outil que
J3-100 fait lancer à la tâche 4 de chaque lot de lieu : au premier lieu livré (L2), il donnerait un succès sans avoir joué
le lieu. Sept défauts mineurs s'y ajoutent (m1 à m7).

## 1. Ce qui est reproduit

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Suite complète | `time nice -n 19 npm test` à 2a31c3c | 1 914 essais : 1 908 passent, 6 échouent, 0 annulé, 0 sauté, 0 à faire ; 13 min 28 s réel, 39 min 33 s utilisateur, sous charge. Les six échecs sont la dette nommée : n° 419 (coupe de tronc contournée), 420 (vraie boucle), 533 (exploration clairsemée), 535 et 536 (famines du tiers lointain), 1817 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun intermittent R2 | tenu |
| CI de la tête | `gh api …/actions/runs?head_sha=2a31c3c…`, puis `…/actions/jobs/<id>/logs` | runs 49065534663 (poussée) et 49065536825 (demande de fusion), jobs 150926850900 et 150926858010 : chacun `# tests 1914`, `# pass 1908`, `# fail 6`, les mêmes six numéros ; « vérification : 211 fichiers, syntaxe correcte » ; échec du job par les six de la dette seuls | tenu |
| `npm run verifier` | `nice -n 19 npm run verifier` | code 0 ; « recalages : 0 lieu livré, 0 clé changée » ; « vérification : 211 fichiers, syntaxe correcte » | tenu |
| `npm run verifier-ecran` (couloir) | `time nice -n 19 node tools/verifier-ecran.mjs`, puis `--json` | code 0 ; gagnée au tic 890 ; soumises `{ appeler: 1, deplacerCoeur: 3 }` ; décidées `deplacerCoeur: 13` ; 10 manquées ; 21 pas du cœur ; 0 refus « notion fermée » ; 0 commande directe ; 2 424 ms, sous charge. Mêmes chiffres que le rapport | tenu |
| Cause des 10 manqués (E3 du rapport) | `partieEcranActe2` au bruit 12 puis au bruit 0 (ma commande) | au bruit 0 : 10 décidés, 10 soumis, 0 manqué, gagnée au tic 790 ; au bruit 12 : 13 décidés, 3 soumis, 10 manqués. Le bruit des gestes est bien la cause | tenu |
| Registres | `node tools/verif-j3.mjs --taches`, `--registre`, `--criteres-md` | `--taches` : ok, 0 violation ; `--registre` : ok, 114 critères (8 passent, 22 en cours, 83 à faire, 1 échoue) ; `--criteres-md` ne change rien au fichier (`git status` vide) | tenu |
| Ordre essai puis code | `node --test` des fichiers de chaque commit d'essai, à ce commit puis au commit de code (copie jetable) | 261202f : 19 échecs sur 73, puis 0 sur 73 à 737917f ; 7d60fb9 : trame-j2 4 sur 12 ; f2a1da0 : passe (le code était juste, dit au rapport ; la mutation V1 le fait échouer) ; 0686f23 : carnet-fil en échec (LIGNES_PAGE absent), 3 sur 3 à 5951e79 ; cb125a2 : 5 échecs sur 19, 0 à 8109b9c ; 7132136 : 4 sur 32, 0 à dcf0c69 ; 42d7bec : observer-acte2 en échec (module absent) ; 983d481 : observer-j2 1 sur 5 ; 0 sur 9 à 8d54f20 ; d83f64a : automate-ecran-acte2 en échec (module absent), 4 sur 4 à 5d9b97c ; 2ed8004 : la fumée de mutations-i2b 1 sur 33, 0 à 02fc437. 9230da4 ajoute une assertion, sans en ôter | tenu |
| Essais refondus (92 e) | `git diff 9839c74 2a31c3c -- tests` | 24 assertions ôtées, toutes des tailles de trame (78·N + 17 412, 861 060, 1 031 100, 45 champs) ou la liste des clés d'observer() ; chacune remplacée par la taille de la décision 92 e (78·N + 17 424, 861 072, 1 031 112, 46 champs), forme d'avant citée en commentaire. Aucun seuil affaibli | tenu |
| Données des lieux | `git diff --stat 9839c74 2a31c3c -- src/logique/` | seuls bilan.js, corps.js, trame-format.js et trame.js changent (champ 46) ; aucun JSON de lieu, aucune règle de lieu | tenu |
| 92 (e) champ 46 | `tests/autodigestion-acte2.test.mjs` (dans npm test) ; mutations M1 à M3 | Float32 × 3 à 78·N + 17 412, trame de 78·N + 17 424 ; sur le couloir salé, le champ égale la perte d'un pouls à l'autre ; 0 hors du sel ; les empreintes du J2 tiennent (journaux-j2 passe dans npm test) | tenu |
| 92 (a), n1, voile de Traces | `tests/lentille-traces-dessin.test.mjs` ; V1 | globalAlpha relu égal à hab à 1/100 près ; à 0,6·hab, l'essai échoue | tenu |
| 94 (f) filIndisponible | `tests/carnet-fil.test.mjs` ; F1 | le texte passe le lexique, une fois par partie, ligne de 6 s ; la page le passe au commencement | tenu |
| J3-88 (cœur, objectif), part I2 | `tests/feuilles-acte2.test.mjs`, `gestes-acte2`, `hud-acte2` ; H1, H2, M4, M6 | chaque chiffre de la feuille du cœur égale les champs 11 et 45 ; [Déplacer le cœur] seulement avec la notion ; fiches 7 à 12 lues au champ 44, sans nom de notion, dans 200 et 344 px | tenu |
| J3-89, part I2 | `tests/observer-acte2.test.mjs` ; O1, O2, N6 | sur le couloir salé, à chaque fin de pouls, observer() égale `acte2()` de tools/grandeurs.mjs (réserve : m5) | tenu |
| J3-90, part I2 | `tests/observer-acte2.test.mjs` | 19 lignes dans GRANDEURS_AFFICHEES, chacune avec champ, condition, chemin et définition ; les lignes 39 à 42 sans chemin, avec leur lot (réserve : m1, N3) | tenu |
| J3-91, part I2 | `tests/gestes-acte2.test.mjs` ; C1 à C3, M7, N4 | 4 touchers ; la commande égale champ par champ sur trois cibles ; hors du corps : refus écrit, sans fantôme ni commande | tenu |
| J3-100, chaîne, part I2 | `tests/automate-ecran-acte2.test.mjs` ; E1 à E3, M5 | NOTIONS_COMMANDES du § 5.3 ; Retenue et Déplacer le cœur par gestes ; sur le couloir, 0 refus, 0 commande directe, autant de soumises que de jouées | tenu |
| J3-100, outil « pour chaque lieu livré » | lecture de tools/verifier-ecran.mjs, l. 121 à 125, et ma mise à l'épreuve | voir D1 | non reproduit |
| J3-100, « chaque commande de l'acte II paraît » | sortie de verifier-ecran | non atteint, comme le rapport le dit : sur le couloir, seule `deplacerCoeur` est ouverte parmi les commandes de l'acte II | non atteint (déclaré) |

## 2. Mutations

### 2.1 Celles de l'auteur

`nice -n 19 node tools/sondes/mutations-i2b.mjs /tmp/contre-i2b-h` (copie jetable de 2a31c3c), 18,8 s réel sous charge :
**13 prises sur 13**, aux mêmes nombres que lot-i2b.md § 1.6 :

| Id | Essais en échec |
|---|---|
| C1, C2, C3 | 1 sur 7 chacune (gestes-acte2) |
| H1, H2 | 1 sur 15 chacune (feuilles-acte2) |
| H3 | 1 sur 5 (autodigestion-acte2) |
| O1, O2 | 2 sur 4 chacune (observer-acte2) |
| V1 | 1 sur 1 (lentille-traces-dessin) |
| E1 | 2 sur 4 ; E2 et E3 : 1 sur 4 (automate-ecran-acte2) |
| F1 | 1 sur 3 (carnet-fil) |

### 2.2 Les miennes

Dans la même copie jetable, une à la fois (`node ci2b/mutations.mjs /tmp/contre-i2b-h`) :

| Id | Genre | Mutation | Résultat |
|---|---|---|---|
| M1 | signe | bilan.js : la perte du pouls `p − a` au lieu de `a − p` | prise, 1 sur 9 (autodigestion-acte2, partie réelle) |
| M2 | oubli d'état | bilan.js : `autodigestionPouls` jamais remis à la fin du pouls (le champ devient un cumul) | prise, 1 sur 9 |
| M3 | ordre | bilan.js : `autodigestionPouls` mis à jour avant le calcul de la perte (perte toujours nulle) | prise, 1 sur 9 |
| M4 | signe | hud.js : temps restant de l'objectif abrégé en `tic − fin` | prise, 1 sur 25 (feuilles-acte2) |
| M5 | ordre | ecran.js : la cible touchée avant [Déplacer le cœur] | prise, 2 sur 4 (automate-ecran-acte2) |
| M6 | oubli d'état | controle.js : le bouton `objectif` ouvre toujours, ne ferme jamais | prise, 1 sur 7 (gestes-acte2) |
| M7 | oubli d'état | controle.js : le refus « hors du corps » garde l'attente de la cible | prise, 1 sur 11 (gestes-acte2, automate-ecran-acte2) |

Le cahier ne nomme aucune mutation aux critères J3-88 à J3-91 ni à J3-100 (§ 10.A à § 10.D). Les en-têtes des essais du
lot en nomment ; je les ai jouées aussi :

| Id | Mutation (nommée par) | Résultat |
|---|---|---|
| N1 | [Confirmer] du cœur sans contrôle du fantôme (en-tête d'automate-ecran-acte2) | **survit**, 0 sur 4 (m1) |
| N2 | chemin d'une ligne de la table faux, absent de la sortie (en-tête d'observer-acte2) | prise, 1 sur 4 |
| N3 | chemin d'une ligne de la table faux, mais présent : `acte2.traces.hab` → `acte2.traces.sel` (même en-tête) | **survit**, 0 sur 4 (m1) |
| N4 | le glisser pendant l'attente pose un Appel (en-tête de gestes-acte2) | prise, 1 sur 7 |
| N5 | verifier-ecran ne compte plus le refus « notion fermée » (à moi) | **survit**, 0 sur 4 (m2) |
| N6 | observer : cœurs repus de tous les nutriments, le choisi ignoré (à moi) | prise, 1 sur 4 |

## 3. Défauts

### D1 (majeur) : `npm run verifier-ecran` ne joue aucun lieu livré

- **Fichier** : tools/verifier-ecran.mjs, `principal()`, lignes 121 à 125.
- **Constat.** La boucle sur `LIEUX_ACTE_II` fait deux choses seulement :
  - pour un lieu non livré, elle écrit « pas encore livré » ;
  - pour un lieu livré sans politique, elle note un manquement.
  
  Un lieu livré **avec** sa politique n'est ni joué ni écrit. Le couloir se joue ensuite `if (parties.length === 0)`, et
  rien d'autre ne remplit `parties` : le couloir se joue donc toujours, et lui seul. L'en-tête de l'outil promet pourtant :
  « pour chaque lieu de l'acte II livré, graine 1, la politique écran du lieu joue la partie ». Aucun essai ne couvre
  `principal()`.
- **Reproduction** (copie jetable, rendue après). Dans tools/verifier-ecran.mjs :
  - poser `POLITIQUES_ECRAN_ACTE2 = { dedale: () => () => 0 }`, une politique qui ne décide rien et ne peut pas gagner ;
  - tenir `dedale` pour livré : `if (!(nom === 'dedale' || lieuChargeable(nom)))`.
  
  Puis `node tools/verifier-ecran.mjs`. La sortie :
  - liste les cinq autres lieux, sans un mot du dédale ;
  - écrit « couloir (aucun lieu de l'acte II livré ; politique des aides) : gagnée au tic 890 … » ;
  - finit par « résumé : 1 partie(s) … ; tous les seuils tiennent », **code 0**.
- **Attendu** (§ 10.D ; en-tête de l'outil) : pour chaque lieu livré, la partie de la graine 1 est jouée par sa politique
  écran et ses seuils sont appliqués ; ici, le dédale perdu donnerait « partie non gagnée », code 1. Le couloir ne se joue
  que si aucun lieu n'est livré.
- **Proposition.** D'abord un essai, vu en échec : faire de la boucle une fonction exportée qui reçoit les lieux livrés,
  leurs politiques et un chargeur, et vérifier que la table `{ dedale: politique perdante }` rend un manquement et que le
  couloir n'est pas joué. Puis le code : un appel à `partieEcranActe2` par lieu livré avec sa politique.

### Mineurs

- **m1, deux mutations nommées survivent.** Les en-têtes de deux essais les annoncent comme prises ; elles ne le sont pas.
  - En-tête de tests/automate-ecran-acte2.test.mjs, « le [Confirmer] du cœur sans contrôle du fantôme » : N1 survit,
    0 sur 4. Le prédicat de `confirmer` (même type, même cœur) ne peut d'ailleurs pas échouer après [Déplacer le cœur]
    sur une feuille du bon cœur.
  - En-tête de tests/observer-acte2.test.mjs, « le chemin d'une ligne de la table faux » : N2, un chemin absent, est pris ;
    N3, un chemin présent mais faux (`acte2.traces.sel` pour la ligne `selHab`), survit. L'essai ne regarde que la
    présence du chemin, pas que la valeur à ce chemin soit la grandeur de la ligne.
  
  Attendu : l'en-tête ne promet que ce que l'essai prend, ou l'essai prend ce que l'en-tête promet.
- **m2, le compte des refus « notion fermée » n'est éprouvé par rien.** C'est l'instrument d'un seuil de J3-100. N5 ôte
  le compte (`refus.autres++` seul) et survit, 0 sur 4. Le seuil « 0 refus » tient alors toujours.
  Attendu : un essai où un refus « notion fermée » se produit (une décision d'une notion fermée, sans le filtre de
  l'automate) et se compte.
- **m3, des notions sans décision dans `COMMANDES_ACTE2`** (tools/verifier-ecran.mjs, l. 35 et 36).
  - `passer: 'troc'` range [Passer] de la pioche (§ 3.1, « Pioche, passer ») sous la notion du Troc.
  - `troc`, `tribut`, `pacte` et `fusionner` sont posés comme des noms de notions. Or le § 5.3 ne donne que
    `accepter: 'troc'`, et le § 3.1 range Tribut, Pacte et Fusionner sous Traiter.
  
  Effet : `commandesAbsentes` jugera Passer présent ou absent selon que le Troc est ouvert. Attendu : les notions des
  § 3.1 et § 5.3, ou la question au directeur.
- **m4, trame.md ne dit pas le même libellé que le code.** docs/v2/trame.md, l. 221 : « · Autodigestion n S ». Le code
  (textes/acte2.js, l. 63) et l'essai écrivent « · autodigestion du sel n S ».
- **m5, deux comparaisons de J3-89 sont plus faibles qu'elles n'en ont l'air.**
  - Pour l'objectif, `acte2()` de tools/grandeurs.mjs calcule les colonnes par `colonnesObjectifActe`, la fonction même
    que trame.js appelle pour écrire le champ 44. La comparaison vérifie le transport par la trame, pas la grandeur.
  - `comparerActe2` ne relève rien quand observer() rend `traces: null`, ou quand la feuille du bilan n'est pas ouverte, et
    que le monde a des valeurs. Je l'ai vérifié : `comparerActe2({ …, traces: null }, { …, traces: { sel: [1], hab: [0,5] } })`
    rend `[]`, et une autodigestion du monde à 3 sans feuille rend `[]`.
  
  L'essai 2 d'observer-acte2 prend l'absence de traces sur une trame fabriquée, ce qui limite l'effet. Attendu : un écart
  quand un côté est null et l'autre non.
- **m6, un outil qui dépend des aides des essais.** tools/verifier-ecran.mjs importe tests/aides/couloir-sortie.mjs et
  tests/aides/politique-couloir.mjs. L'outil de J3-100 dépend ainsi des aides des essais.
- **m7, l'automate n'appelle pas observer() avec tout l'écran.** Dans src/interface/automates/ecran.js (trame), observer()
  ne reçoit ni `fantome`, ni `notions`, ni `nutriment`. Sous l'automate, `acte2.fantome` vaut toujours null, la feuille du
  cœur s'y lit sans ses boutons, et le bandeau reste sur S. Une politique de lieu (lots L, tâche 4) qui déciderait sur le
  fantôme ou sur le nutriment choisi ne les verrait pas, alors que le § 5.1 les met dans observer().

## 4. Au directeur

Les points du § 4 de lot-i2b.md se confirment à la lecture et à la mesure ; je n'en tranche aucun. Deux précisions :
- sens du champ 46 : la décision 89 (g) parle du « cumul autodigestion[k] compté dans les pertes ». L'auteur montre la
  perte du dernier pouls (M2 montre que l'essai distingue les deux). Le choix reste au directeur ;
- E3 (corridor d'une case) : sans bruit, les 10 déplacements passent tous (mesure ci-dessus) ; c'est bien le bruit de
  ± 12 px qui les fait manquer. L'aimant de 14 px ou la loupe restent à trancher avant L2.

## 5. Mesures

| Quoi | Valeur | Commande |
|---|---|---|
| npm test | 1 914 essais, 1 908 passent, 6 échouent (la dette) ; 13 min 28 s réel, 39 min 33 s utilisateur, sous charge | `time nice -n 19 npm test` |
| CI de 2a31c3c | jobs 150926850900 et 150926858010 : 1 914 / 1 908 / 6, mêmes numéros | `gh api repos/drake-calahan/plasmode/actions/jobs/<id>/logs` |
| verifier | code 0, 211 fichiers | `nice -n 19 npm run verifier` |
| verifier-ecran | code 0, couloir gagné au tic 890, 2 424 ms (sous charge) | `nice -n 19 node tools/verifier-ecran.mjs` |
| mutations de l'auteur | 13 prises sur 13, 18,8 s réel (sous charge) | `nice -n 19 node tools/sondes/mutations-i2b.mjs /tmp/contre-i2b-h` |
| mes mutations | M1 à M7, N2, N4 et N6 prises ; N1, N3 et N5 survivent | `nice -n 19 node ci2b/mutations.mjs /tmp/contre-i2b-h` |

Heures-cœur : 0 au plafond (aucun run lancé) ; environ 0,8 heure-cœur de travail local, estimé (une suite complète, les
essais de l'ordre essai/code, deux passes de mutations, verifier-ecran).
