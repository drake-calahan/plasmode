# Lot L1 du J3 : chargeur, objectifs 7 à 12, sel et habituation, laborantin de l'acte II, `deplacerCoeur`, squelette de campagne, registre des recalages (§ 7.1, rang 7)

Partie 4 du cahier du J3, dans son ordre : J3-60 (chargeur), J3-61, J3-62, J3-83, J3-63 (squelette), J3-84. Aucun lieu de
l'acte II n'est livré par L1 (ils viennent avec L2 à L7) : chaque critère se joue sur des lieux ou des scènes fabriqués.
Méthode : l'essai d'abord, vu en échec (sortie gardée), commis seul ; le code dans un autre commit. Aucun run de CI, aucune
poussée vers `essais/**` ni `batteries/**`. Toutes les durées sont mesurées **sous charge** (4 cœurs partagés, `nice -n 19`).

## 1. Fait

| Critère | Essai (commit, vu en échec) | Code (commit) | Résultat |
|---|---|---|---|
| J3-60 (chargeur) | 5c81855, `tests/lieux-acte2.test.mjs` | bfe2596 : `charger.js` (`verifierLieu` exporté et étendu, `AMBITIONS_RESERVE`, `LENTILLES`, faits ≤ 23, objectif et variante vérifiés, observateur de l'acte II, champs en attente refusés au chargement, jetons d'une rivale), `intention.js` (`JETONS_ACTE_II` = 3), `campagne.js` (`LIEUX_ACTE_II`), `observateur.js` (`verifierInterventions`) | lieux-acte2 et voisins : 53 réussis, 0 échec ; observateur, campagne, regle-lieu, retenue-apercu : 41, 0 |
| J3-61 | 19c607f, `tests/sel-habituation.test.mjs` (points 1, 2, 3, 7), `tests/laborantin-acte2.test.mjs` (points 4 à 7) ; vu : 0 réussi, 11 échecs | 1a9b119 : `src/logique/sel.js` neuf (`SEL`, `installerSel`, `poserSelLieu`, `autodigerer`, `habituer`, `habMoyenne`) ; `regles.js` (autodigestion en fin d'`etapeLieu`, habituation en tête de `finDePouls`) ; `croissance.js` (une née prend le hab de sa mère) ; `observateur.js` (annonce et chute des interventions 2, sel, et 3, antibiotique ; `tauxPerteAntibiotique`) ; `charger.js` (point d'appel `tauxPerte` posé seulement avec un antibiotique ; sel du lieu) | 7/7 et 4/4 ; jeux voisins 192 réussis puis 12/12 sur trame-j2 refondu ; journaux-j2, determinisme, verif-lampe : 38, 0 (1 min 07) |
| J3-62 | 795c255, `tests/objectifs-acte2.test.mjs` ; vu : 8 échecs sur 8 | ed1f04e : `lieux/objectifs-acte2.js` neuf (stock, rive, sain, poles, sortie, revenu ; corps compté par parcours depuis les cœurs non provisoires) ; `objectifs.js` (crochets) ; `regle.js` (cause ≥ 4) ; `coeur.js` (`coeurDeDepart`, rang suivi) ; `trame-format.js` (causes 5 à 9, objectifs 7 à 12) | 8/8 ; jeux voisins 154 réussis, 0 échec (1 min 13) ; essai renforcé f96b157 (§ 2) |
| J3-83 | aabdafe, `tests/deplacer-coeur.test.mjs` ; vu : 5 échecs sur 6 ; boucle corrigée 788e224 (§ 4) | 75dd39d : `commandes.js` (notion connue à l'acte II, refus « cible invalide » hors du corps), `coeur.js` (`avancerDeplacements` au tic ≡ 9 avant la migration, `distanceDansCorps`, `PRIX_PAS_COEUR` = 2) | 6/6 ; commandes*, coeur*, etat, journaux-j2, lexique : 75 réussis, 1 échec (etat, § 4), puis 12/12 |
| J3-63 (squelette) | 7221ec1, `tests/campagne-acte2.test.mjs` (sept points, six lieux factices) ; vu : « does not provide an export named 'LIEUX_CAMPAGNE' » | 98a4651 : `campagne.js` (`LIEUX_CAMPAGNE`, porté de l'acte II, bloc de l'acte II `ecrireBlocCampagneII` / `lireBlocCampagneII`), `partie.js` (`appliquerRivales`) | 7/7 ; campagne, sauvegarde*, journaux-j2, page-j2, contact-campagnes-72, partie, pioche, lieux-acte2 : 96 réussis, 0 échec (2 min 34) |
| J3-84 | 12ba518, `tests/verifier-recalages.test.mjs` ; vu : « Cannot find module » | 8fc3ac9 : `tools/verifier-recalages.mjs`, `docs/v2/j3/recalages.md`, appel dans `tools/construire.mjs --verifier` | 5/5 ; `npm run verifier` : « recalages : 0 lieu livré, 0 clé changée, toutes inscrites » |
| Sonde | 3fbeada (fumée dans `tests/outils-diagnostic.test.mjs`) ; vu : « Cannot find module » | bfe7218 : `tools/sondes/mutations-l1.mjs` (décisions 78 f et 86 j) | fumée 1/1 |

Détails par critère :

- **J3-61.** Autodigestion sur le sel (acte ≥ 2) : f = 0,005 (1 − hab) par tic ; m, et l'écart de mt, perdent la fraction f ; la
  perte (composition · dm + écart) va au brûlé et aux Pertes de l'organisme (Pertes du délié pour une cellule déliée) ; φ est
  remis à l'échelle pour garder le stock. Habituation en fin de pouls : +0,1 sur sel (plafond 1), −0,02 hors sel (plancher
  0). Laborantin : niveau ≥ 2, l'intervention 2 pose le sel (rayon 12, 1 800 tics) sur le gisement le plus extrait de la
  ronde ; niveau 3, l'intervention 3 (antibiotique, rayon 20, perte × 3) sur la colonie non stérile la plus extraite, et le
  sel s'il n'y a pas de colonie ; à la chute de l'antibiotique, la moitié de la réserve de chaque cellule de la colonie va au
  brûlé. Le sel a deux bits : 1 sel du lieu, 2 sel posé, effacé seul à la fin de l'intervention.
- **J3-62.** Les six types, leur avancement (millièmes, ≤ 999), leurs causes de perte (5 stockInsuffisant, 6
  colonieSousSeuil, 7 fievreAuCoeur, 8 coeurDepartMort, 9 revenuEffondre). Le compteur de suite de rive et poles revient à
  0 dès qu'une évaluation manque. Revenu : R par ronde, comparé en millièmes entiers au plus grand de la ronde de référence
  et du plancher.
- **J3-83.** Un pas par seconde (tic ≡ 9), vers une voisine à distance − 1 dans le corps (plus court chemin), 2 S pris au
  trésor et brûlés (Pertes) ; sous 2 S le pas attend ; fin à la cible, ou si la cible sort du corps ; un autre cœur sur la
  case suivante fait attendre ; `coeurDeplace { cause: 'commande' }`. La migration de faim attend la fin du déplacement.
  Point 8 : sur un dédale fabriqué de 64 × 16, sans `deplacerCoeur`, le cœur de départ reste du côté de la coupe, graines 1
  à 20. Point 9 : le rang du cœur de départ (`org.etatJ2.coeurDepart`) entre dans l'instantané.
- **J3-63 (squelette).** Ordre des 10 lieux (rangs 0 à 9), graine du lieu inchangée ; après L'étau, plus de lieu ; sans les
  données de Carmin, la campagne du J2 finit à La lampe, comme au J2. Porté de l'acte II, écrit à la fin d'un lieu de
  l'acte II : `rivales { 2, 3, 4 }` (Humeur bornée à [−5 ; +5], 0 pour une dévorée ou fusionnée ; null jamais rencontrée),
  `azur` qui suit `rivales[2]`, `lampeEvitee`, `fievre`, `marquesDepuisPioche`, `habSel` (`habMoyenne`, Float32). À
  l'entrée d'un lieu de l'acte II, chaque rivale reçoit sort et Humeur par sa souche. Bloc de l'acte II : le bloc du J2 (58
  octets), puis 14 octets (version 1 ; trois rivales, sort et Humeur, 255 jamais rencontrée ; lampeEvitee ; fievre ;
  marquesDepuisPioche ; habSel Float32) ; un bloc du J2 se relit (Azur rencontrée dès le rang 3).
- **J3-84.** Pour chaque lieu du tableau « Livraisons » du registre, les clés du JSON changées depuis le commit de
  livraison (`git show`, arbre de travail compris ; ajoutées et ôtées comprises) ont chacune leur ligne, chaque colonne
  remplie ; un levier marqué « directeur » cite « décision N » ; un commit introuvable est une erreur.

## 2. Mutations

`tools/sondes/mutations-l1.mjs`, dans une copie jetable (`git worktree add --detach`) de 3fbeada (le code de bfe7218, sans le script, joué depuis le dépôt), une à la fois
(`nice -n 19 node tools/sondes/mutations-l1.mjs <copie> --json`, 53 s sous charge) :

| Id | Mutation (ligne « Mutations » du cahier) | Échecs | Verdict |
|---|---|---|---|
| S61a | J3-61 (a) hab non hérité | 1 sur 11 | prise |
| S61b | J3-61 (b) autodigestion rendue au stock (provision de la cellule) | 1 sur 11 | prise |
| S61c | J3-61 (c) habituation à chaque tic | 1 sur 11 | prise |
| S61d | J3-61 (d) antibiotique sur le gisement le plus extrait | 2 sur 11 | prise |
| S61e | J3-61 (e) sel du lieu effacé à la fin de l'intervention | 1 sur 11 | prise |
| O62a | J3-62 (a) compter le corps délié | 2 sur 8 | prise |
| O62b | J3-62 (b) lire `coeurs[0]` au lieu du drapeau | 0 sur 8 à bfe7218 ; **1 sur 8** après l'essai renforcé f96b157 | survivait ; prise |
| O62c | J3-62 (c) oublier le plancher | 1 sur 8 | prise |
| O62d | J3-62 (d) ne pas remettre rive à 0 | 2 sur 8 | prise |
| O62e | J3-62 (e) compter un gisement de `exclus` | 1 sur 8 | prise |
| D83a | J3-83 (a) prix rendu au stock | 1 sur 6 | prise |
| D83b | J3-83 (b) pas fait sous 2 S | 1 sur 6 | prise |
| D83c | J3-83 (c) cible hors du corps acceptée | 2 sur 6 | prise |
| D83d | J3-83 (d) deux pas par seconde | 1 sur 6 | prise |

O62b survivait : l'essai ne posait jamais un cœur de départ autre que `coeurs[0]`. Essai renforcé, rien d'ôté (f96b157) :
un second cœur au rang 1, cœur de départ ; un drapeau à −1 avec `coeurs[0]` vivant. Rejoué (`--seules=O62a,…,O62e`) :
les cinq prises. Les mutations de J3-63 et J3-84 ne sont pas nommées par le cahier ; l'essai de J3-84 porte les siennes
(clé sans ligne, levier directeur sans décision, colonne vide, changement non commité, commit introuvable).

## 3. Non fait

- **Champs de trame 43 (`selHab`) et 44 (`objectifActe`)** : non écrits. Les champs 39 à 42 (parties 2 et 3) n'existent pas
  encore dans `trame-format.js` (la trame finit à 76·N + 14 964 octets ; la décision 85 d décale 39 à 45 de 384 octets, fin
  78·N + 17 412) : poser 43 et 44 avant eux figerait une disposition que leurs lots n'ont pas écrite. Au directeur (§ 6) ;
  l'écran (I2) attend ces champs.
- **Le bloc de l'acte II dans le conteneur de sauvegarde** (PLSM 2, `sauvegarde.js`, `enregistrement.js`, `page.js`,
  `principal.js`) : non branché. Le conteneur garde le bloc du J2 (58 octets, rang ≤ 4) ; une campagne de l'acte II n'y
  passe pas encore. C'est le contrat avec la partie 5 (§ 4 de la partie 4 : « le bloc de sauvegarde, qui passe au-delà de
  58 octets ») ; le bloc lui-même et sa relecture d'un bloc du J2 sont livrés (J3-63, point 7).
- **Portes `lampeEvitee` et `fievre`** : portées d'un lieu au suivant, jamais calculées. `lampeEvitee` (« plus de la moitié
  des cellules sorties de la zone annoncée à La lampe ») demande une règle d'instant que le cahier ne fixe pas, et l'écrire
  dans l'état du monde de La lampe changerait les journaux du J2 (J2-45) ; `fievre` attend La fièvre (L4). Le porté lit
  `monde.etat.lieu.lampeEvitee` et `monde.etat.lieu.fievre` quand un lot les écrit. Idem `marquesDepuisPioche` (lot E3).
- **Carte de fin d'acte II, pioches de l'acte II** : partie 5 et partie 3, hors L1.
- J3-63 avec les six lieux : L8.

## 4. Écarts

- **Cœur de départ hors du littéral du cœur.** Le cahier pose un drapeau `depart` sur le cœur. Ajouter une clé au littéral
  du cœur change l'empreinte et fait échouer les journaux du J2 (mesuré : 4 échecs dans `tests/journaux-j2.test.mjs`). Le
  rang est tenu dans `org.etatJ2.coeurDepart` (0 au départ, suivi quand un cœur quitte `coeurs[]`, −1 mort), à l'acte ≥ 2
  seulement ; neutre à l'acte I.
- **Configuration du laborantin de l'acte II** dans `monde.etatJ2.interventions` (clé neutre), pour garder l'empreinte de
  La lampe.
- **Autodigestion** : la perte entre aux Pertes, sans ligne « Autodigestion » propre au bilan.
- **Revenu** : lu du cumul `extraitGisement` de tout l'organisme, non du seul corps compté.
- **Sain** lit `monde.iota` s'il existe, 0 sinon (le champ du Phage, partie 2, n'est pas livré).
- **Essais refondus ou corrigés**, chacun avec sa forme d'avant citée (commentaire et message de commit) :
  `tests/trame-j2.test.mjs` et `tests/trame-format.test.mjs` (tables `GENRES_ANNONCE`, `CAUSES_PERTE`, `OBJECTIFS`
  étendues) ; `tests/sel-habituation.test.mjs` point 3 (fenêtre de 59 tics portée à 600 : aucune naissance en 59 tics dans
  la scène de référence) ; `tests/deplacer-coeur.test.mjs` point 8 (dedans x ≤ 9 devenu x < 30 : graine 1, tic 960, la
  migration mène le cœur dans le couloir de son propre corps) et boucle du point (3, 6, 7) (788e224 : la condition
  `actif === 1` sortait avant le premier `avancer`) ; `tests/campagne-acte2.test.mjs` avant 98a4651 (taille + 12 → + 14,
  rivales jamais rencontrées → null, ambitions des lieux factices sans rivale, Lichen attendu à 1).
- **Allocation du tic rattrapée** (c33fd06) : ed1f04e (J3-62) avait mis dans `tuerCoeur` une branche
  `if (e === 1) suivreDepart(…)`, que la fonction s'interdit (une branche prise seulement à une vraie mort la désoptimise à
  la première mort). `tests/tic.test.mjs` « allocations : sur 5 000 tics… » échouait dans `npm test` et rejoué seul deux
  fois (partie graine 1 : 314 440 puis 316 936 octets pour 180 événements, seuil 34 384) ; bissection dans une copie
  jetable : réussi à 1c92e09, bfe2596 et 1a9b119, échoue dès ed1f04e et à 75dd39d ; la ligne ôtée, réussi. La mise à jour
  du rang est écrite comme celle des lignes de merci, sans `if` ; l'essai réussit (3/3 avec ses voisins).
- **Oubli rattrapé** : 1a9b119 (J3-61) a ajouté les champs `sel` et `hab` sans étendre la liste des exclus de
  `tests/etat.test.mjs` ; l'essai « scène de tous les champs » a échoué de 1a9b119 à 1a322a4 (vu au jeu de régression de
  J3-83). Liste étendue de ces deux champs, rien d'autre (1a322a4).

## 5. Mesures (sous charge)

| Quoi | Valeur | Commande |
|---|---|---|
| Essais du lot | lieux-acte2, sel-habituation 7, laborantin-acte2 4, objectifs-acte2 8, deplacer-coeur 6, campagne-acte2 7, verifier-recalages 5 : tous réussis | `nice -n 19 node --test tests/<essai>.test.mjs` |
| Mutations | 14 sur 14 prises (O62b après f96b157) ; 53 s pour la passe entière | `nice -n 19 node tools/sondes/mutations-l1.mjs <copie> --json` |
| Régression campagne et sauvegardes | 96 réussis, 0 échec, 2 min 34 | `nice -n 19 node --test tests/campagne.test.mjs tests/sauvegarde*.test.mjs tests/journaux-j2.test.mjs tests/page-j2.test.mjs tests/contact-campagnes-72.test.mjs tests/partie.test.mjs tests/pioche.test.mjs tests/lieux-acte2.test.mjs` |
| `npm test` complet | 1 807 essais, 1 801 réussis, les 6 échecs de la dette seulement (13 min 19) | `nice -n 19 npm test` |
| `npm run verifier` | réussi, 199 fichiers ; registre des recalages : 0 lieu livré | `nice -n 19 npm run verifier` |

### 5.1 Suite complète

- Première passe, à f96b157 (`nice -n 19 npm test`, 12 min 44, 36 min 38 s de processeur, sous charge) : 1 807 essais,
  1 800 réussis, 7 échecs : les six de la dette (coupe de tronc contournée et vraie boucle, exploration clairsemée, les deux
  famines du tiers lointain, « trésor : à deux nutriments … base de non-régression prise à 05807ab ») et « allocations :
  sur 5 000 tics… » de `tests/tic.test.mjs` (314 536 octets pour 180 événements, seuil 34 384), qui n'est pas l'allocation
  R2 intermittente admise : rejoué seul deux fois, il échoue de même ; cause trouvée et corrigée (§ 4, c33fd06).
- Seconde passe, à c33fd06 (13 min 19, 38 min 38 s de processeur, sous charge) : 1 807 essais, 1 801 réussis, 6 échecs,
  les six de la dette seulement.
- `nice -n 19 npm run verifier` : « recalages : 0 lieu livré, 0 clé changée, toutes inscrites » ; « vérification : 199
  fichiers, syntaxe correcte ».
- Registres : `node tools/verif-j3.mjs --taches` « ok » (attente : contre-épreuve de L1-1 à inscrire) ;
  `tests/criteres-j3.test.mjs` et `tests/verif-j3.test.mjs` : 30 réussis, 0 échec après la mise à jour du registre des
  critères (J3-61, J3-62, J3-83 « passe » ; J3-60, J3-63, J3-84 « en cours »).

## 6. Au directeur

1. **Drapeau `depart`** tenu comme rang `org.etatJ2.coeurDepart` (§ 4) : à ratifier, ou à décider un drapeau sur le cœur
   avec le réenregistrement des journaux du J2.
2. **Champs de trame 43 et 44** : à placer après 39 à 42 (décision 85 d) ; proposition : le lot qui livre 39 à 42 (ou I2)
   les pose ; L1 fournit `habMoyenne` et `avancementActeII`.
3. **Codes `GENRES_ANNONCE`** 3 (sel) et 4 (antibiotique) : proposés, non écrits au cahier.
4. **Laborantin de l'acte II** (Choix) : cible lue à l'annonce dans l'accumulateur de ronde, centrée sur le centre déclaré du
   gisement ; niveau 3 sans colonie non stérile → sel ; antibiotique sur toute cellule du disque (tout organisme), par le
   point d'appel `tauxPerte` en P ; égalités au plus petit numéro.
5. **`abri: null`** du laborantin commun écrit sans la clé (le chargeur du J2 refuse null ; même lampe).
6. **Champs en attente** (`departSimule`, `lumiere`, `gue`, `phage`, `etendue`, `raids`) refusés au chargement avec le nom
   de leur lot, plutôt qu'ignorés.
7. **`deplacerCoeur`** : cible hors du corps refusée avec la raison 18 (« cible invalide »).
8. **Objectifs** : sain avec cœur de départ mort → cause 8 ; sortie manquée au tic `avant` → cause 4 (objectifManque) ;
   revenu sur tout l'organisme (§ 4) ; `estimerAvancement` des six types rend l'avancement présent (sans estimation de
   commande).
9. **Campagne** : rivale jamais rencontrée tenue `null` (sinon une rivale qui entre pour la première fois recevrait une
   Humeur 0 au lieu de celle de ses données) ; bloc de l'acte II proposé à la partie 5 (§ 1) ; la campagne du J2 finit à
   La lampe tant que les données de Carmin ne sont pas données ; sort d'une rivale dévorée selon la règle du J2 pour Azur
   (cellules à 0, touchée, un dévoré à porter).
10. **Registre des recalages** : la liste des lieux livrés et de leurs commits est tenue dans le registre (tableau
    « Livraisons »), qu'un lot de livraison remplit ; un levier « directeur » est reconnu au mot dans sa colonne.
11. `ambitions` et `objectifVariante` ne sont pas exigés à l'acte 2 par le chargeur (vérifiés s'ils sont donnés).

## 7. Coût

Aucun run de CI ; aucune poussée vers `essais/**` ni `batteries/**` : 0 heure-cœur au plafond des runs. Travail local au
conteneur, estimé des durées des commandes × processus : voir `docs/v2/j3/batteries/budget.md`.
