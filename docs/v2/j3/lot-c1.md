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

Errata du 12/12/2026 (décision 81 b du J3, tâche C1e) : les sondes de ce tableau marquées « scratchpad » (mesures-j304.mjs,
grenier.mjs, grenier2.mjs, blocage.mjs, blocage2.mjs) ont été retrouvées au scratchpad de la session (dossier `c1b`) et
versées au dépôt en un outil : `nice -n 19 node tools/sondes/tissus-c1b.mjs <dépôt> j304|grenier|grenier2|blocage|blocage2|tout`
(essai de fumée dans tests/outils-diagnostic.test.mjs). Sur une copie de 6504be4, ses sorties sont égales, ligne à ligne,
à celles des sondes d'origine (`diff` vide pour les cinq) : les chiffres de ce tableau se rejouent depuis le dépôt seul.
À une tête plus récente, ils changent avec les règles (§ 14.4).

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

## 12. Troisième partie (C1c) : décision 73 (a) à (e), (g), (h)

Tâche C1-6 du registre, sur `j3`, partie de 988cd80 (la contre-épreuve de T5). Cadre : décision 73 du § 0.11 du cahier
(a à e, g, h, dans cet ordre), décision 75 (ordre : T5, puis C1c, puis C2). Le point (f), l'événement 38 `typeEnAttente`,
reste au lot C2 avec J3-19. Toutes les durées sont prises **sous charge** (4 cœurs partagés, `nice -n 19`) et ne font
pas verdict. Aucun run de CI n'a été lancé : tout le travail est local. Les sondes sont au scratchpad, dossier `c1c`.

### 12.1 Commits

| Commit | Genre | Contenu |
|---|---|---|
| 034d569 | essais | (a) : un organe et une cuirasse payés en P sous le périssable ; le chantier qui déborde, ramené au manque exact après le périssable. Vus en échec sur 988cd80 : 3 sur 3 (« chantier de P après le périssable 0.49913 contre le manque 0.5 » ; aucun organe, aucune cuirasse en 900 tics) |
| a6af18d | code | (a) : la part de type du besoin divisée par (1 − perte·dt) de la cellule, dans l'appétit et au plafond de la fin du transport (transport.js) ; modele.md |
| e9f6691 | essais | (b) : l'essai « J3-04, points 1 et 2 » refondu (forme d'avant citée), front adossé de 2 colonnes puis front d'une colonne ; essai neuf du seuil borné par en dessous (deux avancées, Q = 0,1625). Vu en échec sur a6af18d : 1 sur 12 (« une demande de cuirasse ») |
| 8284c54 | code | (b) : `TISSUS_PASSIFS.seuilQ` = 0,2 (parametres.js) ; commentaires de tissu.js ; modele.md |
| dadf71b | essais | (c) : la rivale tuée après la demande de cuirasse, la demande retirée au passage du tic 209 ; retrait unitaire (cuirasse et grenier à q < 1, cuirasse à q = 1 gardée, organes gardés). Vus en échec sur 8284c54 : 2 sur 2 (« tic 309 : le front séparé ne devient pas cuirasse » ; [255, 2, 1, 255, 1] attendu) |
| d7398f9 | code | (c) : le retrait dans `tissusPassifs` (tissu.js) ; modele.md |
| 7264bf5 | essais | (e) : la bande sur ses gisements, veines tenues, devient grenier au passage du tic 599 ; un grenier dans un disque nourri sans montage ; le montage « usage tenu » des deux essais du point 3 refondu (forme d'avant citée : usage = u ; désormais u + absorbe). Vus en échec sur d7398f9 : 2 sur 16 |
| 74bb5cc | code | (e) : tableau de travail `absorbe` (transport.js), lu par le grenier à l'entrée et au retour (tissu.js) ; modele.md |
| 5cca3a2 | essais | (h) : contact repris un seul pas (n1) ; signe de mtEcart au plafond de la fin du transport. Et cinq essais qui prennent des mutations de mon code qui survivaient (§ 12.7, écart de méthode) |
| (ce commit) | rapport | ce § 12, le registre des tâches (ligne C1-6 ; hash de la contre-épreuve de T5 reporté : 988cd80) et le budget |

### 12.2 (a) Paiement en P sous le périssable : fait

Règle (proposition B, adoptée) : la part de type du besoin du chantier (`manqueType`) est divisée par (1 − perte·dt), avec
la perte de la cellule (`perteCellule` : celle de l'organisme, ou le point d'appel `tauxPerte` s'il n'est pas neutre), aux
deux lectures du besoin dans transport.js : l'appétit (le besoin, et `ouvert`, qui règlent ce que le chantier tire) et le
plafond de la fin du transport (le chantier ramené au besoin). Le chantier plafonné vaut alors manque / (1 − perte·dt) ;
`perirHorsTissu` le ramène au manque ; `changerTypes` paie. Sans périssable, la division par 1 est exacte : le tic des
journaux enregistrés ne change pas (K = 1 n'a pas de demande de type).

Mesures (`nice -n 19 node c1c/sonde-a.mjs`, à a6af18d) : la bande nourrie de lot-c1 § 10.5 (8 cellules, un cœur, perte[P]
= 0,0174, demande d'organe au tic 10) a ses organes aux tics 150, 151, 153, 155, 157, 157, 157 et 162 (cahier : « organes
aux tics 150 à 162 ») ; le front d'une colonne sous le périssable pose la demande de cuirasse au tic 179 et ses 6 cellules
deviennent cuirasse aux tics 325 à 329. Matière exacte par k à chaque tic des deux scènes (essais de 034d569).

### 12.3 (b) Seuil Q ≥ 0,2 et front adossé : fait

`TISSUS_PASSIFS.seuilQ` passe de 0,5 à 0,2. L'essai des points 1 et 2 de J3-04 est refondu (titre gardé) : il joue d'abord
le front adossé de 2 colonnes (la colonne de derrière sans contact ; Q de 0,2167 aux bouts à 0,26 au milieu), puis le
front d'une colonne (sa forme d'avant, citée en commentaire), avec les mêmes vérifications : demande au passage du tic 179,
pas avant ; cuirasse une fois le P payé ; retour au premier passage qui suit 300 tics sans contact, 1 P par unité rendu ;
pas de recuirasse 400 tics après. La lecture « au tic près » est celle de la décision 73 (b) : sur la demande (tic 179),
le type venant au paiement. Essai neuf : deux avancées au contact, chacune avec une seule voisine au contact parmi quatre
(Q = 0,65 × 1/4 = 0,1625), ne deviennent jamais cuirasse en 400 tics. Le seuil est ainsi borné des deux côtés : 0,1625 <
seuil ≤ 0,2167 ; seuil 0,5 et 0,22 échouent l'essai des points 1 et 2, seuil 0,15 l'essai des deux avancées (§ 12.7). La
mutation m4 de contre-c1b.md (seuil 0,2 qui survivait) n'a plus d'objet : 0,2 est la règle, et ses deux voisines sont
prises.

### 12.4 (c) Retrait d'une demande de tissu passif : fait

Au passage 1/s, une demande de cuirasse, de gaine ou de grenier dont l'indicateur q de ce tissu est passé sous 1 (stress/180,
max(|Qm|/0,1 ; D/25), grenierT/600) est retirée (`typeCible` = 255) ; le P déjà versé reste au chantier (l'essai le lit
avant et après le passage : inchangé) ; toute autre demande (une vocation : un organe, partie 3 § 5730 du cahier) n'est
jamais retirée. **Choix (au directeur)** : la cellule dont la demande est retirée est évaluée au même passage, comme toute
cellule sans demande (elle peut y entrer dans un autre tissu passif) ; un essai le fixe (§ 12.7). Mesure (essai de dadf71b,
sonde-f de contre-c1b.md reprise) : la rivale tuée au tic 200, le contact du tic 201 remet stress à 0 et le passage du tic
209 retire la demande ; avant (c), la demande du tic 179 était payée au tic 309 sans contact.

### 12.5 (d) Gaine à D > Dmax/4 : mesurée, **non codée, au directeur**

La décision demande la mesure d'abord, sur les scènes de J3-04 et une partie d'Éveil, avec ce jugement : au plus la moitié
des veines d'un petit corps nourri deviennent gaines ; sinon, retour au directeur. Mesure en lecture seule (aucune règle
changée) : `nice -n 19 node c1c/sonde-de.mjs <dépôt> scenes|eveil`, à d7398f9. À chaque échantillon, pour le corps du
joueur, le nombre de cellules qui ont une arête interne passant le critère, et la part des arêtes internes à D > Dmax/4
(Dmax : la plus grande conductance des arêtes internes du corps au même tic). « Règle » = la gaine de la décision 73 (d),
|Qm[S]| > 0,1 ou D > Dmax/4 ; « ancienne » = |Qm[S]| > 0,1 ou D > 25.

| Scène (tics échantillonnés) | Cellules | Ancienne | Règle 73 (d) | D > Dmax/4 seul | \|Qm\| > 0,1 seul | Arêtes à D > Dmax/4 | Arêtes à D > 25 |
|---|---|---|---|---|---|---|---|
| bande nourrie de J3-04, sans montage (99 à 899) | 8 | 8 | 7 à 8 | 6 à 7 | 7 à 8 | 71 à 86 % | 86 à 100 % |
| front d'une colonne (99 à 599) | 6 | 5 à 6 | 5 | 5 | 0 à 4 | 80 % | 80 à 100 % |
| front adossé de 2 colonnes (99 à 599) | 12 | 9 à 11 | 6 à 8 | 6 à 8 | 4 à 6 | 19 à 27 % | 31 à 38 % |
| plaque 3 × 3 du point 4, sans veine tenue (99 à 599) | 9 | 7 à 9 | 7 à 9 | 4 à 7 | 4 à 9 | 15 à 30 % | 30 à 40 % |
| disque de rayon 5 sur un gisement de rayon 2 (199 à 1 199) | 81 → 13 | 13 | 13 | 13 | 0 à 13 | 4 à 38 % | 4 à 38 % |
| Éveil, commandes de tests/partie.test.mjs (299 à 2 999) | 45 à 146 | 37 à 85 | 35 à 79 | 13 à 41 | 34 à 79 | 9 à 20 % | 18 à 36 % |

Lecture : **la règle ne discrimine pas comme le dit la décision.** Dans le petit corps nourri (la bande), 7 à 8 cellules
sur 8 deviennent gaines sous la règle, et 6 à 7 sur 8 sous le seul seuil relatif (71 à 86 % des arêtes) : un corps
étroit n'a que des veines du même calibre, et un seuil relatif au plus gros d'entre elles les prend presque toutes. La
seconde moitié de la condition, |Qm[S]| > 0,1, gardée par la décision, suffit seule à faire gaine 7 à 8 cellules sur 8
de la bande et 34 à 79 cellules d'Éveil (40 à 76 %). Le seuil relatif discrimine dans un grand corps (Éveil : 9 à 20 %
des arêtes, 13 à 41 cellules sur 45 à 146) mais pas dans un petit. Un effet de bord de plus : sur un corps aux
conductances égales (la bande du point 3, veines tenues à D = 1), D > Dmax/4 vaut partout, et toute la bande deviendrait
gaine, ce qui casserait l'essai du grenier (la gaine passe avant le grenier). Je n'ai donc pas écrit (d) (§ 6.2 de la
partie 1). Les essais de J3-04 gardent D > 25 (point 4 : plaque tenue à D = 30).

### 12.6 (e) Grenier à usage lu hors absorption : mesuré, puis fait

Mesure d'abord (`c1c/sonde-e.mjs`, lecture seule, compteurs simulés comme grenierT sur l'usage lu et sur l'usage hors
absorption, l'absorbé lu sur la baisse du sol pendant le tic ; puis la règle posée dans une copie jetable, `c1c/sonde-e3.mjs`) :

| Scène (3 000 tics, sauf Éveil 4 000) | Compteur, usage lu | Compteur, hors absorption | Greniers réels, règle de j3 | Greniers réels, hors absorption (copie jetable) |
|---|---|---|---|---|
| bande nourrie sur ses gisements, sans montage | au plus 40 ; aucune cellule à 600 | au plus 1 550 ; 2 cellules à 600 (tic 2 049) | 0 | 0 (7 à 8 cellules sur 8 sont gaines, et la gaine passe avant le grenier) |
| disque de rayon 5 sur un gisement de rayon 2, sans montage | au plus 640 ; 1 cellule | au plus 2 260 ; 12 cellules (tic 1 339) | 0 | **4, au tic 2 649** |
| bande sur ses gisements, veines tenues (D = 1, Qm = 0), usage non tenu | — | — | 0 en 1 500 tics | 6 sur 8, au passage du tic 599 |
| Éveil (acte I, K = 1 : la règle ne joue pas ; compteurs seuls) | au plus 2 680 ; 35 cellules à 600 près d'un gisement | 41 cellules | — | — |

Lecture : hors absorption, un grenier vient dans un corps nourri sans montage (le disque, 4 cellules au tic 2 649) ; sur
l'usage lu, aucun. Le jugement de la décision tient : j'ai écrit (e). La bande nourrie de J3-04 n'a toujours pas de grenier
sans montage, mais à cause de la gaine (point (d)), non de l'absorption. Règle écrite : le transport remplit un tableau de
travail `absorbe` (par cellule, Σk poidsFlux[k]·absorbé[k]/dt, la part de l'absorption dans l'usage, remise à 0 avec
l'usage) ; `tissusPassifs` lit usage − absorbe pour grenierT. **Choix (au directeur)** : le retour du grenier (usage >
useH) lit le même usage hors absorption (sinon un grenier posé sur son gisement repartirait au passage suivant, porté
par sa propre absorption : l'essai de 5cca3a2 le montre, l'usage lu passe 0,1 pendant les 300 tics où le grenier reste).

Errata du 12/12/2026 (décision 80 du J3, tâche C1e) : la phrase « la bande nourrie de J3-04 n'a toujours pas de grenier
sans montage, mais à cause de la gaine (point (d)), non de l'absorption » est fausse. Sans aucune gaine (candidat (iii) de
la décision 77), la bande n'a toujours aucun grenier : c'est sa forme, une chaîne dont les deux bouts n'ont qu'une voisine
chacun et que l'inhibition latérale retient, et dont les six cellules du milieu portent le débit du cœur (§ 13.4). Le
grenier sans montage reste montré par le disque nourri (rayon 5 sur un gisement de rayon 2 : 4 greniers, le premier au
tic 2 649), et la bande nourrie n'en est plus la preuve (décision 80).

### 12.7 (g), (h) et les mutations

- **(g)** : aucune scène dessinée ne change ; `sceneContact` est inchangée (`git diff 988cd80..HEAD --stat` ne touche pas
  src/logique/scenes.js). Les essais de J3-04 restent sur leurs scènes closes à K = 2.
- **(h), n1 de contre-c1b-b.md** : essai neuf, le contact repris un seul pas (10 tics, un seul tic ≡ 1) après 280 tics sans
  contact : sansContact revient à 0 (stress à 10), la cuirasse reste 290 tics après la nouvelle coupure et revient après
  300. La mutation `sansMoitie` (sansContact divisé par 2 au contact) est prise.
- **(h), signe de mtEcart dans manqueType** : les deux essais de 2239e9d prennent le signe changé dans `manqueType` (2
  échecs) et à l'appel de l'appétit (1), mais la mutation du seul appel de la fin du transport (le plafond) survivait.
  Essai neuf : le plafond joué seul, des deux signes de l'écart (allèle S 1,8 : le chantier de S ramené à 0,3·m ; cuirasse
  vers organe : le chantier de P ramené à 0) ; prise.

Mutations, une à la fois dans une copie jetable (`git worktree add --detach /home/user/c1c-jet`, remise au propre après
chacune, retirée à la fin), sur les quatre fichiers changement-type, tissus-passifs, tissu-types et perissable-p
(`c1c/muts.sh`, `node --test --test-concurrency=2`). « Avant » : les essais de 7264bf5 avec le code de 74bb5cc ; « après » :
les essais de 5cca3a2.

| Mutation | Avant (51 essais) | Après (56 essais) |
|---|---|---|
| aucune | 0 échec | 0 échec |
| (a) division ôtée de l'appétit seul | **survit** | prise, 1 (« un chantier qui vaut exactement le manque ») |
| (a) division ôtée du plafond seul | prise, 3 | prise, 4 |
| (a) 1 + perte·dt au lieu de 1 − perte·dt | prise, 3 | prise, 4 |
| (a) 1 − 2·perte·dt au plafond | prise, 1 | prise, 2 |
| (b) seuil 0,5 ; seuil 0,22 | prise, 1 chacune (points 1 et 2) | prise, 1 chacune |
| (b) seuil 0,15 | prise, 1 (deux avancées) | prise, 1 |
| (c) aucun retrait | prise, 2 | prise, 3 |
| (c) une demande de vocation retirée | prise, 5 | prise, 5 |
| (c) retrait de la cuirasse seule | prise, 1 | prise, 1 |
| (c) retrait suivi d'un « continue » (Choix du § 12.4) | **survit** | prise, 1 |
| (e) entrée du grenier sur l'usage lu | prise, 4 | prise, 5 |
| (e) retour du grenier sur l'usage lu | **survit** | prise, 1 |
| (e) absorbe jamais remis à 0 | **survit** | prise, 1 |
| (e) absorbe sans le poids du flux | **survit** (poidsFlux = [1, 1] par défaut) | prise, 1 (poidsFlux [1 ; 0,5]) |
| (h) sansContact divisé par 2 au contact | (essai de n1 déjà là) | prise, 1 |
| (h) signe de mtEcart dans manqueType ; à l'appétit seul ; au plafond seul | prise, 2 ; prise, 1 ; **survit** | prise, 3 ; 1 ; 1 |

### 12.8 Écarts

1. **Essais après leur code** (comme m7 de C1b) : les cinq essais de 5cca3a2 qui prennent les mutations survivantes de (a),
   (c) et (e) viennent après a6af18d, d7398f9 et 74bb5cc. Chacun a été vu échouer sous sa mutation, dans la copie jetable
   (tableau ci-dessus) ; verif-j3 ne le relève pas (la tâche a des commits d'essais seuls avant chacun de ses codes).
2. **Titre de l'essai du point 5** : il garde « (inhibition latérale, Q ≥ 0,5) », car un titre ne se renomme pas sans
   décision ; l'en-tête du fichier dit que le seuil est 0,2 par la décision 73 (b). Proposition : que la décision qui
   tranchera (d) renomme aussi ce titre (« Q ≥ 0,2 »), en citant l'ancien.
3. **(d) non fait** (§ 12.5) ; **(f)** reste au lot C2 (décision 73 f).
4. Les essais de (a) et (c) disent la cuirasse à l'arrivée au type « hors cuirasse » plutôt qu'« ordinaire » : dans ces
   petits corps nourris, le front devient gaine avant sa cuirasse (la gaine de (d) non tranchée).
5. Le registre des critères (criteres.json) n'a pas été tenu à jour : J3-01 à J3-04 y restent « a faire », comme depuis
   C1a (aucun lot ne le tient encore ; c'est le rôle de verif-j3 au contrôle final).

### 12.9 Le lot C1 est-il fini ?

J3-01, J3-02 et J3-03 sont tenus par leurs essais (lot-c1 § 3, 4 et 10.2, et ici (a) : le paiement en P vient sous le
périssable). J3-04 est tenu par ses essais à la lettre du cahier lue par les décisions 73 (b) et (c) : point 1 au tic près
sur la demande, aussi pour le front adossé ; points 2, 3 (grenier hors absorption), 4 (D > 25), 5 et 6. J3-19 est au lot C2
(décision 70 c). **Le lot C1 n'est pas fermé pour autant** : la décision 73 (d) revient au directeur avec les mesures du
§ 12.5, et le point 4 de J3-04 (la gaine) change avec elle. Le reste de C1 est fait ; C2 peut commencer après la
contre-épreuve de cette tâche (décision 70 f), la gaine n'étant lue par aucune règle de C2.

### 12.10 Au directeur

1. **(d), la gaine** (§ 12.5) : le seuil relatif ne discrimine pas dans un petit corps (bande nourrie : 6 à 7 cellules sur
   8 au seul D > Dmax/4, 71 à 86 % des arêtes), |Qm[S]| > 0,1 fait gaine presque tout corps nourri (bande 7 à 8 sur 8,
   Éveil 40 à 76 % des cellules), et un corps aux conductances égales deviendrait gaine partout. Pistes, **non mesurées**
   au-delà de ce tableau et à trancher : ôter |Qm| > 0,1 de la condition ; un seuil relatif plus haut (Dmax/2) ou combiné à
   un plancher absolu (D > max(25 ; Dmax/4)) ; la gaine réservée aux cellules d'une structure tronc. Chacune demande sa
   mesure sur les mêmes scènes, et l'essai du grenier (point 3, veines tenues à D = 1) doit rester juste.
2. **Choix de (c)** : la cellule dont la demande est retirée est évaluée au même passage (§ 12.4).
3. **Choix de (e)** : le retour du grenier lit aussi l'usage hors absorption (§ 12.6).
4. **Titre de l'essai du point 5** (« Q ≥ 0,5 ») : à renommer par décision (§ 12.8, point 2).
5. La bande nourrie de J3-04 n'a de grenier sans montage qu'une fois la gaine tranchée : à remesurer avec (d).

Errata du 12/12/2026 (décision 80 du J3, tâche C1e) : le point 5 est sans objet. La bande nourrie n'a de grenier sans
montage sous aucune règle de la gaine (§ 13.4 ; 0 grenier en 3 000 tics sous la règle adoptée, § 14.3) ; le disque
nourri reste la preuve du grenier sans montage.

### 12.11 Mesures (sous charge)

| Quoi | Valeur | Commande |
|---|---|---|
| (a) organes de la bande nourrie sous le périssable | tics 150 à 162 | `nice -n 19 node c1c/sonde-a.mjs /home/user/plasmode-j3` |
| (a) cuirasses du front sous le périssable | demande au tic 179, cuirasses aux tics 325 à 329 | idem |
| (d) gaines, scènes et Éveil | tableau du § 12.5 | `nice -n 19 node c1c/sonde-de.mjs <dépôt> scenes` et `… eveil` |
| (e) greniers | tableau du § 12.6 | `nice -n 19 node c1c/sonde-e.mjs <dépôt> scenes|eveil`, `c1c/sonde-e2.mjs`, `c1c/sonde-e3.mjs` |
| Mutations | tableau du § 12.7 | `c1c/muts.sh` (copie jetable /home/user/c1c-jet) |

Errata du 12/12/2026 (décision 78 f du J3, tâche T6 ; contre-c1c, mineur 4) : les sondes de ce tableau sont au dépôt.
(a) : `nice -n 19 node tools/sondes/paiement-p.mjs [<dépôt>] bande|front|tout` (c1c/sonde-a.mjs ; rejouée à la tête de
T6 : organes aux tics 150 à 162, demande au tic 179, cuirasses aux tics 325 à 328, sorties égales à celles de la sonde
d'origine sur le même dépôt) ; (d) : `nice -n 19 node tools/sondes/gaine.mjs <dépôt> scenes|eveil` (c1c/sonde-de.mjs,
versée par C1d, § 13.2) ; (e) : `nice -n 19 node tools/sondes/grenier.mjs <dépôt> scenes|eveil|veines|disque`
(c1c/sonde-e.mjs, sonde-e2.mjs et sonde-e3.mjs ; sorties égales). Chacune a son essai de fumée dans
tests/outils-diagnostic.test.mjs. `c1c/muts.sh` (mutations dans une copie jetable) n'est pas une sonde et reste hors dépôt.

Errata du 12/12/2026 (décision 81 c du J3, tâche C1e ; m3 de contre-t6) : deux chiffres de C1c ont dérivé depuis le commit
où ils ont été mesurés, et l'errata ci-dessus ne le disait pas. (1) Les cuirasses du front sous le périssable : 325 à
**329** au § 12.2 et dans ce tableau (mesuré à a6af18d), 325 à **328** aujourd'hui (une cellule, 329 → 328). (2) Le
compteur hors absorption du disque de rayon 5, au tableau du § 12.6 : au plus **2 260** (mesuré à a6af18d), **2 230**
aujourd'hui. Cause, par la même sonde du dépôt rejouée sur chaque commit de src/ entre a6af18d et 2573dfe
(`tools/sondes/paiement-p.mjs <copie> front` et `tools/sondes/grenier.mjs <copie> scenes`, § 14.6) : la première dérive
vient à **8284c54** (décision 73 b, seuil de l'inhibition latérale Q ≥ 0,2 au lieu de 0,5), la seconde à **74bb5cc**
(décision 73 e, le grenier lu hors absorption : sous cette règle, le disque a ses 4 greniers réels à partir du tic 2 649,
et le compteur de la sonde, qui court jusqu'au tic 2 999, ne monte plus aussi haut ; mécanisme lu, non mesuré pas à pas).
Les deux chiffres du corps étaient justes à leur commit ; ni l'un ni l'autre ne change à 2ea1096 (règle de la décision 80).

### 12.12 Vérifications finales (à 5cca3a2, code de 74bb5cc)

- `nice -n 19 npm test` (sous charge, 723 s) : 1 624 essais, 1 618 passent, 6 échouent, les six de la dette nommés : coupe
  de tronc contournée (349), vraie boucle (350), exploration clairsemée (447), les deux famines du tiers lointain (449,
  450) et « trésor : à deux nutriments … base de non-régression prise à 05807ab » (1533). Aucun essai d'allocation R2
  n'a échoué, aucun n'a donc été rejoué seul.
- `nice -n 19 npm run verifier` : code 0 (« vérification : 191 fichiers, syntaxe correcte »).
- `git diff 988cd80..HEAD --stat` ne touche pas src/logique/scenes.js : (g) tenu, scènes à K = 2 et sceneContact
  inchangée.

## 13. Quatrième partie (C1d) : décision 77 (la gaine), sondes au dépôt, appétit de type sous le périssable

Tâche C1-7 du registre, sur `j3`, partie de 0ebaaa5 (la seconde contre-épreuve de C2). Cadre : décision 77 du § 0.12 du
cahier (la gaine : trois candidats mesurés dans l'ordre sur les six scènes du § 12.5, le premier qui tient les quatre
jugements est adopté, sinon arrêt et retour au directeur avec le tableau ; le mineur m1 de contre-c1c), décision 78 (f)
(sondes au dépôt) et décision 79 (ordre : C1d, puis T6). Toutes les durées sont prises **sous charge** (4 cœurs partagés,
`nice -n 19`) et ne font pas verdict. Aucun run de CI : tout le travail est local.

**Verdict : aucun des trois candidats ne tient les quatre jugements. Aucune règle n'est écrite ; la gaine reste
`|Qm[S]| > 0,1 ou D > 25` (J3-04 tel qu'au lot C1b). Le tableau va au directeur (§ 13.6). Le lot C1 n'est pas fermé.**

### 13.1 Commits

| Commit | Genre | Contenu |
|---|---|---|
| 826727f | essais | fumée de la sonde de la gaine (tests/outils-diagnostic.test.mjs) ; grandeur de l'appétit de type sous le périssable (tests/changement-type.test.mjs, m1 de contre-c1c). Vu en échec : la fumée, « Cannot find module …/tools/sondes/gaine.mjs » (1 sur 1) ; l'appétit passe sur j3 (garde, pas de code) et échoue sous sa mutation (§ 13.5) |
| f2cb971 | outil | tools/sondes/gaine.mjs, la sonde du § 12.5 versée au dépôt et étendue aux trois candidats |
| 20f2b75 | essais | fumée de tools/sondes/gaine-candidat.mjs ; grenierT de la bande dans la sonde. Vus en échec : 2 sur 9 (« gaine-candidat » absent : code 1 au lieu de 0 ; « tic 99 : undefined ») |
| 1011270 | outil | tools/sondes/gaine-candidat.mjs (les copies jetables des trois candidats) ; grenierT de la bande dans la sonde |
| (ce commit) | rapport | ce § 13, le registre des tâches (ligne C1-7 ; hash de la seconde contre-épreuve de C2 reporté : 0ebaaa5) et le budget |

Aucun fichier de src/ ne change dans cette tâche (`git diff 0ebaaa5..HEAD --stat -- src` est vide).

### 13.2 Les sondes au dépôt (décision 78 f)

La sonde d'origine (sonde-de.mjs, au scratchpad de C1c) a été retrouvée ; elle est réécrite sous
`tools/sondes/gaine.mjs` avec les mêmes scènes, les mêmes échantillons et les mêmes colonnes, et rend en plus : les trois
candidats (c1, c2, c3), chacun aussi avec la qualité des voisines (c1Q, c2Q, c3Q : Q ≥ 0,2 sur les q = D / seuil bornés
à 1, comme `qualite` de tissu.js), les gaines et les greniers réels (types 6 et 5) sous la règle du dépôt lu, les cellules
dans un tronc visible, la part des arêtes au-dessus de chaque seuil, une bande de 3 000 tics avec grenierT de ses 8
cellules (mode `bande`) et une colonne d'exploration hors décision (`--diviseur=<x>` : D > max(25 ; Dmax/x)).
Rejouée sur j3, elle rend les colonnes du § 12.5 à l'identique : `diff` des colonnes 1 à 9 (scène, tic, n, Dmax, ancien,
règle 73 d, D > Dmax/4, |Qm|, D > 25) contre les sorties de la sonde d'origine, scènes et Éveil, vide.

Les gaines réelles d'un candidat se mesurent dans une copie jetable : `git worktree add --detach <copie> HEAD`, puis
`node tools/sondes/gaine-candidat.mjs <copie> i|ii|iii`, qui réécrit `tissusPassifs` de la copie (jamais le dépôt : code
2) : (i) q = D / max(25 ; Dmax/4), (ii) q = D / max(25 ; Dmax/2), Dmax étant la plus grande conductance des arêtes
internes de l'organisme au passage ; (iii) q = D / 25 pour une cellule dans l'empreinte d'un tronc visible
(`lireStructures`), 0 ailleurs ; |Qm| est ôté des trois ; l'entrée (q > 1), la qualité des voisines, les priorités et le
retour (q ≤ 1) ne changent pas. Puis `node tools/sondes/gaine.mjs <copie> tout|bande`.

Les scènes dessinées sont posées par la sonde **avec** les structures (la colonne c3 en a besoin), alors que les essais
les posent sans : l'essai de fumée vérifie que toutes les autres colonnes sont égales avec `--sans-structures`. Les
critères (colonnes 1 à 15) sont égaux sur j3 et dans les trois copies : la gaine ne change ni D ni Qm dans ces scènes,
seul le type change.

### 13.3 Les trois candidats sur les six scènes

`nice -n 19 node tools/sondes/gaine.mjs <dépôt ou copie> tout`, à 1011270. Pour chaque scène, le nombre de cellules du
corps du joueur qui ont une arête interne au-dessus du seuil du candidat (« critère ») et, sous la règle du candidat
dans sa copie, les cellules de type gaine (« gaines »). Éveil est à l'acte I et à K = 1 : la règle des tissus passifs
n'y joue pas ; le jugement (2) s'y lit sur le critère (avec la qualité des voisines, colonnes c1Q à c3Q : de 0 à 5
cellules de moins, et aucun jugement ne change).

| Scène (tics échantillonnés) | Cellules | j3 (règle de C1b), gaines | (i) critère ; gaines | (ii) critère ; gaines | (iii) critère ; gaines |
|---|---|---|---|---|---|
| bande nourrie de J3-04, sans montage (99 à 899) | 8 | 8 | 6 à 7 ; **6 à 7** | 4 à 5 ; **4 à 5** (5 aux tics 99 et 899) | 0 ; 0 |
| front d'une colonne (99 à 599) | 6 | 0 à 6 | 5 ; 0 à 5 | 3 à 4 ; 0 à 4 | 0 ; 0 |
| front adossé de 2 colonnes (99 à 599) | 12 | 6 à 11 | 6 à 8 ; 5 à 8 | 4 ; 4 | 0 ; 0 |
| plaque 3 × 3 du point 4, sans veine tenue (99 à 599) | 9 | 7 à 9 | 4 à 7 ; 4 à 7 | 2 à 4 ; 2 à 4 | 0 ; 0 |
| disque de rayon 5 sur un gisement de rayon 2 (199 à 1 199) | 81 → 13 | 13 | 13 ; 13 | 5 à 13 ; 5 à 13 | 0 ; 0 |
| Éveil, commandes de tests/partie.test.mjs (299 à 2 999) | 45 à 146 | — | 13 à 41 : **18,3 à 46,7 %** | 7 à 26 : **8,7 à 24,4 %** | 0 à 30 : **0 à 30,9 %** |

Éveil, échantillon par échantillon (critère, en part des cellules du corps) :

| Tic | 299 | 599 | 899 | 1 199 | 1 499 | 1 799 | 2 099 | 2 399 | 2 699 | 2 999 |
|---|---|---|---|---|---|---|---|---|---|---|
| Cellules | 45 | 71 | 79 | 85 | 97 | 111 | 130 | 146 | 138 | 120 |
| (i) | 46,7 % | 18,3 % | 26,6 % | 28,2 % | 41,2 % | 36,0 % | 31,5 % | 22,6 % | 18,8 % | 24,2 % |
| (ii) | 24,4 % | **9,9 %** | 17,7 % | 14,1 % | 19,6 % | 23,4 % | 19,2 % | **8,9 %** | **8,7 %** | 15,0 % |
| (iii) | **0 %** | 15,5 % | 30,4 % | 23,5 % | 30,9 % | 26,1 % | 20,0 % | 16,4 % | 11,6 % | **9,2 %** |

Le front d'une colonne perd ses gaines au contact (la cuirasse passe avant la gaine : 0 gaine du tic 399 au tic 599). Aucune
des cinq scènes dessinées n'a de tronc visible (colonne troncs à 0), même posée avec les structures : un corps clos de 6
à 81 cellules n'en fait pas ; Éveil en a de 0 (tic 299) à 30 cellules.

Les quatre jugements de la décision 77 :

| Candidat | (1) bande nourrie : au plus 4 cellules sur 8 | (2) Éveil : 10 % à 50 % des cellules | (3) essai du grenier, point 3 (veines tenues à D = 1), sans changement | (4) plaque du point 4 (D = 30) gaine | Tenu |
|---|---|---|---|---|---|
| (i) D > max(25 ; Dmax/4) | **non** : 6 à 7 sur 8 (7 sur 8 à 20 des 30 échantillons de 3 000 tics) | oui : 18,3 à 46,7 % | oui | oui | non |
| (ii) D > max(25 ; Dmax/2) | **non** : 5 sur 8 aux tics 99 et 899 ; sur 3 000 tics, 4 à 7 échantillons, 5 à 20, 6 à 3 | **non** : 9,9 %, 8,9 % et 8,7 % aux tics 599, 2 399 et 2 699 | oui | oui | non |
| (iii) D > 25 dans un tronc | oui : 0 | **non** : 0 % au tic 299, 9,2 % au tic 2 999 | oui | **non** : l'essai du point 4 échoue (aucune gaine au passage du tic 9 : scène sans structures, et aucun tronc dans une plaque de 9 cellules) | non |

(3) et (4) : `nice -n 19 node --test --test-concurrency=1 tests/tissus-passifs.test.mjs` dans chaque copie : (i) 20 sur
20, (ii) 20 sur 20, (iii) 19 sur 20 (« J3-04, point 4 : une plaque dont les arêtes ont D > 25 devient gaine au premier
passage » échoue).

**Pourquoi aucune règle de la forme D > max(25 ; Dmax/x) ne peut tenir (1) et (2) ensemble** : le critère grandit avec x
(le seuil baisse). À x = 2, la bande a déjà 5 cellules sur 8 aux tics 99 et 899, donc (1) demande x < 2 ; à x = 2, Éveil
est déjà sous 10 % à trois tics, donc (2) demande x > 2. Mesuré entre les deux bornes, hors décision (`--diviseur=2.5` et
`--diviseur=3`, sur j3, critère avec la qualité des voisines) : x = 2,5 : bande 5 à 6 sur 8, Éveil 10,9 à 27,9 % ; x = 3 :
bande 5 à 6, Éveil 11,6 à 33,3 %. La bande est une chaîne de 8 cellules où tout le débit du cœur passe par chaque arête :
ses conductances sont toutes du même ordre (Dmax de 228 à 487), et un seuil relatif au plus fort les prend en bloc ou
pas du tout ; le corps d'Éveil a une hiérarchie de veines, et le même seuil n'y prend qu'une part.

Rien n'a donc été écrit (décision 77 : « si aucun ne tient, arrêt et retour au directeur avec le tableau » ; § 6.2 de la
partie 1). Les essais de J3-04 gardent la règle de C1b (point 4 : plaque tenue à D = 30, devient gaine sous D > 25).

### 13.4 La bande nourrie sans montage : aucun grenier, avec ou sans gaine

La remesure de la bande nourrie (grenier sans montage, § 12.10 point 5) n'est demandée que pour un candidat adopté ; je
l'ai faite pour les quatre règles, parce qu'elle corrige une lecture du § 12.6. `nice -n 19 node tools/sondes/gaine.mjs
<dépôt ou copie> bande` (3 000 tics, 30 échantillons) : **0 grenier** sous j3, (i), (ii) et (iii) ; sous (iii), la bande
n'a **aucune gaine** et toujours aucun grenier. Le compteur grenierT (usage hors absorption sous use0, décision 73 e) ne
monte qu'aux deux bouts de la bande : au tic 2 999, 1 450 sur la cellule du cœur (x = 2) et 1 550 sur l'autre bout (x =
9), 10 à 20 sur les six cellules du milieu (au tic 1 999 : 450, 0, 0, 0, 0, 40, 40, 550). Chaque bout n'a qu'une voisine,
dont q = grenierT/600 vaut au plus 0,08 : Q = 0,65 × 0,08 + 0,35 × 0,08 < 0,2, l'inhibition latérale le retient. Les six
cellules du milieu portent le débit du cœur vers l'autre bout et gardent un usage au-dessus de use0. La phrase du § 12.6
« la bande nourrie de J3-04 n'a toujours pas de grenier sans montage, mais à cause de la gaine » est donc fausse : la
gaine n'y est pour rien ; c'est la forme de la bande (une chaîne, ses bouts isolés par l'inhibition latérale). Le grenier
sans montage reste montré par le disque nourri (essai de la décision 73 e, 4 greniers au tic 2 649, § 12.6).

### 13.5 La grandeur de l'appétit de type sous le périssable (m1 de contre-c1c)

Essai neuf (826727f, tests/changement-type.test.mjs) : « J3-03, décision 77 : sous le périssable de P, l'appétit de
type d'une cellule en demande tire, sur un tic, (0,5·m / (1 − perte·dt)) / tauTissu ; sans périssable, 0,5·m /
tauTissu ». Une cellule seule qui demande l'organe, sans croissance (cible = 0), chantier vide ; après un transport, le
terme d'épaississement du nutriment P (`travail.dT`, le dernier nutriment résolu) contre le calcul, à 1e-12, avec et sans
périssable. Il passe sur j3. Sous la mutation « perteK au lieu de perte·dt » à l'appel de l'appétit (transport.js,
`fPerte === null ? perteK : …`), dans une copie jetable : échec, « perte 0.0174 : appétit de type 0.05088540606554041
contre 0.050087151643860316 » (1,6 % de trop, l'écart que contre-c1c disait).

### 13.6 Au directeur

1. **La gaine (décision 77)** : aucun candidat ne tient les quatre jugements (§ 13.3) ; (1) et (2) sont incompatibles
   pour toute règle D > max(25 ; Dmax/x). Le plus proche est (ii) (un écart d'une cellule à deux échantillons sur 9 de la
   bande, de 0,1 à 1,3 point sous 10 % à trois échantillons sur 10 d'Éveil ; mais 5 à 6 sur 8 sur 3 000 tics) ; (i)
   tient (2), (3) et (4) et manque (1) de 2 à 3 cellules. Propositions, à trancher :
   - **A** (proposée) : adopter (i), D > max(25 ; Dmax/4) sans |Qm|, et lire le jugement (1) autrement : la bande est
     une chaîne où chaque arête porte tout le débit, il est juste qu'elle soit gaine presque entière ; (1) se jugerait
     sur un petit corps nourri à deux dimensions, à dessiner (non mesuré : aucune des scènes du § 12.5 n'en est un, le
     disque se réduit à ses 13 cellules sur le gisement, toutes gaines sous chaque règle sauf (iii)). (i) tient déjà
     (2), (3) et (4) ; J3-04 point 4 inchangé (20 essais sur 20 dans la copie de (i)).
   - **B** : adopter (ii) avec les jugements relâchés, (1) « au plus 6 sur 8 » et (2) « au moins 8 % ».
   - **C** : garder la règle de C1b (|Qm| > 0,1 ou D > 25 ; bande 8 sur 8, Éveil 35 à 82 %) et fermer C1 sur elle.
   Pour A ou B, l'essai d'abord : la plaque D = 30 reste gaine ; un corps aux conductances égales (D = 1) ne l'est pas ;
   la bande (ou la scène choisie) et le seuil relatif lus à une cellule près ; puis la règle (tissu.js, Dmax par
   organisme au passage, sans allocation) et modele.md.
2. **Lecture du § 12.6 corrigée** (§ 13.4) : la bande nourrie n'a pas de grenier sans montage, même sans gaine ; le point
   5 du § 12.10 (« à remesurer avec (d) ») n'a plus d'objet. Proposition : le grenier sans montage reste jugé sur le
   disque nourri (essai de 73 e), aucun changement.
3. **Le lot C1 n'est pas fermé** : J3-01, J3-02 et J3-03 sont tenus par leurs essais (§ 3, 4, 10.2, 12.2 ; et 13.5 pour
   la grandeur de l'appétit) ; J3-04 est tenu à la lettre de la règle de C1b (points 1 à 6, § 12.9), mais la gaine de
   la décision 73 (d), refondue par la décision 77, n'est pas tranchée. C1 se ferme avec la décision sur la gaine (une
   tâche courte : un essai, la règle, la remesure).

*Tranché par la décision 80 du J3 (12/12) : la proposition A, avec un jugement (1') sur un petit corps nourri à deux
dimensions ; mesuré et adopté par la tâche C1e (§ 14), qui ferme le lot C1.*

### 13.7 Écarts

1. **Deux outils commis dans la tâche** (tools/sondes/gaine.mjs et gaine-candidat.mjs), chacun après son essai de fumée
   vu en échec (826727f puis f2cb971 ; 20f2b75 puis 1011270) ; aucune règle du jeu ne change.
2. **L'essai de l'appétit n'a pas de code** : il garde une règle déjà écrite (a6af18d). Il a été vu échouer sous sa
   mutation, dans une copie jetable (§ 13.5), pas avant un code.
3. **Mutations des outils** (copies des fichiers, rendues ensuite) : sonde, seuils de c1 et c2 permutés (« c2 ⊂ c1 »),
   c3 compté hors des troncs (« c3 ⊂ (D > 25) ∩ troncs »), une scène oubliée (la plaque) : prises, 1 échec chacune ;
   gaine-candidat, diviseur de (ii) écrit 4, |Qm| gardé : prises ; grenierT lu sur 7 cellules : prise. Le refus du dépôt
   ôté n'a pas été joué (il réécrirait src/ du dépôt même).
4. Le titre de l'essai du point 5 (« Q ≥ 0,5 ») n'est pas renommé ici : la décision 76 (d) le donne à la tâche T6.

### 13.8 Mesures (sous charge)

| Quoi | Valeur | Commande |
|---|---|---|
| Colonnes du § 12.5, rejouées par la sonde du dépôt | égales (diff vide) | `nice -n 19 node tools/sondes/gaine.mjs /home/user/plasmode-j3 tout`, comparée à la sonde de C1c |
| Les trois candidats, six scènes | tableaux du § 13.3 | `node tools/sondes/gaine-candidat.mjs <copie> i|ii|iii`, puis `nice -n 19 node tools/sondes/gaine.mjs <copie> tout` |
| (3) et (4) dans chaque copie | (i) 20/20, (ii) 20/20, (iii) 19/20 | `nice -n 19 node --test --test-concurrency=1 tests/tissus-passifs.test.mjs` |
| Bande nourrie, 3 000 tics | 0 grenier sous les quatre règles ; grenierT 1 450 et 1 550 aux bouts | `nice -n 19 node tools/sondes/gaine.mjs <dépôt ou copie> bande` |
| Seuils hors décision Dmax/2,5 et Dmax/3 | bande 5 à 6 ; Éveil 10,9 à 27,9 % et 11,6 à 33,3 % | `… tout --diviseur=2.5`, `--diviseur=3` |
| Appétit de type sous sa mutation | 0,050885 contre 0,050087 | essai de 826727f dans une copie mutée |

### 13.9 Vérifications finales (à 1011270, avant le commit de ce rapport)

- `nice -n 19 npm test` (sous charge, 723 s) : 1 652 essais, 1 646 passent, 6 échouent, les six de la dette nommés :
  coupe de tronc contournée (350), vraie boucle (351), exploration clairsemée (448), les deux famines du tiers lointain
  (450, 451) et « trésor : à deux nutriments … base de non-régression prise à 05807ab » (1561). Aucun essai
  d'allocation R2 n'a échoué, aucun n'a donc été rejoué seul.
- `nice -n 19 npm run verifier` : code 0 (« vérification : 192 fichiers, syntaxe correcte »).
- `node tools/verif-j3.mjs --taches` : ok, aucune violation ; attentes : P0-2 (sans commit sur j3) et C1-7 (sa
  contre-épreuve).
- `git diff 0ebaaa5..HEAD --stat -- src` : vide.

## 14. Cinquième partie (C1e) : décisions 80 et 81 (b, c) ; le lot C1 fermé

Tâche C1-8 du registre, sur `j3`, partie de e918a6e (la seconde contre-épreuve de I1). Cadre : décision 80 du § 0.13 du
cahier (la gaine fermée par règle fixe : le jugement (1') refait sur un disque de rayon 3 posé sur un gisement de rayon 1,
nourri 1 200 tics sans montage ; si le candidat (i) le tient, (i) est adopté, sinon la règle de C1b est gardée ; le lot C1
se ferme dans les deux cas ; mineur m1 de contre-c1d), décision 81 (b) (sondes de C1b) et (c) (errata du § 12.11),
décision 83 (ordre : C1e, puis I1b). Toutes les durées sont prises **sous charge** (4 cœurs partagés, `nice -n 19`) et ne
font pas verdict. Aucun run de CI : tout le travail est local.

**Verdict : le candidat (i) tient le jugement (1') (5 gaines sur 21 cellules aux tics 599, 899 et 1 199). La règle de la
gaine est désormais D > max(25 ; Dmax/4), sans la condition |Qm[S]| > 0,1, Dmax lu par organisme au passage. Le lot C1
est fermé : J3-01 à J3-04 sont passés au registre des critères.**

### 14.1 Commits

| Commit | Genre | Contenu |
|---|---|---|
| 677a851 | essais | fumée de `tools/sondes/gaine.mjs disque3` ; gaines réelles des copies de `gaine-candidat.mjs` (m1 de contre-c1d) ; fumée de `tools/sondes/tissus-c1b.mjs`. Vus en échec : 2 sur 3 (disque3 : code 2 au lieu de 0 ; « Cannot find module …/tools/sondes/tissus-c1b.mjs ») ; l'essai m1 passe sur l'outil commis (garde) et échoue sous ses deux mutations (§ 14.5) |
| c1a4b50 | outil | le mode `disque3` de la sonde de la gaine ; `tools/sondes/tissus-c1b.mjs` (sondes de C1b versées) |
| 46eff3c | essais | six essais de la décision 80 (tests/tissus-passifs.test.mjs). Vus en échec sur c1a4b50 : 3 sur 6 (« types 6,6,6,6,6,6,6,6,6 » pour le terme en Qm et pour le seuil relatif ; le retour d'une gaine) ; les trois autres gardent ce que la règle doit tenir (plancher de 25, Dmax par organisme, jugement (1')) |
| 5427567 | code | la règle (i) : tissu.js, parametres.js, modele.md ; `gaine-candidat.mjs` reconnaît la base de la décision 80 |
| 2ea1096 | essai | après le code (écart 1, § 14.7) : le seuil relatif est Dmax/4 et non Dmax/2 |
| (ce commit) | rapport | ce § 14 et les errata des § 10.5, 12.6, 12.10, 12.11 et 13.6 ; le registre des tâches (ligne C1-8 ; hash de la seconde contre-épreuve de I1 reporté : e918a6e) ; le registre des critères (J3-01 à J3-04) ; le budget |

### 14.2 Le jugement (1') : la scène et sa mesure

Scène (décision 80), dessinée dans la sonde de la gaine (`disque3`) et dans l'essai du jugement : un monde de 30 × 30 sans
murs, K = 2, acte II ; un disque de rayon 3 centré en (15, 15) (29 cellules, m = 1, stocks à 1, sans périssable ni
exploratrice, cœur au centre) ; un gisement de S et de P de rayon 1 au centre (5 cellules, 200 par cellule, richesse
1,5, odorat 0) ; 1 200 tics sans aucune étape d'essai. Échantillon tous les 100 tics (état après le tic 99, 199…).

`nice -n 19 node tools/sondes/gaine.mjs <dépôt> disque3`, à c1a4b50 (règle de C1b) et dans une copie jetable de c1a4b50
réécrite par `node tools/sondes/gaine-candidat.mjs <copie> i` (candidat (i)) :

| Tic | 99 | 199 | 299 | 399 | 499 | **599** | 699 | 799 | **899** | 999 | 1 099 | **1 199** |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Cellules | 29 | 29 | 21 | 21 | 21 | **21** | 21 | 21 | **21** | 21 | 21 | **21** |
| Dmax | 11,4 | 52,6 | 58,7 | 66,8 | 70,6 | 55,9 | 51,6 | 62,3 | 52,8 | 66,2 | 63,9 | 40,4 |
| Gaines, candidat (i) | 0 | 5 | 5 | 5 | 5 | **5** | 5 | 5 | **5** | 5 | 5 | **5** |
| Gaines, règle de C1b | 0 | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 5 |
| Greniers | 0 | 0 | 0 | 0 | 0 | 12 | 12 | 12 | 12 | 12 | 12 | 12 |

Les deux sorties sont égales, colonne pour colonne. Ligne du jugement, dans les deux : « jugement (1') : tic 599 : 5/21 ;
tic 899 : 5/21 ; tic 1199 : 5/21 : tenu » (au plus 10,5 cellules sur 21 exigées) ; de même avec `--sans-structures`.
**(1') est tenu par (i)** : la décision 80 adopte (i). Le disque perd 8 de ses 29 cellules entre les tics 199 et 299 et
garde ensuite 21 cellules ; 12 d'entre elles deviennent grenier au passage du tic 599, sans montage.

Errata du 12/12/2026 (décision 84 b du J3, tâche E1b ; m4 de contre-c1e) : la branche « c1b » de
tools/sondes/gaine-candidat.mjs est retirée de l'outil ; la colonne « Gaines, candidat (i) » se rejoue avec l'outil de
d78e196 (`git show d78e196:tools/sondes/gaine-candidat.mjs > <fichier>`, puis `node <fichier> <copie de c1a4b50> i`) ;
l'outil de la tête refuse une copie à la règle de C1b (code 1).

### 14.3 La règle (i) écrite

- **tissu.js, `tissusPassifs`** : dans la boucle de chaque organisme, `qGaine[i]` reçoit d'abord le plus fort D des
  arêtes de la cellule vers ses voisines de l'organisme, et `dmax` le plus fort de l'organisme ; à la fin de la boucle,
  `qGaine` est divisé, sur la même liste, par max(`dGaine` ; dmax/`diviseurGaine`) = max(25 ; Dmax/4). Le terme en
  |Qm[S]| est ôté. Aucun tableau neuf (un scalaire par organisme, le tableau de travail `qGaine` existant) ; Dmax est
  remis à 0 pour chaque organisme. L'entrée (q > 1 et qualité des voisines ≥ 0,2), les priorités et le retour (plus
  aucune arête au seuil) ne changent pas.
- **parametres.js, `TISSUS_PASSIFS`** : `qmGaine` (0,1) ôté, `diviseurGaine` (4) ajouté ; `dGaine` (25) garde son sens
  de plancher.
- **modele.md** : le paragraphe des tissus passifs dit la gaine de la décision 80.
- **Équivalence avec la copie mesurée par C1d** : `nice -n 19 node tools/sondes/gaine.mjs <r> tout --sans-structures` et
  `… bande`, sur j3 à 2ea1096 et sur une copie de e918a6e réécrite en (i) par l'outil : `diff` vide pour les deux
  (toutes les colonnes). Le tableau du § 13.3, colonne (i), est donc celui de la règle du dépôt : bande nourrie 6 à 7
  gaines sur 8 (sur 3 000 tics : 6 à 10 échantillons, 7 à 20 ; 0 grenier), front d'une colonne 0 à 5, front adossé 5 à 8,
  plaque 4 à 7, disque de rayon 5 : 13 ; Éveil 18,3 à 46,7 % des cellules au critère. Les jugements (2), (3) et (4) de la
  décision 77 restent ceux du § 13.3 ; (3) et (4) sont tenus par la suite des essais de J3-04 (27 sur 27, § 14.9).
- **Essais de la décision 80** (tests/tissus-passifs.test.mjs, plaques 3 × 3 closes, un passage appelé à la main) :
  |Qm[S]| = 0,5 à D = 1 ne fait plus gaine ; une arête à 200 parmi des arêtes à 30 : gaine aux deux bouts seulement ;
  plancher de 25 (D = 1 partout : aucune gaine, D = 30 partout : 9) ; deux plaques au même passage, l'une à 200, l'autre à
  22 sauf une arête à 40 : 9 et 2 gaines, dans les deux ordres des organismes ; une gaine dont plus aucune arête ne passe le
  seuil relatif revient à l'ordinaire ; le jugement (1') sur le disque, matière exacte par k à chaque tic ; et, après le
  code (2ea1096), une arête à 60 entre Dmax/4 et Dmax/2 fait gaine.

Mutations de la règle, une à la fois dans une copie jetable de 5427567 avec les essais de 2ea1096 (`muts-regle.py`,
scratchpad ; `nice -n 19 node --test --test-concurrency=1 tests/tissus-passifs.test.mjs`, 27 essais) :

| Mutation | Échecs |
|---|---|
| aucune | 0 |
| le terme en Qm remis (une arête à \|Qm[S]\| > 0,1 fait gaine) | 1 (« \|Qm[S]\| > 0,1 ne fait plus gaine ») |
| Dmax un pour tous les organismes d'un passage (non remis à 0 par organisme) | 1 (« Dmax se lit par organisme ») |
| seuil min(25 ; Dmax/4) au lieu de max | 14 |
| Dmax/2 au lieu de Dmax/4 | 1 (l'essai de 2ea1096 ; **survivait** aux 26 essais d'avant) |
| q non divisé par le seuil | 6 |
| plancher de 25 ôté (seuil Dmax/4 seul) | 11 |

### 14.4 Les sondes de C1b versées (décision 81 b)

Les cinq sondes que le § 10.5 cite au scratchpad ont été retrouvées (dossier `c1b` du scratchpad de la session :
mesures-j304.mjs, grenier.mjs, grenier2.mjs, blocage.mjs et blocage2.mjs ; la décision 81 b en nomme quatre, blocage.mjs
est cité au même tableau). Elles sont versées en un outil, `tools/sondes/tissus-c1b.mjs <dépôt> j304|grenier|grenier2|
blocage|blocage2|tout [--json]`, mêmes scènes, mêmes tics, mêmes lignes ; seul le dépôt lu devient un argument (grenier.mjs
et grenier2.mjs lisaient un chemin écrit en dur). Sur une copie de 6504be4 (le code de C1b), les sorties de l'outil et
des sondes d'origine (leur chemin remplacé par l'argument) sont égales ligne à ligne, pour les cinq (`diff` vide), et
redonnent le § 10.5 : demande au tic 179, cuirasses au tic 310 ; Q de 0,217 à 0,260 et aucune cuirasse pour 2, 3 et 5
colonnes ; première gaine au tic 39, 8 gaines sur 8 au tic 300, D max 424,5, usage min 0,349 ; organes aux tics 134 et
142 sans périssable, aucun avec, chantier / manque 0,998267 ; bande hors gisement à 5 cellules au tic 809, usage au plus
0,185.

Rejouées à 2ea1096 (`nice -n 19 node tools/sondes/tissus-c1b.mjs`, 0,8 s), elles diffèrent de 6504be4 en trois points,
chacun par une décision : les fronts de 2, 3 et 5 colonnes ont leurs 6 cuirasses (décision 73 b, Q ≥ 0,2) ; la bande
nourrie a 6 gaines sur 8 au tic 300 au lieu de 8 (décision 80 ; 8 encore à e918a6e) ; sous le périssable, les organes
viennent aux tics 150 à 162 et le chantier / manque vaut 0 au tic 1 000 (décision 73 a). grenier et grenier2 sont égales.

### 14.5 Le mineur m1 de contre-c1d

Essai neuf (677a851) : sur une copie de src/ réécrite par l'outil pour (i) et pour (ii), `tissusPassifs` est appelé une
fois sur deux plaques de deux organismes (l'une à D = 200 partout, l'autre à D = 22 sauf une arête à 40) ; attendu
[9, 2] gaines, et les deux bouts de l'arête à 40. Sous les deux mutations de l'outil que contre-c1d disait survivre,
jouées dans le dépôt puis rendues (`git checkout`) : branches du seuil permutées (D > min(25 ; Dmax/x)) : [9, 9] ; Dmax
déclaré au niveau du module de la copie : [9, 0] ; prises toutes deux. Après 5427567, l'outil reconnaît deux textes de
départ (champ `base` : « c1b » pour e918a6e et d'avant, « 80 » pour la règle adoptée) ; la mutation des branches
permutées, appliquée aux deux gabarits, est encore prise ([9, 9]). Sur la base « 80 », Dmax est lu par tissu.js même, et
sa mutation est celle de la règle (§ 14.3).

### 14.6 Errata (décisions 80 et 81 c)

Écrits sous les paragraphes visés, datés : § 10.5 (sondes de C1b au dépôt) ; § 12.6 (la phrase sur la bande et la gaine,
fausse) ; § 12.10, point 5 (sans objet) ; § 12.11 (les deux dérives) ; § 13.6 (tranché par la décision 80). Les dérives du
§ 12.11, par les sondes du dépôt rejouées sur chacun des 12 commits de src/ de a6af18d à 2573dfe (copie jetable,
`paiement-p.mjs <copie> front --json` et `grenier.mjs <copie> scenes --json`) :

| Commit | Cuirasses du front (périssable) | Disque de rayon 5, compteur hors absorption au plus | Greniers réels du disque |
|---|---|---|---|
| a6af18d (C1c, a) | 328 **329** 327 326 325 325 | **2 260** | — |
| 8284c54 (C1c, b : Q ≥ 0,2) | 328 **328** 327 326 325 325 | 2 260 | — |
| d7398f9 (C1c, c) | 328 328 … | 2 260 | 0 |
| 74bb5cc (C1c, e : grenier hors absorption) | 328 328 … | **2 230** | 4, le premier au tic 2 649 |
| 6b3e9b1 à 2573dfe (C2, T6 : 8 commits) | 328 328 … | 2 230 | 4 (à e918a6e et 2ea1096 aussi) |

### 14.7 Écarts

1. **Un essai après son code** (2ea1096) : la mutation « Dmax/2 » survivait aux six essais de 46eff3c (aucune de leurs
   arêtes ne tombait entre Dmax/4 et Dmax/2) ; l'essai neuf passe sur 5427567 et la prend (1 échec sur 27). verif-j3 ne
   le relève pas (la tâche a des essais seuls avant son code).
2. **Un outil changé dans le commit de code** (5427567, `gaine-candidat.mjs`) : sans ce changement, les essais de fumée
   de l'outil (celui de C1d et celui de m1, commis avant) échouaient sur le texte neuf de tissu.js ; ils passent après.
3. **`TISSUS_PASSIFS.qmGaine` ôté** : le paramètre n'était lu que par la condition que la décision 80 ôte ; aucun essai
   ne le lisait (`grep -rn qmGaine src tests tools` : plus que le commentaire de parametres.js qui dit son retrait).
4. **Une suite complète perdue** : lancée dans une copie jetable de (i) avant la règle, elle a été coupée à mi-course
   (la copie retirée par erreur pendant qu'elle tournait) ; ses 969 premiers essais (5 échecs, ceux de la dette) ne sont
   cités nulle part comme preuve.
5. Le titre de l'essai du point 4 (« une plaque dont les arêtes ont D > 25 devient gaine ») reste vrai sous la règle (Dmax
   = 30, seuil 25) et n'est pas renommé ; l'en-tête du fichier d'essais dit la règle de la décision 80.

### 14.8 Ce qui va au directeur (aucun retour n'est demandé pour fermer C1)

1. **(1') ne départage pas (i) de la règle de C1b sur cette scène** (5 sur 21 sous l'une et l'autre, § 14.2) : la
   décision ne demandait que (i) ; le départage reste celui du § 13.3 (bande nourrie 6 à 7 contre 8 ; Éveil 18 à 47 %
   contre 35 à 82 %). Pour mémoire, sans proposition.
2. **Le disque de rayon 3 fait 12 greniers au tic 599, sans montage**, sous les deux règles : une seconde preuve du
   grenier sans montage, plus petite et plus tôt que le disque de rayon 5 (4 au tic 2 649). Proposition : aucune (la
   décision 80 garde le disque de rayon 5 pour preuve) ; l'essai du jugement (1') ne le vérifie pas.
3. **La dette R2 (dette.md, « L'intermittent R2 d'allocation »)** nomme encore le lot C1 (« qui le diagnostique et le
   corrige ») ; le harnais de la décision 60 est au § 2, et l'intermittent reste admis par les règles de travail.
   Proposition : la ligne passe au lot qui la tiendra (C4, ou le contrôle final Z1), par décision ; non touchée ici.
4. **Le lot C1 est fermé** : J3-01 à J3-04 sont « passe » au registre des critères (criteres.json, puis criteres.md rendu
   par `node tools/verif-j3.mjs --criteres-md`), valeur et commit de 2ea1096 ; aucun run (règles déterministes, essais
   de `npm test`).

### 14.9 Mesures (sous charge)

| Quoi | Valeur | Commande |
|---|---|---|
| Jugement (1'), (i) et règle de C1b | 5/21 aux tics 599, 899 et 1 199 : tenu | `nice -n 19 node tools/sondes/gaine.mjs <dépôt ou copie> disque3` (copie : `node tools/sondes/gaine-candidat.mjs <copie> i`) |
| La règle contre la copie (i) de e918a6e | `diff` vide (tout, bande) | `nice -n 19 node tools/sondes/gaine.mjs <r> tout --sans-structures` et `… bande` |
| Essais de la décision 80, avant le code | 3 échecs sur 6 | `nice -n 19 node --test --test-concurrency=1 --test-name-pattern="décision 80" tests/tissus-passifs.test.mjs` (à 46eff3c) |
| Essais de J3-01 à J3-04 à 2ea1096 | 6/6, 13/13, 18/18, 27/27 | `nice -n 19 node --test --test-concurrency=1 tests/<fichier>.test.mjs` |
| Mutations de la règle | tableau du § 14.3 | `muts-regle.py` (scratchpad), copie jetable de 5427567 |
| Mutations de l'outil (m1) | [9, 9] et [9, 0] : prises | `mut-outil.py` (scratchpad), dans le dépôt puis rendu |
| Sondes de C1b, d'origine contre l'outil, sur 6504be4 | `diff` vide (5 sur 5) | `node tools/sondes/tissus-c1b.mjs <copie> <mode>` |
| Sondes de C1b à 2ea1096 | § 14.4 ; 0,8 s | `nice -n 19 node tools/sondes/tissus-c1b.mjs` |
| Dérives du § 12.11 | tableau du § 14.6 | `paiement-p.mjs <copie> front --json`, `grenier.mjs <copie> scenes --json` sur 12 commits |

### 14.10 Vérifications finales (sous charge)

- `nice -n 19 npm test` sur l'arbre de travail (code de 2ea1096, documents de ce rapport non encore commis) : 1 704
  essais, 1 698 passent, 6 échouent, les six de la dette nommée et eux seuls (coupe de tronc contournée, vraie boucle,
  exploration clairsemée, les deux famines du tiers lointain, « trésor : à deux nutriments … ») ; aucun échec R2.
  Durée : 11 min 48 s réelles, 33 min 33 s de processeur, sous charge (sans verdict de temps).
- `nice -n 19 npm run verifier` : code de sortie 0 (« vérification : 193 fichiers, syntaxe correcte »).
- `node tools/verif-j3.mjs --taches` : `ok` vrai ; attentes P0-2 (contre-épreuve à désigner) et C1-8 (aucune
  contre-épreuve inscrite : elle revient au directeur).
- `node tools/verif-j3.mjs --registre` : `ok` vrai, 114 critères (5 « passe », 4 « en cours », 105 « à faire »).
