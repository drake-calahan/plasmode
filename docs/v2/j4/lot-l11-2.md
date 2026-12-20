# Lot L11, tâche 2 : Le noir en données et lancé seul (rapport)

Cahier du J4 : § 4.9.1 (fiche du Noir), § 4.3 (objectif 20 `revele`), § 3.13.1 (effets portés), § 3.18 (état porté type),
J4-17, J4-44, J4-45 ; décision 54 (c) pour la sonde. Branche `j4`, partie de d2dfbb4. Agent : agent du lot L11, tâche 2.

La tâche fait l'étape 2 du lot : les données, l'objectif 20 et le lancement seul, puis le relevé du corps sans joueur et
avec le scripté minimal. Le Scripté complet, la parade et la chronique recalée sont l'étape 3 ; l'Œil n'existe pas encore
(point 4 de L11-1b, non commencé), si bien que les calcites ne se révèlent pas, sauf par hasard au bord du corps.

## 1. Commits

| Commit | Contenu |
|---|---|
| c0ace75 | essai d'abord (décision 54 c) : fumée de tools/sondes/mutations-l11-1b.mjs étendue à M30 et M31 (tests/outils-diagnostic.test.mjs) |
| 9b02f96 | la sonde : M30 et M31 dans tools/sondes/mutations-l11-1b.mjs |
| f9b035a | essai d'abord : tests/j4-lieux.test.mjs (J4-44), tests/j4-objectifs.test.mjs (J4-45, type 20), tests/j4-lieu-seul.test.mjs (J4-17 volet 2, volet 1 c, effets portés) ; 14 essais, 0 passe (noir.json, notions-actes34.json, objectifs-actes34.js, campagne-actes34.js absents) |
| b7343c7 | essai corrigé avant le code : la scène de J4-45 révélait ses flocons au chargement (vue par défaut) ; forme d'avant citée au commit : sans `vue`, flocons en (32, 20), (8, 20), (20, 32) ; forme neuve : `vue: 3`, flocons à 14 cellules du départ |
| d4ead71 | le code (15 fichiers, +549 −13 ; § 2) |
| le commit « v2 : L11-2, relevé du Noir, rapport et registre » | docs/v2/j4/verif-noir-l11-2-sans.jsonl, docs/v2/j4/verif-noir-l11-2-min.jsonl, ce rapport, la ligne du registre |

## 2. Fait

1. **Sonde M30 et M31 (décision 54 c)**, d'abord : 14 prises sur 14, code 0, sur une copie jetable (§ 5).
2. **src/logique/lieux/noir.json** : la fiche du § 4.9.1 recopiée (format réel), départ pré-simulé de 1 200 tics, sauf
   trois écarts (§ 4, E1 et E2). La table du § 4.9.1 est recopiée dans tests/j4-lieux.test.mjs (J4-44 point 4).
3. **Table des notions des actes III et IV** : src/logique/lieux/notions-actes34.json (Le noir : neuve `oeil`, sa ligne
   `necessite` mot pour mot de la fiche, critères J4-54 et J4-43, règle `oeil` → `vue`) ; `oeil` entre dans NOMS_NOTIONS
   (charger.js, une ligne). verifierNotions lit les deux tables bout à bout (essai J4-44 point 2).
4. **Vérification des clés** (charger-actes34.js) : une clé inconnue du lieu ou d'un gisement lève une RangeError qui la
   nomme ; les clés des lots à venir (reprise L11, victoires L13, vapeur L14, conduits et chasses L15, exutoires et
   glucose L16, depart2 et phaseDepart L17) sont nommées « en attente » et refusées avec leur lot.
5. **Objectif 20 `revele`** (src/logique/lieux/objectifs-actes34.js, renvois d'une ligne dans objectifs.js) : vrai quand
   au moins n gisements de la liste sont révélés à l'organisme 1 et chaque calcite est tenue (8 cellules au moins du corps
   sur elle, non épuisée, reste > 0, et une cellule atteinte au calibre dCalibre par le marquage des arêtes de l'acte II,
   `marquerCorps`/`travail`, exportés de objectifs-acte2.js) ; tenu 60 tics. `estimerAvancement` :
   0,45·min(1, vus/n) + 0,45·reliées/nc + 0,1·min(1, tenus/60). Ligne chiffrée (goal()) :
   « Gisements vus X / n · calcites reliées Y / nc ». Refusé avant l'acte 3 ; déclarations invalides nommées.
6. **Effets portés de l'acte III** (charger-actes34.js, `appliquerPorteActes34`, appelé d'une ligne dans partie.js) :
   Jeton +1 (plafond 6) ; Provision [60, 30, 0] au trésor du cœur 0, à `monde.apporte` et à `etatJ2.apporte`, au premier
   lieu de l'acte seulement (rangs 10 et 14), au-delà de plafondCoeur une RangeError qui nomme le plafond ; Souvenir du sel :
   habSel sur les cellules de l'organisme 1. La matière (brûlé − apporté + comptes) est inchangée (essai).
7. **Lancement seul** : src/jeu/campagne-actes34.js (LIEUX_ACTE_III, LIEUX_ACTE_IV, rangs 10 et 14, `forcerPorteType`
   refusé avant le rang 10 et un lieu de l'acte IV refusé au rang 10, `partieDuLieuActes34`, `partieSeuleActes34`) ;
   campagne.js rend `partieDuLieuActes34` au-delà du rang 9 (forme d'avant citée : `return null`) ; page.js connaît
   `?lieu=noir` (rang 10) ; tools/arene.mjs `--lieu noir` passe par tools/arene-actes34.mjs (automates `inerte` et
   `minimal`). Les trois chemins rendent la même empreinte aux tics 0 et 600 (essai J4-17 volet 2, graine 3).
8. **Outil du relevé** : tools/verif-lieux-j4.mjs (`--lieu`, `--variante sansJoueur|minimal`, `--graines`, `--duree`,
   `--essai`), une ligne JSON par partie (§ 5).
9. **Relevé** sur les graines 1 à 10, sans joueur et avec le scripté minimal (§ 3).

## 3. Relevé du corps (graines 1 à 10, porté type, 7 210 tics au plus)

Commandes au § 5. Les lignes sont dans docs/v2/j4/verif-noir-l11-2-sans.jsonl et verif-noir-l11-2-min.jsonl.

Au tic 0 (après le départ pré-simulé, identique dans les deux variantes, même empreinte0) : 80 à 105 cellules, 4 jetons
(3 + le Jeton porté), trésor du cœur 0 S 93,6 à 118,3, P 3,711, M 0 (la Provision est posée avant le départ
pré-simulé, comme au C3 : le départ la consomme) ; seul le gisement 0 est révélé.

| Variante | Issue | Gisements de la liste vus (fin) | Premier vu | Calcites | M du corps |
|---|---|---|---|---|---|
| sans joueur | perdu 10 sur 10 : plusDeCoeur 7, plusDeCellule 3, entre les tics 3 655 et 4 541 | 3, 1, 0, 2, 1, 2, 1, 1, 0, 0 (total 11, médiane 1) | tics 174 à 573 (7 graines), aucun dans 3 | C9 révélée au tic 637 à la graine 3 seulement ; prélevé 0 partout | ≈ 20 à 0:01, puis en baisse (0,7 à 16,7 à la dernière minute relevée) |
| minimal | perdu 10 sur 10 : finDatee 4 (graines 1, 6, 7, 8 ; 178, 190, 63, 123 cellules), plusDeCoeur 5, plusDeCellule 1 | 2, 1, 0, 1, 1, 2, 1, 3, 0, 0 (total 11, médiane 1) | tics 174 à 573 (7 graines) ; les suivants jusqu'au tic 5 922 | C9 au tic 637 à la graine 3 seulement ; prélevé 0 partout | ≈ 20 à 0:01 ; 3,4 à 19,7 à la dernière minute |

- Aucune victoire, aucun gisement de la liste au-delà de 3 (n = 6), aucune calcite touchée : sans Œil, c'est l'attendu de
  la fiche (« seul le cône d'un Œil, à 25 cellules, les révèle ») ; le relevé ne juge pas l'équilibre, qui vient avec le
  Scripté à l'étape 3.
- Sans joueur, le corps meurt avant la fin dans les 10 graines (entre 6:05 et 7:34) ; avec le scripté minimal, 4 graines
  sur 10 vivent jusqu'à la fin datée. Aux graines 9 et 10, le scripté minimal ne trouve rien à appeler et la partie est
  celle sans joueur (même empreinte de fin).
- Matière : l'écart relatif le plus grand, sur toutes les parties et tous les nutriments, est 1,46e-14.
- **Leviers** : aucun appliqué. Les leviers de la fiche (calcites rapprochées, flocon 3 à 715 S, vue 8, n à 5) se jugent
  sur J4-47 avec le Scripté et l'Œil ; rien n'est inscrit au registre des leviers.

## 4. Écarts (au directeur)

- **E1, fait 24 et ambition 9 ôtés de noir.json.** La fiche porte `marquesOffertes` avec 24 et `ambitions` avec 9 ;
  verifierLieu les refuse (FAIT_MAX 23, AMBITIONS_RESERVE) et la fiche dit que « AMBITIONS_RESERVE et FAIT_MAX de
  charger.js s'étendent par une ligne ». Le fait 24 vient avec l'Œil (point 4 de L11-1b, non fait) ; l'étendre sans lui
  ferait offrir une marque sans règle. Ils sont ôtés du JSON, à rendre avec l'Œil. Proposition : les rendre dans la tâche
  de l'Œil, avec la ligne de charger.js.
- **E2, `richesse10` de la colonie.** La colonie (gisement 4) de la fiche n'a pas `richesse10` ; poserGisement rend NaN
  sans elle. noir.json lui donne 15, la valeur de tous les autres gisements du lieu. Proposition : l'inscrire à la fiche.
- **E3, src/logique/depart.js** : la graine du lieu (graineDuLieu, jusqu'à 2³² − 1) était comparée à `monde.graine`
  (entier 32 bits signé) et refusée au-delà de 2³¹. Corrigé par `(graine | 0) !== monde.graine`, forme d'avant citée en
  commentaire. Hors du périmètre nommé de la tâche, mais nécessaire au lancement seul (graine 3 → graine du lieu ≥ 2³¹).
- **E4, deux exports dans objectifs-acte2.js** (`travail`, `marquerCorps`, deux mots) : l'objectif 20 réutilise le
  marquage au calibre de l'acte II plutôt que de le recopier.
- **E5, lectures faites sans décision**, à confirmer :
  - lancement seul : graine du lieu = graineDuLieu(g, 10), porté etatPorteType(3), journal vide (J4-17 ne dit pas la
    graine) ;
  - calcite « reliée » : 8 cellules au moins du corps sur la calcite, non épuisée, et une cellule atteinte au calibre
    (comme `polesTenus` de l'acte II) ; dCalibre 0 : la tenue seule ;
  - formule d'avancement (§ 2, point 5) et texte de la ligne chiffrée, placé dans la logique (ligneObjectifActes34) ;
  - la table des notions des actes III et IV est un fichier à part (notions-actes34.json), lu avec celle des actes I et II ;
  - la Provision ne vaut qu'au premier lieu de l'acte (rangs 10 et 14) ; au-delà du plafond du cœur, refus nommé plutôt
    que tronquer (la route du Lobe gras, H4, n'est pas faite) ;
  - la vérification des clés de gisement (`CLES_GISEMENT`) est neuve : un gisement de l'acte III avec une clé inconnue est
    refusé ; les lieux des actes I et II ne passent pas par elle.
- **E6, J4-44 point 5, la borne de 2 s** : se mesure hors de npm test (règle 6 du § 8). Premier chargerLieu d'un processus
  neuf, chauffe des objectifs mise à part : 1,93 s, 1,66 s, 1,71 s (graines 1 à 3) ; chauffe 2,1 à 2,6 s ; chargements
  suivants 0,9 à 1,0 s ; **sous charge** (charge moyenne 7,5 sur 4 cœurs, la suite de j3 en cours). Sous la borne, de peu,
  si la chauffe (une fois par processus, partagée par tous les lieux) n'est pas comptée ; au-dessus si elle l'est.
  Question au directeur : la chauffe compte-t-elle ?

## 5. Mesures

| Quoi | Valeur | Commande |
|---|---|---|
| sonde M30, M31 (avec M18 à M29) | 14 prises sur 14, code 0, 21 s sous charge | `nice -n 19 node tools/sondes/mutations-l11-1b.mjs /home/user/l11-2-mut` (copie jetable de j4) |
| essais d'abord, avant le code | 14 essais, 0 passe | `nice -n 19 node --test tests/j4-lieux.test.mjs tests/j4-objectifs.test.mjs tests/j4-lieu-seul.test.mjs` à b7343c7 |
| mêmes essais après le code | 14 sur 14 | même commande à d4ead71 |
| sous-ensemble touché (70 fichiers : charger, objectifs, campagne, page, arene, porte-type, depart, notions) | 786 essais, 785 passent ; l'échec : fumée de mutations-a1 (motif A1j de tools/arene.mjs changé), corrigé avant le commit du code (ligne d'origine gardée, ajout à part), puis 1 sur 1 | `nice -n 19 node --test <les 70 fichiers>` ; `nice -n 19 node --test --test-name-pattern='mutations-a1' tests/outils-diagnostic.test.mjs` |
| codes | ok, aucun refus | `node tools/verif-j4.mjs --codes` |
| registre | ok, aucune violation ; attente : la contre-épreuve de L11-2 | `node tools/verif-j4.mjs --taches` |
| `npm run verifier` | 241 fichiers, syntaxe correcte | `nice -n 19 npm run verifier` |
| suite complète, CI de la poussée de 5860df5 (run 50567347977, « Vérification », push) | 2 605 essais, 2 599 passent, 6 échouent : les six de la dette nommée (coupe de tronc contournée et vraie boucle, exploration clairsemée, les deux famines du tiers lointain, trésor à deux nutriments contre 05807ab) ; aucun R2 ; J4-17, J4-44, J4-45 et les fumées mutations-a1 et mutations-l11-1b passent | `gh api repos/drake-calahan/plasmode/actions/runs?branch=j4`, puis `.../runs/50567347977/jobs` et `.../actions/jobs/156031116326/logs` |
| relevé sans joueur | § 3 ; 4,1 à 8,7 s par partie, sous charge | `nice -n 19 node tools/verif-lieux-j4.mjs --lieu noir --variante sansJoueur --graines 1-10 --essai l11-2-sans` |
| relevé scripté minimal | § 3 ; 4,2 à 16,8 s par partie, sous charge | `nice -n 19 node tools/verif-lieux-j4.mjs --lieu noir --variante minimal --graines 1-10 --essai l11-2-min` |
| chargement (J4-44 point 5) | § 4, E6 | script de mesure hors dépôt : import de chauffe-objectifs.js et charger.js, `chaufferObjectifs()` puis `chargerLieu(noir, { graine })`, chronométrés par performance.now(), un processus neuf par graine, sous `nice -n 19` |

## 6. Non fait

- L'Œil (vocation 7, ρ_ev, cône de 25 cellules, fait 24, événement 100) : point 4 de L11-1b, toujours ouvert ; sans lui,
  l'objectif du Noir n'est pas gagnable et le relevé ne dit rien de l'équilibre.
- Le Scripté complet (politique-noir.js), la parade, les contournements `sansOeil` et `sansCalibre` (J4-54), la chronique
  recalée (J4-47) : étape 3.
- La pioche de l'acte III (fait 24, ambition 9, E1), la reprise (clé `reprise`, en attente), le champ 73.
- L'écran du Noir dans le navigateur : page.js le connaît (`?lieu=noir`), principal.js n'est pas touché (étape 5).
- J4-16 (d) et J4-17 volet 1 (b) (trame au tic 600 contre une campagne au porté forcé, tests/j4-porte-type.test.mjs) :
  ouverts à la livraison du Noir (docs/v2/j4/livraisons.json, après le point 7 de la tranche) ; le volet 2 compare déjà
  les empreintes aux tics 0 et 600.
- La voie du Lobe gras pour un trésor porté au-dessus du plafond (H4) : refus nommé à la place (E5).

## 7. Au directeur

1. E1 : rendre le fait 24 et l'ambition 9 avec la tâche de l'Œil ?
2. E2 : `richesse10: 15` de la colonie à inscrire à la fiche ?
3. E3 et E4 : deux fichiers touchés hors du nom de la tâche (depart.js, une ligne ; objectifs-acte2.js, deux mots).
4. E5 : les lectures listées, à confirmer ou à trancher.
5. E6 : la chauffe des objectifs compte-t-elle dans les 2 s de J4-44 point 5 ?
6. Le corps sans joueur meurt avant la fin dans 10 graines sur 10 (6:05 à 7:34) : à garder en vue pour l'étape 3 ;
   aucun levier appliqué.
