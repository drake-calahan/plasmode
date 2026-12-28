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
12. **Pas du cœur bloqué** (contre-l1.md, m3 a) : un autre cœur sur la case suivante fait attendre le pas de
    `deplacerCoeur`, sans rien prendre au trésor ; le pas reprend quand la case se libère (essai b63c935, § 8). Le cahier
    ne dit rien de ce cas.
13. **Une annonce par ronde** (contre-l1.md, m3 b) : au niveau ≥ 2, le sel ou l'antibiotique **remplace** la lampe de la
    ronde ; le cahier numérote les interventions par niveau sans dire si la lampe s'y ajoute. Proposition : garder une
    seule annonce par ronde (une intervention par fin de ronde, comme au J2).
14. **Ligne « Autodigestion » des Pertes** (contre-l1.md, m2 ; partie 4 § 2.3 : « va au brûlé, sur une ligne
    « Autodigestion » des Pertes ») : L1 met la perte aux Pertes de l'organisme sans ligne propre (§ 4). Proposition : un
    cumul `autodigestion[k]`, compté dans `pertes`, posé par le lot qui écrit le bilan de l'acte II à l'écran (partie 5),
    après mesure de son effet sur les journaux du J2 (une clé de plus dans `org.etat.cumul`, comme le drapeau `depart`).
15. **Objectif `sortie` sans chemin** (§ 8, D1) : un cœur que les murs enferment n'a aucun chemin vers le dehors ;
    l'avancement vaut alors 0 et l'objectif reste en cours (défaite au tic `avant` s'il est donné). Le cahier ne fixe
    pas ce cas ; aucun lieu prévu ne le produit (les murs ne changent pas en partie).

## 7. Coût

Aucun run de CI ; aucune poussée vers `essais/**` ni `batteries/**` : 0 heure-cœur au plafond des runs. Travail local au
conteneur, estimé des durées des commandes × processus : voir `docs/v2/j3/batteries/budget.md`.

## 8. Corrections après contre-épreuve

Contre-épreuve : docs/v2/j3/contre-l1.md (69ca9f1), verdict **non tenu** : D1 majeur, mineurs m1 à m5. Chaque défaut a été
rejoué avant d'être traité. Méthode : l'essai d'abord, vu en échec, commis seul ; puis le code dans un autre commit. Toutes
les durées sont prises **sous charge** (4 cœurs partagés, `nice -n 19`).

| Défaut | Rejoué | Essai (commit) | Code (commit) | Issue |
|---|---|---|---|---|
| D1 (majeur) : `sortie` gagné sans sortir | oui | af0aed7 (vu en échec), faa57cb | 8ed1218 | corrigé ; J3-62 « en cours » jusqu'à sa seconde contre-épreuve |
| m1 : deux sels de suite sans essai | oui (C8 survit, 0 sur 11) | b63c935 | aucun (le code est juste) | couvert ; S61f prise |
| m2 : Pertes de l'autodigestion sans essai | oui (C11 survit, 0 sur 11) | b63c935 | aucun | couvert ; S61g prise ; ligne « Autodigestion » au directeur (§ 6, point 14) |
| m3 : case occupée sans essai, deux choix non portés | oui (C4 survit, 0 sur 6) | b63c935 | aucun | couvert ; D83e prise ; choix au § 6, points 12 et 13 |
| m4 : essais refondus dans des commits de code | oui (`git show --stat`) | — | — | refusé : l'historique de `j3` ne se réécrit pas ; au directeur |
| m5 : bloc du J2 reconnu à la longueur de la vue | oui | — | — | refusé ici : à trancher au branchement du conteneur (partie 5) ; au directeur |

### 8.1 D1 : `sortie` se gagne par la position du cœur de départ

**Rejoué.** `nice -n 19 node <carnet>/contre-l1/sonde-sortie.mjs <dépôt>` (la sonde de la contre-épreuve, hors dépôt) à 69ca9f1 : « tic 0 : cœur de départ
(52, 52), d² = 0 (rayon² 400), issue {"etat":"gagne","tic":0,"cause":"objectif"} » ; avec `--sans-coupe`, « enCours ».

**Racine.** `longueurSortie` rendait 0 pour deux cas : le cœur hors du disque, et « aucun chemin » ; `evaluerActeII` lisait
`l === 0` comme une victoire. Le parcours passait par `ouverte()`, qui refuse d'entrer dans une case d'un organisme depuis
une case vide (monde.js, l. 214 à 217) : la case vidée en travers du couloir, la branche au-delà restée au joueur fermait
le chemin. Le cahier (partie 4 § 2.4) sépare les deux : la victoire est « la cellule du cœur de départ hors du disque
(dx² + dy² > rayon²) » ; l'avancement est 1 − L/L0, « L étant la longueur du plus court chemin à pied, entre les murs ».

**Essai** (af0aed7, `tests/objectifs-acte2.test.mjs`, rien d'ôté) : une salle et un couloir d'une case sur la maille
d'Éveil à l'acte II ; (a) le corps étiré dans le couloir, une case vidée en (64, 52), la branche au-delà au joueur :
`sortie` reste en cours et l'avancement ne change pas ; (b) des cellules détachées du joueur en travers du couloir ; (c) un
mur en travers du couloir : jamais gagné, perdu au tic `avant` ; (d) d² = rayon² dedans, d² > rayon² dehors. Vu en échec :
« coupe en travers du couloir, cœur en (52, 52) : {"etat":"gagne","tic":20,"cause":"objectif"} 'gagne' !== 'enCours' ».
Essai de plus (faa57cb) : le cœur posé en (62, 52), L = 11 pour L0 = 21, une case vidée devant lui ne change pas
l'avancement (il vise un parcours que les cases d'un organisme barrent, mutation O62g).

**Code** (8ed1218, `src/logique/lieux/objectifs-acte2.js`) : la victoire se lit sur `horsDisque(cellule du cœur de
départ)` ; `longueurSortie` suit les pas que seul un mur ferme (une diagonale l'est si l'une de ses deux cellules de coin
est un mur, comme dans `ouverte()` pour les murs, et comme le « BFS sur la grille, 8 voisines, diagonale fermée » de
l'automate du Dédale, § 3.5) ; elle rend −1 sans chemin, ce qui n'avance rien et ne gagne jamais (§ 6, point 15). L0 se
calcule de même à l'entrée du lieu : un organisme (le joueur ou une rivale) ne le change plus.

**Après.** La sonde de la contre-épreuve rend « enCours » aux tics 0 à 30 avec la coupe. `tests/objectifs-acte2.test.mjs` :
10 sur 10 ; avec `lieux-acte2`, `deplacer-coeur` et `objectifs` : 47 sur 47 (avant faa57cb).

### 8.2 m1 à m3 : trois essais neufs

Le code était juste (la contre-épreuve le montrait par sonde) ; il manquait les essais. Essais seuls, b63c935, rien d'ôté :

- `tests/laborantin-acte2.test.mjs` (m1) : deux interventions 2 de suite, la seconde sur la colonie (G5), disques
  recoupés ; à la fin de la première, le disque de la seconde seul reste posé, le sel du lieu intact ; puis le second
  disque est retiré ; matière exacte à chaque tic ;
- `tests/sel-habituation.test.mjs` (m2) : la perte d'autodigestion entre à `cumul.pertes`, et à `cumul.pertesDelie` pour
  une cellule déliée seulement ;
- `tests/deplacer-coeur.test.mjs` (m3) : un pas bloqué par un autre cœur sur chaque case suivante attend sans rien prendre
  au trésor, au brûlé ni aux Pertes ; la case libérée, il reprend pour 2 S.

Vus en échec sous les mutations qui survivaient, dans une copie jetable de 8ed1218, une à la fois : C8 (repose ôtée de
`retirerSelPose`) 1 échec sur 13 ; C11 (perte hors de `cu.pertes`) 1 sur 13 ; C4 (prix pris avant la case occupée) 1 sur
7. Avec les essais d'avant, les trois survivaient (0 sur 11, 0 sur 11, 0 sur 6) : la reproduction de la contre-épreuve se
retrouve.

### 8.3 La sonde des mutations

`tools/sondes/mutations-l1.mjs` porte cinq mutations de plus (ee9cef7 ; fumée refondue d'abord, faa57cb, vue en échec sur
la liste des identifiants, forme d'avant citée) : S61f (C8), S61g (C11), O62f (sortie : un chemin introuvable lu comme une
victoire), O62g (sortie : L par `ouverte()`), D83e (C4). Passe entière dans une copie jetable de faa57cb
(`nice -n 19 node tools/sondes/mutations-l1.mjs <copie>`, 1 min 12 sous charge) : **19 sur 19 prises**.

| Id | Échecs | Id | Échecs | Id | Échecs |
|---|---|---|---|---|---|
| S61a | 1 sur 13 | O62a | 2 sur 10 | D83a | 1 sur 7 |
| S61b | 1 sur 13 | O62b | 1 sur 10 | D83b | 1 sur 7 |
| S61c | 1 sur 13 | O62c | 1 sur 10 | D83c | 2 sur 7 |
| S61d | 2 sur 13 | O62d | 2 sur 10 | D83d | 1 sur 7 |
| S61e | 2 sur 13 | O62e | 1 sur 10 | D83e | 1 sur 7 |
| S61f | 1 sur 13 | O62f | 1 sur 10 | | |
| S61g | 1 sur 13 | O62g | 1 sur 10 | | |

### 8.4 Refusés, et pourquoi

- **m4** (refontes d'essais dans 1a9b119, ed1f04e et 98a4651) : rejoué, `git show --stat` le montre. C'est un écart à la
  méthode (partie 5 § 8.1 : « une tâche tient en un commit ou en peu de commits sur `j3`, test d'abord »), mais il est
  dans l'historique : le corriger demanderait de réécrire `j3`, ce que la règle de travail interdit (jamais de poussée
  forcée sur `j3`). Les formes d'avant sont citées, et la contre-épreuve n'a rien trouvé d'affaibli. Toutes les
  modifications d'essais de ces corrections sont dans des commits d'essais seuls (af0aed7, b63c935, faa57cb). Au
  directeur : l'inscrire, comme la violation permanente de P0 (décision 69 f), si le registre des tâches doit l'excuser.
- **m5** (bloc du J2 reconnu à la longueur de la vue) : rejoué (`sonde-bloc.mjs` : la vue de 58 octets est relue ; celle
  de 74 octets lève « version 0 du bloc de l'acte II (1) »). Le bloc du J2 n'a pas d'octet de version (octet 0 : le rang ;
  1 à 4 : la graine, `ecrireBlocCampagne`) : lu seul, rien ne le distingue d'un bloc de l'acte II suivi d'autre chose. Seul
  le conteneur peut dire quel bloc il porte, et le branchement est le contrat avec la partie 5 (partie 4 § 4 : « le bloc
  de sauvegarde, qui passe au-delà de 58 octets »), non fait par L1 (§ 3). Proposition au directeur : la version du
  conteneur (PLSM) choisit le format, passé à `lireBlocCampagneII` par une option explicite, à la place de la longueur
  restante ; à écrire par le lot de la partie 5 qui branche le bloc. Sans effet aujourd'hui (bloc non branché).

### 8.5 Registres et mesures

- `docs/v2/j3/criteres.json`, rendu par `node tools/verif-j3.mjs --criteres-md` : J3-62 repasse à « en cours » (seconde
  contre-épreuve à faire) ; J3-61 et J3-83 restent « passe » (la contre-épreuve les tient), comptes d'essais et
  mutations mis à jour. `node tools/verif-j3.mjs --registre --cahier <cahier>` : ok, 114 critères (7 passe, 9 en cours,
  98 à faire).
- `docs/v2/j3/taches.md` : le hash de la contre-épreuve (69ca9f1) reporté ; la ligne de L1-1 porte les corrections.
  `node tools/verif-j3.mjs --taches` : ok, 0 violation ; attentes P0-2 et L1-1 (la seconde contre-épreuve de L1).
- `nice -n 19 npm test` à ee9cef7 (registres compris) : 1 812 essais, 1 806 réussis, 6 échecs, 0 annulé, 0 sauté, 0 todo
  (13 min 06 de mur, 38 min 06 de processeur, sous charge). Les six sont la dette nommée : coupe de tronc contournée et
  vraie boucle (n° 390 et 391), exploration clairsemée (500), les deux famines du tiers lointain (502 et 503), « trésor :
  à deux nutriments … base de non-régression prise à 05807ab » (1715). Aucun intermittent R2.
- `nice -n 19 npm run verifier` : code 0 ; « recalages : 0 lieu livré, 0 clé changée, toutes inscrites » ;
  « vérification : 199 fichiers, syntaxe correcte ». `tests/criteres-j3.test.mjs` et `tests/verif-j3.test.mjs` : 30 sur 30.
- Aucun run de CI ; aucune poussée vers `essais/**` ni `batteries/**`.

Au directeur, après ces corrections : la seconde contre-épreuve de J3-62 (D1), avant A1 ; les points 12 à 15 du § 6 ; m4
et m5 (§ 8.4).
