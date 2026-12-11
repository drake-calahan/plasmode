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

## 10. Seconde partie (C1b) : J3-03 et J3-04

Dans l'ordre du cahier, l'essai d'abord pour chaque règle. J3-19 (champs 36 à 38) reste au lot C2 (décision 70 c). Avec
J3-03 et J3-04 tenus par leurs essais, **le lot C1 est fini** (J3-01 à J3-04), sous les deux réserves du § 10.6 : la
lecture du point 1 de J3-04 (la demande au tic près, le type après le paiement) et les mesures de la décision 11.
*Corrigé après la contre-épreuve (§ 11.4) : J3-04 n'est pas atteint ; son point 1 va au directeur, et le lot C1 n'est
pas fini avant la décision.*

### 10.1 Commits

| Commit | Contenu |
|---|---|
| e4ee510 | J3-03, essais seuls (tests/changement-type.test.mjs, 10 essais) : vus en échec, 0 sur 10 |
| c183b64 | J3-03, essai du point 6 corrigé avant son code (forme d'avant citée : la bande sans cœur et sous périssable) : vu en échec, 0 sur 11 |
| 9d96262 | J3-03, refonte de tests/etat.test.mjs (typeCible parmi les notions d'après ; forme d'avant citée) : vue en échec (« des exclus ne sont pas dans l'instantané : champs.typeCible ») |
| 91a7153 | J3-03, le code : `typeCible` (corps.js), `changerTypes`, `typeEnAttente`, `changerComposition`, `SANS_DEMANDE` (tissu.js), appétit de type au chantier (transport.js), modele.md |
| 6947dd6 | J3-04, essais seuls (tests/tissus-passifs.test.mjs, 7 essais) et refontes de tests/ordre.test.mjs et tests/etat.test.mjs (formes d'avant citées) : vus en échec sur 91a7153, 0 sur 7, 0 sur 1 et 1 sur 2 |
| d72a641 | J3-04, le code : `tissusPassifs` et `installerTissusPassifs` (tissu.js), `compterContacts` (contact.js), champs `stress`, `sansContact`, `grenierT` (corps.js), `capaciteReserve` et le grenier dans le transport (transport.js), `TISSUS_PASSIFS` (parametres.js), étape `tissusPassifs` (regles.js), modele.md |
| 6504be4 | J3-04, un essai ajouté **après** le code : le transport lit la capacité doublée du grenier. Écart de méthode : la mutation qui retire le facteur de la ligne du transport n'était prise par aucun essai ; vu échouer sur elle, dans la copie jetable |

### 10.2 J3-03 : le changement de type payé au chantier

Fait. Une demande pose `typeCible`[i] (Uint8, 255 : aucune). Le manque max(0 ; SC[c][k]·m − mtEcart[k]) entre dans le
besoin du chantier (appétit dk/τM dans le transport) ; `changerTypes`, à l'étape du tissu après `ajusterTissu`, paie d'un
bloc (loi du minimum) ou ne prend rien ; l'excédent va à la réserve (compte `recycle`) ; un kyste ne paie ni ne rend.
Décision 70 (b) : sous un allèle, le surcoût s'ajoute à l'ordinaire de l'organisme, et `changerComposition` retire
Δcomposition·m de chaque écart (mt inchangé).

- Essais : `nice -n 19 node --test tests/changement-type.test.mjs` : 11 sur 11. Les six points du cahier, égalités à
  1e-12, aux K = 2 et K = 3 ; le point 6 (matière exacte par k à chaque tic) sur une bande nourrie avec un cœur, sans
  périssable (les organes viennent, mt = comp(type)·m), puis sous périssable (matière et mt seulement, § 10.6, point 1).
- Le point 4 dit « l'attente est visible (champ 37, bit 7) » : `typeEnAttente(monde, i)` la donne ; le bit 7 du champ
  37 est écrit par J3-19, au lot C2 (décision 70 c).
- Mutations, une à la fois dans une copie jetable de 91a7153, toutes prises : paiement partiel (6 échecs : points 4,
  4 à K = 3, 5, 5 à deux nutriments, 6, 6 sous périssable) ; excédent perdu au lieu d'aller à la réserve (1 : point 2) ;
  `changerComposition` sans l'écart (2 : points 3 et 5) ; le kyste paie (1) ; pas d'appétit de type dans le transport
  (1 : point 6) ; `changerTypes` non appelé (1 : point 6) ; la demande servie n'est pas effacée (2 : points 1 et 2).

### 10.3 J3-04 : les tissus passifs

Fait. Rien avant l'acte II ni à K = 1 (les parties du J1 et du J2 ne changent pas : la suite complète le dit, § 10.7).

- Contact (contact.js, `compterContacts`, aux tics ≡ 1) : une cellule au contact d'une souche étrangère avance `stress`
  de 10 et remet `sansContact` à 0 ; une autre fait l'inverse ; Uint16 saturés.
- Bloc 1/s (tissu.js, `tissusPassifs`, étape après les intentions, tics ≡ 9) : `grenierT` avance de 10 si l'usage est
  sous use0, sinon revient à 0 ; indicateurs q (stress/180, grenierT/600, max(|Qm[S]|/0,1 ; D/25) sur les arêtes vers
  les voisines de l'organisme) ; entrée si q ≥ 1 (q > 1 pour la gaine : une arête passe le seuil) et
  Q = 0,65·moyenne + 0,35·min ≥ 0,5 (décision 11) ; retour par la condition propre ; les demandes sont servies au
  passage par `changerTypes` quand elles peuvent l'être.
- Le grenier double Rc (`capaciteReserve` ; dans le transport, le facteur du Lobe gras s'y multiplie).
- Essais : `nice -n 19 node --test tests/tissus-passifs.test.mjs` : 8 sur 8.
  - Point 1 : stress = 170 au contact du tic 161, 180 à celui du tic 171 ; la demande de cuirasse est posée au passage du
    tic 179, aucune avant ; le front devient cuirasse une fois le P payé (mt[P] = m).
  - Point 2 : la rivale morte, le retour vient au premier passage qui suit 300 tics sans contact (calculé dans l'essai
    depuis le tic de séparation), et chaque cellule rend m P à la réserve au passage même (1e-12).
  - Point 3 : grenier au passage du tic 599, les 8 cellules au passage même ; capacité de réserve × 2 ; retour au
    passage du tic 609 quand l'usage passe 0,1 ; la distance lue au passage (seule la cellule à 6 cases du gisement
    bascule) ; le transport lit la capacité doublée.
  - Point 4 : une plaque 3 × 3 dont les arêtes sont tenues à D = 30 devient gaine au passage du tic 9.
  - Point 5 : une avancée seule au contact (stress ≥ 180), entre trois voisines sans contact, ne devient jamais cuirasse
    en 400 tics.
  - Point 6 : une cellule organe au front reste organe, sans demande, 600 tics ; ses voisines du front deviennent
    cuirasse.
  - Matière exacte par k à chaque tic de chaque scène (1e-12).
- Mutations, une à la fois dans une copie jetable de d72a641 (script muts-j304.sh, 6 s sous charge), toutes prises
  sauf une : sans inhibition (1 : point 5) ; stress compté sans contact (3) ; capacité non doublée (1) ; transport sans
  le grenier (1, l'essai de 6504be4) ; distance ignorée (1) ; cuirasse sans priorité sur la gaine (2 : points 1 et 6) ;
  organe éligible (1 : point 6) ; retour à 290 tics (1 : point 2) ; grenier à grenierT > 600 (1 : point 3) ;
  `changerTypes` non appelé au passage (4). Survit : le seuil de Q abaissé à 0,2 (les scènes donnent Q = 0 ou 1 ; le
  seuil se règle par décision sur les mesures du § 10.5).

### 10.4 Divergences de la partie 1 touchées, et leurs essais

Relevées par `grep -n "Divergence\|D-[0-9]" SPEC.md` (§ [P1 § 7]) et les commandes ci-dessous :

- **D-1** (ordinaire [1,5 ; 0]) : le surcoût de l'organe (0,5 P) et de la cuirasse (1 P) est tout le P du tissu ; le
  rendu de 1 P par unité au retour en dépend. `grep -l "composition" tests/changement-type.test.mjs
  tests/tissus-passifs.test.mjs tests/tissu-types.test.mjs` : les trois.
- **D-2** (`typeTissu` à côté de `tissu`) : `grep -l "typeTissu\|typeCible" tests/*.mjs` : changement-type, etat,
  jumelle, tissu-types, tissus-passifs.
- **D-3** (périssable par cellule, `perteCellule`) : le blocage du § 10.6, point 1, en vient ; essayé par
  tests/changement-type.test.mjs (point 6 sous périssable) et tests/perissable-p.test.mjs (`grep -l "perteCellule\|perissable" tests/*.mjs`).

### 10.5 Mesures (sous charge)

| Quoi | Valeur | Commande |
|---|---|---|
| J3-03, essais | 11 sur 11 | `nice -n 19 node --test tests/changement-type.test.mjs` |
| J3-04, essais | 8 sur 8 | `nice -n 19 node --test tests/tissus-passifs.test.mjs` |
| Blocage du périssable (bande de 8 cellules avec cœur, demande d'organe au tic 10) | sans périssable : premier organe au tic 134, tous au tic 142 ; avec perte[P] = 0,0174 : aucun en 3 000 tics, chantier / manque de la cellule 3 au tic 1 000 = 0,998267 (près de 1 − 0,0174 × 0,1 = 0,99826) ; rejoué à 6504be4, mêmes valeurs | `nice -n 19 node blocage.mjs /home/user/plasmode-j3` (scratchpad) |
| Variante B (besoin de type divisé par 1 − perte·dt), dans une copie jetable | organes aux tics 150 à 161 (marge 1e-9), 150 à 162 (sans marge) | blocage2.mjs sur la copie jetable |
| Front mince du point 1 | demande au tic 179, les 6 cuirasses au tic 310 (131 tics pour payer 1 P par unité) | mesures-j304.mjs (scratchpad), partie (a) |
| Front épais (6 cellules au contact, corps de 1, 2, 3, 5 colonnes) | Q = 1 pour 1 colonne (6 cuirasses) ; Q de 0,217 (coins) à 0,260 pour 2, 3 et 5 colonnes : aucune cuirasse | mesures-j304.mjs, partie (b) |
| Bande nourrie sans montage (8 cellules sur gisements, un cœur) | première gaine au tic 39, 8 gaines sur 8 au tic 300, D max 424,5, usage min 0,349 | mesures-j304.mjs, partie (c) |
| Bande nourrie sur gisement, usage | de 0,003 à 0,45 selon le pouls ; jamais 600 tics sous 0,05 | grenier.mjs (scratchpad) |
| Bande hors gisement, à côté d'un gisement, usage | 0,004 à 0,18 ; les cellules maigrissent (8 → 5 vivantes au tic 809) | grenier2.mjs (scratchpad) |
| Suite complète | 1 596 essais, 1 590 réussis, 6 échecs (la dette nommée), 760 s, 36 min de temps processeur | `nice -n 19 npm test` |

### 10.6 Écarts, et ce qui va au directeur

1. **Le périssable bloque tout paiement de P (J3-03, et la cuirasse de J3-04).** Le transport plafonne le chantier au
   besoin, puis `perirHorsTissu` l'entame avant `changerTypes` : chantier / manque = 0,998267, aucun organe
   en 3 000 tics sous perte[P] = 0,0174 (§ 10.5). Les essais de J3-03 (point 6) et de J3-04 jouent sans périssable ;
   sous lui, seule la matière est jugée. **Proposition B** : la part de type du besoin divisée par (1 − perte·dt) de la
   cellule (`perteCellule`) ; mesurée dans une copie jetable avec la perte de l'organisme : organes aux tics 150 à 162.
   Non commise : règle neuve, au directeur.
2. **Point 1 de J3-04 lu sur la demande.** « Devient cuirasse au premier passage 1/s qui suit 180 tics de contact » :
   la demande est posée au tic 179, au tic près ; le type vient quand le chantier a 1 P par unité (tic 310 dans la
   scène). Proposition : garder la règle de J3-03 (tout type payé au chantier) et lire le seuil « au tic près » sur la
   demande. L'autre voie (la cuirasse payée sur la réserve au passage) est une règle neuve.
3. **`sceneContact` n'est pas à K = 2.** Elle est à K = 1, acte I, avec un front de 5 cellules (y de 8 à 12) et des
   Appels. Les essais jouent sur des scènes dessinées closes de murs (front de 6 cellules, rivale de souche 3 sans
   décision, morsure coupée pendant l'essai). Proposition : garder ces scènes ; une option K de `sceneContact` changerait
   une scène du J2 (décision).
4. **Décision 11 (Q ≥ 0,5), mesurée.** Un front droit d'un corps épais a Q = 0,65·0,4 + 0,35·0 = 0,26 (0,217 aux coins) :
   il ne devient jamais cuirasse ; seul un front d'une cellule d'épaisseur (Q = 1) bascule. Une cellule seule a Q = 0
   à tout seuil. Proposition : seuil 0,2 (tout front droit ou en coin bascule, la cellule seule non) ; ou garder 0,5 si
   la cuirasse doit rester aux corps minces. La mutation « seuil 0,2 » survit aux essais : le choix est libre entre 0
   et 1 pour eux.
5. **La gaine vient partout.** D > 25 est passé par toute veine d'un petit corps nourri (D max 424,5 ; 8 gaines sur 8 au
   tic 300). Proposition : un seuil relatif au calibre (par exemple D > Dmax/4) ou |Qm| seul ; mesure à refaire sur les
   lieux de l'acte II.
6. **Le grenier ne vient pas sans montage.** Un tissu d'usage sous use0 a une biomasse visée nulle (tissu.js) : hors
   gisement, il maigrit et meurt ; sur gisement, l'absorption et le pouls portent l'usage au-dessus de 0,05. L'essai du
   point 3 tient l'usage à 0,02 et la bande sans veine (étapes d'essai, comme la veine tenue de `sceneContact`).
   Proposition : lire le grenier sur l'usage hors absorption, ou sur un usage plus haut (useH), à mesurer.
7. **Choix (au directeur)** : le stress compte un contact continu et revient à 0 au premier pas sans contact ;
   `grenierT` avance de 10 à chaque passage 1/s (l'usage lu une fois par seconde) ; « plus aucune arête au seuil pendant
   1 s » est lu à un passage ; |Qm| est celui du S ; priorité cuirasse, gaine, grenier, et une gaine ou un grenier peut
   passer à un tissu de rang plus haut ; une demande en cours n'est jamais remplacée (la vocation l'emporte, et une
   cellule organe, blindée ou kyste n'entre jamais) ; les demandes gratuites sont servies au passage même ; le facteur
   du grenier se multiplie à celui du Lobe gras ; la paroi 2 de la cuirasse est laissée à la partie 2.
8. **Pas fait** : l'événement d'attente de type (code 38 après plus de 20 pouls) demande un champ non déclaré au § 5.2 ;
   au directeur, avec J3-19 au lot C2.

### 10.7 Vérifications finales (à 6504be4, puis le commit de ce rapport)

- `nice -n 19 npm test` : `# tests 1596`, `# pass 1590`, `# fail 6` (760 s sous charge). Les six sont la dette nommée :
  coupe de tronc contournée et vraie boucle, exploration clairsemée, les deux famines du tiers lointain, « trésor : à
  deux nutriments … base de non-régression prise à 05807ab ». Aucun essai d'allocation R2 n'a échoué. Non rejoués seuls :
  ce sont les mêmes titres qu'au § 9.
- `nice -n 19 npm run verifier` : « vérification : 189 fichiers, syntaxe correcte », code 0.
- `node tools/verif-j3.mjs --taches` : rouge, code 1. Violation : « contre-épreuve tardive » de T2 (7ece9fa après
  3b74829), déjà là avant C1b. En attente : P0-2 et C1-4, C1-5 (la contre-épreuve de cette seconde partie). Le hash de la
  contre-épreuve de T4 (120f7ac) est reporté au registre.
- Copie jetable des mutations : /home/user/c1b-essai (worktree détaché), sans effet sur j3.

## 11. Corrections après contre-épreuve (contre-c1b.md)

La contre-épreuve de C1b (docs/v2/j3/contre-c1b.md, commit 4d63916) a renvoyé la tâche : deux majeurs (D1, D2) et sept
mineurs (m1 à m7). Chaque reproduction a été rejouée ici, sur 4d63916, avec les sondes de la contre-épreuve (dossier cc1b
du scratchpad : sondes.mjs, sonde-e.mjs, sonde-f.mjs) et ses mutations, reposées une à une dans une copie jetable
(`git worktree add --detach /home/user/c1b-corr-jet`, remise au propre après chacune). Toutes les durées sont prises
**sous charge** (4 cœurs partagés, `nice -n 19`). Aucun run de CI n'a été lancé.

**Aucun code n'a changé.** D2, m1, m2 et m3 sont des essais manquants : le code est juste, et chaque mutation que la
contre-épreuve a vue survivre est désormais prise par un essai neuf. D1 est une erreur du rapport : J3-04 n'est pas
atteint, il va au directeur. m4 à m6 attendent une décision. m7 est un écart de méthode, qui reste inscrit.

### 11.1 Commits

| Commit | Contenu |
|---|---|
| 2239e9d | essais seuls : l'essai des points 1 et 2 de J3-04 refondu (forme d'avant citée) et deux essais ajoutés (tests/tissus-passifs.test.mjs) ; deux essais ajoutés (tests/changement-type.test.mjs). Vus en échec sous les mutations qu'ils gardent (§ 11.3), verts sur le code |
| (ce commit) | ce rapport, § 10 (renvoi au § 11) et le registre des tâches (ligne de C1-4, C1-5, et hash de la contre-épreuve reporté) |

### 11.2 Reproductions rejouées, sur 4d63916

| Défaut | Commande | Résultat |
|---|---|---|
| D1 | `nice -n 19 node sondes.mjs /home/user/plasmode-j3 a` | e = 1 : Q = 1, demande au tic 179, type au tic 308, 6 cuirasses sur 6 ; e = 2, 3, 5 : Q = 0,2167 ; 0,26 ; 0,26 ; 0,26 ; 0,26 ; 0,2167, aucune demande, 0 sur 6. Reproduit |
| D2 | `node sonde-e.mjs <dépôt>`, propre puis sous `oubliStress` | propre : `69:6 310:2 699:0 709:6`, stress final 0 ; muté : `69:6 310:2 699:0 980:2 989:0 1115:2 1119:0 … 1761:2 1769:0`, stress final 400. Reproduit |
| D2, m1, m2, m3, m4 | les essais de 4d63916 (changement-type, tissus-passifs, tissu-types) sous chaque mutation | `signe`, `oubliStress`, `oubliSans`, `oubliGrenierT`, `seuilQ02` : 32 sur 32 chacune. Reproduit |
| m5 | `node sonde-f.mjs /home/user/plasmode-j3` | `69:6 311:2 499:0 509:6` : la rivale tuée au tic 200, la demande du tic 179 est payée au tic 311, sans contact. Reproduit |
| m6 | `grep -rn typeEnAttente src/logique` | la fonction seule (tissu.js l. 91) ; aucun événement de code 38. Reproduit |
| m7 | `git log --oneline 6947dd6..6504be4` | d72a641 (code) puis 6504be4 (essai). Reproduit |

### 11.3 D2, m1, m2, m3 : les essais neufs (2239e9d)

- **D2 (majeur).** L'essai « J3-04, points 1 et 2 » est **refondu** : sa forme d'avant (6947dd6) s'arrêtait au premier
  retour ; il joue désormais 400 tics de plus après le retour et vérifie, à chaque tic, que `stress` vaut 0, qu'aucune
  demande de cuirasse n'est posée et que le front ne redevient pas cuirasse. Il ne vérifie pas que le front « reste
  ordinaire » : dans ce petit corps nourri, les veines passent D = 25 et le front devient gaine au passage suivant
  (`699:0 709:6` sur le code propre), ce qui est la règle de la gaine (§ 10.6, point 5).
- **m1.** Essai ajouté, « J3-04, point 2 : un contact coupé puis repris avant 300 tics ne fait pas revenir la
  cuirasse » : le front devenu cuirasse, le contact est coupé 150 tics, repris 200 tics, coupé de nouveau 200 tics.
  sansContact vaut 150, puis 0 au contact repris (stress 200), puis 200 ; la cuirasse reste à chaque tic. Le contact est
  coupé en donnant à la rivale la souche du front (contact.js ne compte que les voisines d'une autre souche), puis rendu
  avec la sienne : la matière ne bouge pas.
- **m2.** Essai ajouté, « J3-04, point 3 : un usage sous use0 interrompu par un passage au-dessus repart de 0 » : usage
  tenu à 0,02 pendant 400 tics (grenierT = 400 au tic 400), puis à 0,07 pendant 10 tics (entre use0 et useH : ni grenier
  ni retour ; grenierT = 0 au tic 410), puis à 0,02 : le grenier vient au passage du tic 1009, non à celui du tic 609.
- **m3.** Deux essais ajoutés à tests/changement-type.test.mjs, un pour chaque signe de l'écart : sous l'allèle S 1,8
  (mtEcart[S] = −0,3·m), la bande nourrie qui demande l'organe tire le S manquant et le devient (mt = [1,8 ; 0,5]·m) ;
  une cuirasse (mtEcart[P] = m) qui demande l'organe n'a aucun manque, la demande est servie au tic même (mt[P] = 0,5·m)
  et le chantier de P est celui de la même bande sans demande. Sonde (scratchpad, c1b-corr/sonde-m3.mjs) : propre,
  organes aux tics 134 à 142 sous l'allèle et chantier[P] = 0 ; sous `signe`, aucun organe en 900 tics et chantier[P] ≈
  0,0101 par cellule.

Mutations (muts.sh du scratchpad, c1b-corr : les trois fichiers changement-type, tissus-passifs et tissu-types, 36 essais,
`--test-concurrency=2`), une à la fois sur la copie jetable, avec les essais de 2239e9d :

| Mutation | Avant (essais de 4d63916) | Après (essais de 2239e9d) |
|---|---|---|
| aucune | 32 sur 32 | 36 sur 36 |
| `signe` : `+ e` au lieu de `− e` dans `manqueType` | survit | **prise**, 2 échecs (les deux essais de m3 ; « le premier organe vient du chantier … (tic −1) ») |
| `oubliStress` : stress non remis à 0 sans contact | survit | **prise**, 2 échecs (points 1 et 2 : « tic 611 : stress revenu à 0 hors contact » ; et l'essai de m1) |
| `oubliSans` : sansContact non remis à 0 au contact | survit | **prise**, 1 échec (l'essai de m1 : « sansContact remis à 0 au contact repris ») |
| `oubliGrenierT` : grenierT non remis à 0 quand l'usage repasse use0 | survit | **prise**, 1 échec (l'essai de m2 : « remis à 0 au passage du tic 409 ») |
| `ordre` : compterContacts avant le calcul de cK | prise | prise, 2 échecs |
| `seuilQ02` : seuil de Q à 0,2 | survit | survit (m4, § 11.5) |

### 11.4 D1 (majeur) : J3-04 n'est pas atteint ; au directeur

Le § 10 disait J3-04 tenu (« le lot C1 est fini … sous deux réserves ») : c'est faux dans la lettre du critère.
Le critère exige « 6 sur 6, au tic près pour les points 1 à 3 », et son point 1 dit qu'« un front de 6 cellules en
contact avec une rivale immobile (scène `sceneContact`, à K = 2) devient cuirasse au premier passage 1/s qui suit 180
tics de contact, et pas avant » (cahier, J3-04). Deux faits le contredisent :

1. au tic près, c'est la **demande** qui tombe au passage du tic 179 ; le **type** vient au paiement de 1 P par unité au
   chantier (§ 2.3, J3-03), au tic 308 dans la sonde de la contre-épreuve et au tic 310 dans la scène de l'essai ;
2. la géométrie que nomme le cahier (un front adossé à un corps épais, comme dans `sceneContact`) ne donne **aucune**
   cuirasse sous la décision 11 (Q ≥ 0,5, adoptée au § 0.8) : Q y vaut 0,26 (0,2167 aux bouts). L'essai ne passe que
   parce que sa scène est un corps d'une seule colonne (Q = 1).

**État de J3-04 : au directeur** (point 1), points 2 à 6 tenus par leurs essais. Le lot C1 n'est donc pas fini : J3-04
attend la décision ci-dessous. Le registre des critères (criteres.json) garde J3-04 « a faire », comme J3-01 à J3-03
(aucun lot ne l'a encore tenu à jour).

**Mesure pour la décision** (copie jetable, mutation `seuilQ02`, sondes.mjs a, sous charge) : à seuil 0,2, les fronts
adossés (e = 2, 3, 5) posent la demande au tic 179 et deviennent cuirasse aux tics 305, 302 et 300, 6 sur 6 ; le front
d'une colonne reste à 179 et 308 ; les 36 essais des trois fichiers passent (une cellule seule a Q = 0 à tout seuil : le
point 5 tient).

**Proposition au directeur** (à trancher ensemble, car la décision 11 et le point 1 se contredisent tels qu'écrits) :

- (a) lecture du point 1 : « au tic près » sur la demande (le passage qui suit 180 tics de contact, et pas avant), le
  type venant au paiement (la règle de J3-03 : tout type payé au chantier) ; l'autre voie, la cuirasse payée sur la
  réserve au passage, est une règle neuve ;
- (b) décision 11 : seuil Q ≥ 0,2 (tout front droit ou en coin bascule, une cellule seule jamais), ou garder 0,5 et
  retirer `sceneContact` du point 1 (la cuirasse resterait aux corps d'une cellule d'épaisseur) ;
- après la décision : l'essai du point 1 refondu sur la lecture décidée (forme d'avant citée), avec un front adossé de
  deux colonnes parmi les scènes ; c'est aussi la scène qui bornera le seuil (m4).

Je n'ai pas écrit l'essai du front adossé maintenant : sous la décision 11 en vigueur, il devrait affirmer qu'un front
adossé ne devient jamais cuirasse, c'est-à-dire figer l'un des deux côtés d'une contradiction que le cahier n'a pas
tranchée (§ 6.2 de la partie 1 : une règle neuve ou un seuil de tissu passif changé va d'abord au directeur).

### 11.5 Mineurs qui attendent une décision, et écart inscrit

- **m4 (seuil de Q à 0,2 qui survit).** Non corrigé, en attente de la décision 11 reprise (§ 11.4, b) : la scène du front
  adossé (Q de 0,2167 à 0,26) est prête dans la sonde, et l'essai refondu du point 1 bornera le seuil des deux côtés.
- **m5 (une demande de cuirasse posée n'est jamais retirée).** Au directeur. C'est la conséquence du Choix « une demande
  en cours n'est jamais remplacée » (§ 10.6, point 7), que le § 10 ne disait pas : la rivale tuée au tic 200, après la
  demande du tic 179, le front devient cuirasse au tic 311 sans aucun contact, puis revient au tic 499 (sonde-f.mjs).
  Avec le blocage du périssable (§ 10.6, point 1), une demande pendante tire sans fin du P vers un chantier où il périt
  (contre-c1b.md, m5 ; non remesuré ici).
  *Proposition* : au passage, une demande posée par un tissu passif est retirée (typeCible remis à 255) quand la
  condition d'entrée de ce tissu n'est plus remplie (q < 1) ; le P déjà au chantier y reste (il sert la croissance) ;
  une demande de vocation (partie 3) n'est jamais retirée par ce passage. Règle neuve : non écrite avant la décision.
- **m6 (l'événement `typeEnAttente`, code 38, après 20 pouls d'attente, § 2.3).** Au directeur, avec J3-19 au lot C2
  (décision 70 c) : il demande un champ d'attente par cellule (le tic de la demande, ou un compteur de pouls) que le § 5.2
  ne déclare pas. *Proposition* : un compteur Uint16 `attenteType` par cellule, remis à 0 quand la demande est servie ou
  retirée, qui publie l'événement 38 (a1 = cellule, a2 = type visé) une fois, au passage du 21e pouls ; écrit au lot C2
  avec les champs 36 à 38.
- **m7 (l'essai de 6504be4 commis après son code d72a641).** Écart de méthode, gardé inscrit (§ 10.1) : l'essai a été vu
  échouer sur sa mutation (« cR sans le facteur du grenier »), par l'auteur et par la contre-épreuve, mais il vient après
  le code. verif-j3 ne le relève pas, car la tâche avait déjà un commit d'essais seul avant son premier commit de code.
  Les essais de ces corrections (2239e9d) viennent seuls, sans code après eux.

### 11.6 Vérifications finales (à 2239e9d)

- `nice -n 19 npm test` : `# tests 1600`, `# pass 1594`, `# fail 6` (13 min 10 s sous charge, 37 min de temps
  processeur ; quatre essais de plus qu'au § 10.7). Les six sont la dette nommée : 342 et 343 (coupe de tronc contournée,
  vraie boucle), 440 (exploration clairsemée), 442 et 443 (les deux famines du tiers lointain), 1510 (« trésor : à deux
  nutriments … base de non-régression prise à 05807ab »). Aucun essai d'allocation R2 n'a échoué.
- `nice -n 19 npm run verifier` : « vérification : 189 fichiers, syntaxe correcte », code 0.
- `nice -n 19 node tools/verif-j3.mjs --taches`, avec le registre de ce commit : rouge (`"ok": false`), une seule
  violation, la « contre-épreuve tardive » de T2 (7ece9fa après 3b74829), antérieure à C1b ; aucun « commit hors tâche » :
  2239e9d est dans l'intervalle de C1-4, C1-5 (dernier commit porté au registre) ; en attente : P0-2, et C1-4, C1-5
  (contre-épreuve « non tenu » : la seconde contre-épreuve est à faire avant la tâche suivante, décision 70 f) ;
  excusée : 09a7fe2 (décision 69 f).
- Copie jetable des mutations : /home/user/c1b-corr-jet (worktree détaché), sans effet sur j3, retirée à la fin.
