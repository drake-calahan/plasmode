# Lot C1 du J3, premier passage : harnais R2, J3-01, J3-02 et la Divergence D-1

Premier passage du lot C1 (cahier du J3, partie 1 ; § 0.9, décision 60 pour C1-0). Une tâche, sur `j3`, partie de
81755d5. Toutes les durées de ce rapport sont prises **sous charge** (machine de 4 cœurs partagés, calculs sous
`nice -n 19`) ; aucune n'est un verdict. Aucun run de CI n'a été lancé : tout le travail est local.

## 1. Commits

| Commit | Genre | Contenu |
|---|---|---|
| 3b74829 | essais seuls | C1-0 : tests/structures-moteur.test.mjs, harnais R2 (chauffe jusqu'à l'état établi, exigerR2), deux essais neufs du harnais |
| f8b322b | code (harnais) | C1-0 : PARTIE chauffe jusqu'à 100 passes de suite sans allocation (2 000 au plus), puis mesure ; tools/repro-r2.mjs suit |
| 43ad8b4 | essais seuls | C1-1 : tests/perissable-p.test.mjs (J3-01, 6 essais) |
| 67f6812 | code | C1-1 : J3-01, perir.js, tauxPerte, PERTE_PAR_K, PERISSABLE ; refontes par CORPS_J2 (tests/aides.mjs) |
| ef50dfc | essais seuls | C1-2 : tests/tissu-types.test.mjs (J3-02, 6 points) |
| 39336d8 | code | C1-2 : J3-02, typeTissu, mtEcart, COMPOSITIONS, ENTRETIEN_TYPE ; D-1 ; correction de l'essai du point 3 (§ 5, écart 5) |
| 9d1b50d | essais seuls (refontes) | C1-3 : frontiere (tauxPerte), etat (champs de l'acte II), jumelle et sauvegarde-j2 (état creux de version 4) |
| c01c3ae | code | C1-3 : empreinte des champs j2 par nutriment, champs `j3`, état creux de version 4, perirHorsTissu sans saut tardif |
| (ce commit) | rapport | lot-c1.md, taches.md, budget.md |

### Essais vus en échec avant leur code

- 3b74829 sur le code d'avant : `etabli` absent de la sortie du harnais (les essais R2 échouent sur exigerR2) ;
  `node tools/repro-r2.mjs . aucun 100 1` (depuis la racine du dépôt) : 264 passes non nulles sur 264, 80 octets par passe
  (commande corrigée par T3, décision 70 e ; avant : `tools/repro-r2.mjs aucun 100 1`, sans la racine).
- 43ad8b4 sur 3b74829…f8b322b : `node --test tests/perissable-p.test.mjs` → 5 échecs sur 6 (seul le cas 4, K = 1 sans
  périssable, passait).
- ef50dfc sur 67f6812 : `node --test tests/tissu-types.test.mjs` → `# pass 0`, `# fail 6` (composition [1,5 ; 0,5],
  poserTypeTissu absent, entretienType absent).
- 9d1b50d sur 39336d8 : « restaurerPartie : un état de versionEtat 1 » et « J2-46 : l'état creux est de version 4 »
  échouent (2 sur 6 des essais filtrés) ; les deux autres refontes (frontiere, etat) passent déjà sur 39336d8 : elles
  réparent des essais que 67f6812 et 39336d8 avaient cassés sans que je les aie lancés avant de commettre (§ 5, écart 4).

## 2. C1-0 : le harnais des essais R2 (décision 60)

- **Chauffe jusqu'à l'état établi.** Le script PARTIE (tests/structures-moteur.test.mjs) chauffe la passe jusqu'à
  100 passes sans événement de suite sans allocation après la 300e (`FENETRE = 100`, au plus `CHAUFFE_MAX = 2000`
  passes), puis mesure 700 passes au moins et 500 passes sans événement au moins (`MESURE`, `APRES_MIN`, mesure prolongée
  jusqu'à 3 × MESURE). Sortie neuve : `debut`, `etabli`, `passes`. `exigerR2(r, min, { mediane })` exige l'état établi,
  `apres ≥ min`, aucune passe non nulle après lui (et la médiane nulle pour le premier essai). La forme d'avant est citée
  dans l'essai.
- **Une passe qui alloue fait toujours échouer chaque essai R2 (montré).** Copie jetable de f8b322b, une ligne dans
  `passeDuTic` (src/logique/structures/installation.js), l'étape du tic : `X.__mutation = new Float64Array(4);`.
  `nice -n 19 node --test --test-concurrency=1 --test-name-pattern='^R2|une partie neuve' tests/structures-moteur.test.mjs`
  → `# pass 1`, `# fail 23` (351 s sous charge). Échouent : « une partie neuve » (8 767 octets par passe sans événement)
  et les 21 essais « R2 : … », tous sur « aucun état établi en 2000 passes » (232 octets par passe), ainsi que l'essai du
  compilateur retardé (repro-r2 : `etabli: false`). Le seul qui passe est l'essai du harnais qui pose sa propre mutation
  (il attend l'échec). Une première tentative dans `passeStructures` (la variante des outils, pas l'étape du tic) ne
  montrait rien : elle a été refaite dans `passeDuTic`.
- **tools/repro-r2.mjs ne fait plus échouer les essais.** Sous le compilateur retardé de 100 ms : reprise 1 établie à la
  passe 992, reprise 2 à la passe 748, `nonNuls` 0 après l'état établi (52 s pour les deux, sous charge). L'essai neuf
  « sous le compilateur retardé de 100 ms … les quatre cas (aucun, distancesSites, empreinte, reconnaitre) atteignent
  l'état établi » passe. `nice node --test --test-concurrency=1 tests/structures-moteur.test.mjs
  tests/outils-diagnostic.test.mjs` : 30 sur 30 (4 min 45 s sous charge).

## 3. C1-1 : J3-01, le périssable de P hors tissu

- `PERTE_PAR_K = [0 ; 0,0174 ; 0 ; 0]` (la perte par défaut de chaque nutriment), `PERISSABLE = { perteCiterne : 0,0085,
  perteAntibiotique : 0,052 }` (parametres.js) ; point d'appel neutre `tauxPerte(monde, k, i, taux)` (appels.js) ;
  `perteCellule(monde, k, i)` (tissu.js).
- Le transport fait périr le stock mobile et la réserve après sa correction, à `perteCellule × dt` ; `perirHorsTissu`
  (perir.js, neuf), appelée à la fin de `transporter`, fait périr le chantier de chaque cellule et le trésor de chaque
  cœur ; le tissu ne périt jamais. Ce qui périt va au brûlé de l'organisme, à `cumul.perissable` (L5) et, pour un corps
  délié, à `pertesDelie`.
- Essais (tests/perissable-p.test.mjs, 6 sur 6) : les quatre cas du critère (10 × (1 − 0,0174 × 0,1)^60 sur réserve,
  chantier et stock ; trésor 60 × (1 − 0,00174)^600 ; Citerne et antibiotique par tauxPerte ; rien à K = 1), et la scène
  à deux nutriments (graine 1, 600 tics : matière exacte par k, rien du sucre ne périt).
- **Mutations nommées (copie jetable de 67f6812, une à la fois, `node --test tests/perissable-p.test.mjs`)** :
  (a) chantier oublié → 2 échecs (cas 1 et 3) ; (b) trésor oublié → 1 (cas 2) ; (c) le tissu périt aussi → 4 (cas 1, 2,
  3 et la scène à deux nutriments) ; (d) le stock périt avant la correction → 1 (cas 2). Chacune prise.

## 4. C1-2 : J3-02, mt[k] par cellule et types de tissu ; Divergence D-1

### 4.1 Fait

- `typeTissu` (Uint8 ; 0 ordinaire, 1 organe, 2 cuirasse, 3 blindé, 4 kyste, 5 grenier, 6 gaine : `TYPES_TISSU`) et
  `mtEcart` (Float64, par nutriment), déclarés dans `installerCorps` ; `COMPOSITIONS` et `ENTRETIEN_TYPE` (table du
  § 2.2), `entretienType(type, k)` (parametres.js) ; `compType`, `matiereTissu`, `poserTypeTissu` (tissu.js).
- mt[k][i] = composition[k]·m[i] + mtEcart[k][i] (§ 5, écart 1). Toute perte de biomasse rend composition·Δm plus la
  part Δm/m de l'écart (résorption et autodigestion, tissu.js ; fonte de Rendre, rendre.js ; morsure, contact.js) ;
  l'épaississement prend comp(type)·Δm au chantier, par la loi du minimum, et verse le surcoût à l'écart ; la matière de
  l'organisme (bilan.js et le compte `tissus` de corps.js), la mort (leguer, mourirAuSol), la sortie (sortirCellule), le
  prélèvement de l'observateur et la merci comptent mt. Un organe entretient P à 0,010 par seconde et par unité de
  biomasse, et sa satisfaction est le minimum sur S et P (transport.js, étape 4 ; autodigestion de tissu.js).
- **D-1** : la composition ordinaire passe de [1,5 ; 0,5] à [1,5 ; 0] (PAR_NUTRIMENT.composition ; notice de
  `sceneDeuxNutriments` refondue ; modele.md régénéré par `node tools/modele.mjs --ecrire` et complété).
- Une cellule ordinaire calcule bit pour bit ce qu'elle calculait au J2 : à 600 tics d'Éveil, graine 1, les tableaux m et
  φ et le brûlé sont identiques à ceux de 67f6812 (hachage des Float64 : m 1848172041, φ 342375221, brûlé
  29,052689462709104 aux deux commits).
- Essais (tests/tissu-types.test.mjs) : 6 sur 6.

### 4.2 Mutations nommées

Copie jetable de 39336d8, une à la fois, `node --test tests/tissu-types.test.mjs` :

| Mutation | Échoue |
|---|---|
| (a) la résorption et l'autodigestion oublient l'écart | point 2 |
| (b) matiereOrganisme compte composition × biomasse | point 3 |
| (c) l'organe n'entretient pas P | point 4 |
| (d) la satisfaction ignore le type | point 5 |
| (e) la sortie rend composition × m (écart effacé) | point 6 |
| (f) D-1 défait (composition [1,5 ; 0,5]) | points 1, 2 et 6 |

### 4.3 La liste de D-1 et ses refontes

`grep -l "sceneDeuxNutriments\|composition" tests/*.test.mjs` (23 fichiers, tissu-types compris) : bilan, branchements,
contact, coupe-etrangere, croissance-seule, emergence, expert, grandeurs, joueur-intentions, lignes, matiere-acte1,
minimum, modele, observateur, ordre, peau-tons, perissable-p, regles, rendre, sorties, tissu-types, traiter, tresor.
Tous lancés sous D-1 (deux groupes, `--test-concurrency=1`, 122 s et 166 s sous charge) : 239 passent, 4 échouent, les 4
de la dette nommée (trésor « base de non-régression prise à 05807ab », exploration clairsemée, les deux famines du tiers
lointain).

Les essais qui reposent sur l'ancienne valeur avaient déjà été refondus à 67f6812 (le périssable les cassait aussi) :
ils posent `CORPS_J2 = { composition : [1,5 ; 0,5], perte : [0 ; 0] }` (tests/aides.mjs) et citent leur forme d'avant :
emergence « avec deux nutriments, le corps relie… », joueur-intentions (3 appels), minimum (sansSecond et la scène de la
ligne 134), tresor (l'essai de la base de 05807ab, de la dette). lignes.test.mjs : le recalcul fait périr le chantier et
le trésor (forme d'avant citée).

**Preuves par mutation des refontes** (copie jetable de 39336d8) :

- `CORPS_J2` vidé (`{}`, les essais reviennent à leur forme d'avant sous D-1) : 6 échecs sur 11 essais filtrés, dont 4
  hors de la dette : joueur-intentions « à sa première décision… » ; minimum « sans second nutriment nulle part… »,
  « sans gisement du second nutriment… », « trésor plafonné : un nutriment absent… ». L'essai d'émergence « le corps
  relie » passe sans CORPS_J2 sous D-1 : sa refonte garde la propriété du J2, elle n'est pas nécessaire à D-1.
- La loi du minimum qui ignore P (`if (c > 0 && k !== 1)`, transport.js, copie de 67f6812) : minimum 11, 12 et 13
  échouent (et les 3 de la dette d'émergence).

## 5. Écarts

1. **mt est stocké comme un écart.** Le cahier (partie 1 § 5.2) déclare `mt` (Float64, défaut 0) ; je stocke `mtEcart`,
   l'écart à un tissu ordinaire de même biomasse, et `matiereTissu` rend mt. Raison : un champ mt littéral, non neutre
   dès la première cellule, change l'empreinte de chaque tic de toute partie et oblige à refiger tous les journaux du J1
   et du J2 (ce qu'il a fallu une décision, la 58, pour faire une fois) ; et il dérive de composition·m à l'ULP près, ce
   qui change le brûlé et toute la suite. Avec l'écart, une cellule ordinaire calcule bit pour bit comme au J2 (§ 4.1).
   Au directeur (§ 7, point 1).
2. **comp(type) est un surcoût sur l'ordinaire de l'organisme.** comp_k(t) = composition[k] + COMPOSITIONS[t][k] −
   COMPOSITIONS[0][k] : la table du cahier quand composition vaut [1,5 ; 0 ; 0], et un allèle de composition (Chitineuse)
   déplace tous les types. Le cahier ne dit pas comment un allèle se combine avec un type. Au directeur (§ 7, point 2).
3. **État creux de version 4.** typeTissu et mtEcart sont déclarés `j3` : comptés comme les champs du J2 dans
   l'empreinte (lus seulement s'ils ne sont pas neutres), absents des états du J1 et du J2 (instantanés et états creux
   de version 1 à 3), qui les mettent à 0 en se relisant. L'état creux écrit passe à la version 4. Deux essais refondus
   (jumelle, sauvegarde-j2), formes d'avant citées.
4. **Deux refontes après leur code.** frontiere (liste des points d'appel, tauxPerte) et etat (scène de tous les champs)
   ont été cassés par 67f6812 et 39336d8 et refondus à 9d1b50d : je n'avais lancé avant ces commits que les fichiers à
   K ≥ 2, pas toute la suite. De même, l'empreinte (un champ j2 par nutriment toujours lu, journaux du J1 et du J2
   cassés) et l'allocation de perirHorsTissu (32 Kio dans l'exploration graine 8, tests/tic.test.mjs) ont été vues au
   premier `npm test` complet (24 échecs, 1 536 réussis sur 1 560, 856 s sous charge) et corrigées à c01c3ae.
5. **Essai du point 3 corrigé dans le commit du code.** Il lisait la matière hors tissu après la pose du type (fonction
   paresseuse) ; corrigé à 39336d8 sans changer d'assertion (lecture avant la pose).
6. **poserTypeTissu** (pose d'un type sans paiement, pour les essais et les scènes) n'est pas au cahier ; le changement
   payé au chantier reste J3-03.
7. **Couplage retardé de l'entretien.** L'entretien propre du type (P d'un organe) n'entre pas dans le couplage
   `sigma` de l'organisme (transport.js, plusieurs nutriments qui entretiennent tout le tissu) : il est servi à la
   satisfaction de P de la cellule, et la satisfaction de la cellule est le minimum (point 5). Choix de lecture.
8. **`npm test` lance ses fichiers à 3 processus** (concurrence par défaut de `node --test`), au-delà de la règle de deux
   processus lourds ; rien d'autre ne tournait pendant.

## 6. Pas fait

- **J3-19, champs 36 (`cellulesP`) et 37 (`tissus`)** : arrêté avant les essais. Ils changent la taille de la trame
  (63·N + 13 812 → 76·N + 13 812), assertée par six essais (trame-format, trame-j2, trame, lecteur-trame, partie,
  perf-j2) ; le champ 38 du lot C2 la changera encore (76·N + 14 580). Proposition au § 7, point 4.
- **J3-03** (changement de type payé au chantier, `typeCible`) et **J3-04** (tissus passifs) : pas commencés.
  `poserTypeTissu` et le surcoût versé à l'écart à l'épaississement sont la base sur laquelle J3-03 s'écrit.

## 7. Au directeur

1. **Représentation de mt (écart 1).** Proposition : garder `mtEcart` (stocké) et `matiereTissu` (lu) ; le champ 36 de
   la trame écrira mt[1] = composition[1]·m + mtEcart[1]. Mesure : sans lui, toute partie du J1 et du J2 change
   d'empreinte (24 échecs au premier `npm test`, dont les 8 journaux et sauvegardes rejoués, avant la correction de
   l'empreinte) ; avec lui, m, φ et brûlé égaux bit pour bit à 600 tics d'Éveil. L'autre voie : un champ `mt` littéral et
   tous les journaux refigés, comme à la décision 58.
2. **comp(type) d'un organisme dont l'ordinaire n'est pas [1,5 ; 0 ; 0] (écart 2).** Proposition : le surcoût du type
   s'ajoute à l'ordinaire de l'organisme (Chitineuse : organe [1,8 ; 0,5 ; 0]). Quand l'ordinaire change (allèle
   exprimé), mtEcart devra absorber −Δcomposition·m pour que mt reste inchangé (J3-03, point 3) : à faire avec J3-03.
3. **verif-j3 --taches.** À 81755d5, il était déjà rouge (violation « essais avant le code » du commit 09a7fe2 du lot
   P0, et T2 en attente d'une contre-épreuve tenue : la sienne est « non tenu »). Avec la ligne de C1, la contre-épreuve
   non tenue de T2 devient une violation (« tâche suivante » commencée). Je n'y peux rien depuis C1 : la seconde
   contre-épreuve de T2 reste à faire.
4. **Champs 36 à 38 de la trame.** Proposition : les écrire en une fois, au lot C2 avec le champ 38, pour ne refondre
   qu'une fois les six essais de taille ; à défaut, C1 les écrit au prochain passage et C2 refond la taille de nouveau.
5. **O-5 (Q ≥ 0,5)** est adopté (décision 11) ; sans objet pour ce passage (tissus passifs non faits).

## 8. Mesures

| Quoi | Valeur | Commande |
|---|---|---|
| repro-r2, avant le harnais | 264 passes non nulles sur 264, 80 octets par passe (18,7 s sous charge) | `node tools/repro-r2.mjs . aucun 100 1`, depuis la racine (à 81755d5 ; corrigée par T3, décision 70 e : avant, `node --allow-natives-syntax tools/repro-r2.mjs aucun 100 1`, qui prend « aucun » pour la racine) |
| repro-r2, après | reprise 1 établie à 992, reprise 2 à 748, nonNuls 0 (52 s sous charge) | `node tools/repro-r2.mjs . aucun 100 2`, depuis la racine (corrigée par T3, décision 70 e ; avant, `node --allow-natives-syntax tools/repro-r2.mjs aucun 100 2`) |
| R2 sous mutation de passeDuTic | 23 échecs sur 24 (« une partie neuve », les 21 « R2 : … » et l'essai de repro-r2 ; seul l'essai qui pose sa propre mutation passe), 351 s sous charge | `nice -n 19 node --test --test-concurrency=1 --test-name-pattern='^R2\|une partie neuve' tests/structures-moteur.test.mjs` |
| Allocation du tic, exploration graine 8 | 408 octets (avant C1, 43ad8b4) ; 32 416 (67f6812) ; 408 (perir.js corrigé) | `node --expose-gc tools/alloc.mjs --scene explo --graine 8 --chauffe 2000 --tics 5000 --profil 0` |
| Bit pour bit à K = 1 (Éveil, graine 1, 600 tics) | m 1848172041, φ 342375221, brûlé 29,052689462709104, aux deux commits 67f6812 et 39336d8 | script de hachage des tableaux (scratchpad) |
| Premier npm test complet | 1 560 essais, 1 536 réussis, 24 échecs (856 s sous charge) | `nice -n 19 npm test` (à 39336d8) |

Le résultat du dernier `npm test`, de `npm run verifier` et de `verif-j3 --taches` est au § 9.

## 9. Vérifications finales (à c01c3ae)

- `nice -n 19 npm test` : `# tests 1560`, `# pass 1554`, `# fail 6` (820 s sous charge). Les six sont la dette nommée :
  coupe de tronc contournée et vraie boucle (tests/coupe.test.mjs), exploration clairsemée et les deux famines du tiers
  lointain (tests/emergence.test.mjs), « trésor : à deux nutriments … base de non-régression prise à 05807ab »
  (tests/tresor.test.mjs). Rejoués seuls (`--test-name-pattern`, fichier par fichier) : 2, 3 et 1 échecs, les mêmes.
  Aucun essai d'allocation R2 n'a échoué.
- `nice -n 19 npm run verifier` : « vérification : 189 fichiers, syntaxe correcte », code 0.
- `node tools/verif-j3.mjs --taches` : rouge, code 1, comme à 81755d5. Violations : « essais avant le code » du lot P0
  (09a7fe2, déjà là à 81755d5) et « contre-épreuve » de T2 (la sienne est « non tenu », et C1 la suit : § 7, point 3).
  En attente : P0-2, et C1 (sa contre-épreuve).
