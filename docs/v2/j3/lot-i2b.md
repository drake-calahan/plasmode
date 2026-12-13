# Lot I2b du J3 : seconde partie du lot I2 (décision 92 h)

Tâche I2-2 du registre (docs/v2/j3/taches.md). Agent du lot I2, seconde partie. Branche `j3`, de 261202f à 02fc437, puis
le commit de ce rapport et des registres. Aucun run de CI, aucune poussée vers `essais/**` ni `batteries/**`.

Ce que la décision 92 h demande au lot : `observer()` de l'acte II ; `GRANDEURS_AFFICHEES` ; la feuille du cœur et
[Déplacer le cœur] en quatre touchers ; les fiches d'objectif 7 à 12 lues au champ 44 ; l'automate à l'écran de l'acte II
et `npm run verifier-ecran` ; les critères J3-88 (cœur, objectif), J3-89, J3-90, J3-91 (part I2) et J3-100 (chaîne). Et
aussi : le champ 46 autodigestion et sa ligne sous Pertes (92 e) ; l'essai du dessin du voile de Traces (92 a, n1) ; le
texte de `filIndisponible` au carnet (94 f).

**Montage commun.** Aucun lieu de l'acte II n'est livré : leurs données viennent des lots L2 à L7. Les essais sur partie
réelle tournent donc sur le couloir des essais de sortie (`tests/aides/couloir-sortie.mjs` : la maille d'Éveil, K = 2,
objectif `sortie`, deplacerCoeur ouvert). Il est salé quand l'essai le demande, comme `tests/autodigestion-acte2.test.mjs`.
L'écran ne lit que la trame (`tests/frontiere.test.mjs`, 20 sur 20 avec le code du lot). Ce qui ne se juge qu'à l'image
va au banc B1 (§ 4).

## 1. Fait

Chaque point a suivi la même méthode : l'essai d'abord, vu en échec au code d'avant et commis seul, puis le code dans
un autre commit. L'échec vu est cité dans chaque message de commit.

### 1.1 Décisions 92 (e), 92 (a, n1) et 94 (f)

- **Champ 46 `autodigestion` (92 e).**
  - Essais : 261202f et 7d60fb9 ; code : 737917f.
  - Le champ porte 3 Float32, à l'octet 78·N + 17 412. La trame passe à 78·N + 17 424 octets. Les tailles vues sont
    1 031 112 octets à 114 × 114 et 861 072 à Éveil.
  - Il porte la perte d'autodigestion du sel **du dernier pouls**, par nutriment. corps.js tient deux clés neuves de
    l'état du J2 : `etatJ2.autodigestionPouls` (le cumul du pouls en cours) et `etatJ2.autodigestionDernier` (le
    dernier pouls fini). bilan.js les tient à la fin du pouls, comme les lignes du champ 18. Hors du sel, les deux
    valent 0.
  - La feuille du bilan écrit « · autodigestion du sel n S » sous les lignes des Pertes, au rang 11, seulement si le
    champ n'est pas nul.
  - Huit fichiers d'essais de taille sont refondus une fois, avec leur forme d'avant citée. Au code d'avant : 19 échecs
    sur 73, puis 1 sur 1.
  - Les empreintes du J2 sont inchangées : journaux-j2, etat, sauvegarde, sauvegarde-j2, bilan, matiere, formes-etat et
    ecran-allocations passent, 98 sur 98.
- **Voile de Traces (92 a, n1).**
  - Essai : f2a1da0, `tests/lentille-traces-dessin.test.mjs`. Il relit `globalAlpha` sur la toile simulée à chaque case
    du voile : la valeur doit égaler hab (champ 43) à 1/100 près.
  - Le code était juste : l'essai passe, 1 sur 1.
  - Sous la mutation « 0,6·opacité », il échoue (V1, § 1.6).
- **`filIndisponible` au carnet (94 f).**
  - Essai : 0686f23 ; code : 5951e79.
  - Texte : « Le calcul reste sur la page : l’image peut ralentir. » Il est rangé dans `LIGNES_PAGE` de
    `textes/eveil.js`.
  - `carnet.evenement` le dit une fois par partie, en ligne d'aparté de 6 s. La page passe au carnet les événements du
    portail dès le commencement.
  - Essais carnet-fil, textes-eveil, lexique, frontière et fil-logique : 52 sur 52.

### 1.2 La feuille du cœur et [Déplacer le cœur] (J3-88 cœur, J3-91 part I2)

Essai : cb125a2 ; code : 8109b9c. Essai renforcé : 9230da4.

- **La feuille du cœur** (`feuilleJ2`, cas `coeur`, `textes/acte2.js`, `feuilleCoeurActe2`) :
  - « Vu » : le trésor et le plafond par nutriment, repu, et « Faim : n pouls », lus au champ 11.
  - « Pourquoi » : le surplus, puis l'une de ces lignes :
    - l'aperçu du fantôme, lu au champ 45 : « Déplacement : n pas · coût n S · n pas restants », le coût en S étant
      a[6] / 1000 ;
    - la ligne d'attente : « Touche la cellule de ton corps où mener le cœur. » ;
    - le refus « Hors du corps : le cœur ne va que dans ton corps. ».
  - À K < 2 et sans la notion, la feuille d'Éveil reste.
- **Le bouton** [Déplacer le cœur] n'est accepté qu'avec la notion `deplacerCoeur` et sur la feuille du cœur, sans
  fantôme. Il met la feuille en attente de cible : c'est un état transitoire, Choix du § 3.3.
- **Le toucher qui suit** :
  - sur une cellule du corps (champ 3, propriétaire JOUEUR), il lance le fantôme `{ type: 'deplacerCoeur', coeur, x, y }`
    et la feuille reste ouverte pour son aperçu ;
  - ailleurs, l'attente est annulée et le refus « hors du corps » est écrit dans la feuille, sans fantôme ni commande.
- **[Confirmer]** soumet la commande.
- **Un glisser pendant l'attente** annule l'attente, ne pose aucun Appel, et laisse la feuille du cœur ouverte. Le
  renfort 9230da4 l'ajoute à l'essai : la mutation C3 survivait sans lui (§ 1.6).
- **Mesures** :
  - `tests/gestes-acte2.test.mjs` : 7 sur 7. Le geste complet tient en 4 touchers. La commande est égale champ par champ
    sur trois cibles.
  - `tests/feuilles-acte2.test.mjs` : 15 sur 15. Chaque chiffre de la feuille égale son champ ; la hauteur et le
    lexique sont vérifiés.

### 1.3 Les fiches d'objectif 7 à 12 (J3-88 objectif)

Essai : 7132136 ; code : dcf0c69.

- **La fiche** est lue au champ 44 seul : l'avancement en millièmes, les tenus, le seuil, R de référence et R de la
  ronde, ι max, la fin, et le temps restant.
- **Ses titres** :
  - 7 « Amasser un stock » ;
  - 8 « Tenir l’autre rive » ;
  - 9 « Garder le cœur sain » ;
  - 10 « Tenir des pôles » ;
  - 11 « Sortir le cœur » ;
  - 12 « Tenir le revenu ».
- **L'objectif abrégé** de l'acte II passe en premier dans le bandeau. Il se touche : `controle.bouton('objectif')` ouvre
  ou ferme la fiche. Le bouton est refusé hors des types 7 à 12, sous la pioche et sous un fantôme.
- **Aucune notion n'est nommée** dans la fiche. Le relevé vérifie les noms de `NOMS_NOTIONS` et les noms à l'écran, et
  il mord sur « cœur » grâce à la ligature œ → oe.
- **Mesures.** feuilles-acte2, gestes-acte2 et hud-acte2 : 32 sur 32. Les 45 fichiers de l'interface et des allocations :
  460 sur 460.

### 1.4 `observer()` de l'acte II et la table des grandeurs (J3-89, J3-90, part I2)

Essais : 42d7bec, et 983d481 (observer-j2 refondu, forme d'avant citée) ; code : 8d54f20.

- **`observer(vue, { j2: true })` ajoute `acte2`**, lu de la trame seule. Chaque sortie vaut null hors de sa condition.
  - `K` : les nutriments en jeu.
  - `bandeau` (K ≥ 2) : l'addition du nutriment choisi (champ 12), le surplus de chaque nutriment, le trésor et le
    plafond du premier cœur (champ 11), les repus du nutriment choisi, les déliés (champ 13).
  - `tissus` (champ 37).
  - `besoins` : seulement sous la lentille Besoins (champ 36).
  - `traces` : seulement sous la lentille Traces (champ 43).
  - `feuille` : gisement à colonie, cœur et aperçu, objectif, bilan (champ 46).
  - `fantome` : le champ 45, en attente.
  - `objectif` : le champ 44 des types 7 à 12, toujours.
- **La table `GRANDEURS_AFFICHEES`** (`src/interface/grandeurs-affichees.js`) a une ligne par grandeur du § 5.2, plus
  l'autodigestion. Chaque ligne donne : `id`, `grandeur`, `champs`, `colonnes`, `ou`, `condition`, `chemin` dans la
  sortie d'observer(), `lot` et `definition` sur le monde. Les lignes des champs 39 à 42 (réservés à 0, décision 89 b)
  ont `chemin` et `definition` à null, et nomment leur lot (I3 ou I4).
- **`tools/grandeurs.mjs`** gagne `acte2(monde, { o, nutriment, traces })` et `comparerActe2(a, g)`. Sur le couloir salé,
  graine 1, à chaque fin de pouls (au moins 10 pouls), la sortie d'observer() égale les grandeurs du monde.
- **Mesures.** observer-acte2 : 4 sur 4. Avec observer-j2, observer, grandeurs et frontière : 51 sur 51.

### 1.5 L'automate à l'écran de l'acte II et `npm run verifier-ecran` (J3-100, chaîne)

Essai : d83f64a ; code : 5d9b97c.

- **`NOTIONS_COMMANDES`** gagne les entrées du § 5.3 :
  - `retenue: 'retenue'` ;
  - `vouer: 'citerne'` ;
  - `fermer` et `ouvrir: 'sphincter'` ;
  - `deplacerCoeur: 'deplacerCoeur'` ;
  - `accepter: 'troc'` ;
  - `ambition: 'ambition'` ;
  - `exprimer: 'exprimer'`.
- **L'option `parGestes`** de `creerAutomateEcran` joue une politique passée (`decider`) par les gestes de chaque
  commande (`jouerJ2`), aux mêmes instants que les politiques des lieux du J2 : le tic 0, les fins de pouls et la pioche
  ouverte. Les politiques écran des lieux de l'acte II (lots L, tâche 4) passeront par là.
- **Les gestes neufs** :
  - `retenue` : toucher la source du gisement (sa feuille), puis le bouton du cran ;
  - `deplacerCoeur` : toucher le cœur (sa feuille), [Déplacer le cœur], toucher la cible, puis [Confirmer] si le fantôme
    est celui voulu (même type, même cœur). Une cible hors du corps est refaite, 3 fois au plus.
- **`tools/verifier-ecran.mjs`** (neuf, `npm run verifier-ecran`) :
  - `partieEcranActe2` joue une partie : la caméra au téléphone cible (823 × 707, disposition du J2), le contrôle avec
    les notions et les aides du lieu, l'automate par gestes, bruit de ± 12 px. Elle compte :
    - les commandes soumises par le contrôle ;
    - les commandes du journal que le contrôle n'a pas soumises (`directes`) ;
    - les refus « notion fermée » ;
    - les pas du cœur commandés ;
    - la victoire.
  - `seuilsPartie` applique les seuils du § 10.D.
  - `commandesAbsentes` donne les commandes ouvertes jamais soumises.
  - Les six lieux de l'acte II sont dits « pas encore livrés ». Un lieu livré sans politique écran serait un échec. La
    chaîne se joue sur le couloir avec la politique écran de la sortie des aides (`tests/aides/politique-couloir.mjs`).
    Cette politique ne lit qu'observer() : les Appels du scripté d'Éveil, puis, à chaque fin de pouls, le cœur de
    départ mené vers la cellule du corps la plus éloignée du centre de la zone.
- **Mesure** (couloir, graine 1, `npm run verifier-ecran`, code 0) :
  - gagnée au tic 890 ;
  - soumises : `{ appeler: 1, deplacerCoeur: 3 }` ;
  - deplacerCoeur : 13 décidés, 3 joués, 10 manqués ;
  - 21 pas du cœur commandés ;
  - 0 refus « notion fermée », 0 commande directe ;
  - 2 421 ms, sous charge.
- **Les 10 manqués** : le couloir n'a qu'une case de haut, et au bruit de ± 12 px la cible tombe souvent hors du corps,
  3 fois de suite (§ 3, § 4).
- **`tests/automate-ecran-acte2.test.mjs`** : 4 sur 4, en 2,6 s. Il couvre :
  - la table des notions ;
  - la Retenue par gestes, sur trois crans ;
  - Déplacer le cœur en quatre touchers, sur trois cibles, et la cible hors du corps : 3 essais, rien de soumis ;
  - la chaîne du couloir, durée 1 500 tics : deplacerCoeur paraît, 0 refus, 0 commande directe, autant de soumises que
    de jouées, type par type.
  « La partie de la graine 1 se gagne » n'est pas asserté dans `npm test`. La politique est celle des aides, et la
  victoire est mesurée par `npm run verifier-ecran`.
- **Non-régression.** automate-ecran-j2, automate-ecran-lieux-j2, automates, frontière, gestes-acte2 et
  automate-ecran-acte2 : 42 sur 42.

### 1.6 La sonde des mutations (décisions 78 f, 86 j)

La sonde est `tools/sondes/mutations-i2b.mjs` (02fc437). Sa fumée est dans `tests/outils-diagnostic.test.mjs` (2ed8004),
vue en échec sans la sonde : 1 sur 1. Elle a tourné dans une copie jetable de 2ed8004, une mutation à la fois, et les
13 mutations sont prises :

| Id | Mutation | Essais en échec |
|---|---|---|
| C1 | [Déplacer le cœur] accepté sans la notion | 1 sur 7 (gestes-acte2) |
| C2 | cible hors du corps acceptée | 1 sur 7 |
| C3 | le glisser pendant l'attente passe au geste ordinaire (feuille fermée, sans Appel) | 1 sur 7 ; **survivait (0 sur 7)** avant l'essai renforcé 9230da4 |
| H1 | aperçu du cœur : coût lu en S (sans /1000) | 1 sur 15 (feuilles-acte2) |
| H2 | fiche de la sortie : seuil ignoré | 1 sur 15 |
| H3 | ligne d'autodigestion montrée à 0 | 1 sur 5 (autodigestion-acte2) |
| O1 | lentille Besoins rendue sans condition | 2 sur 4 (observer-acte2) |
| O2 | nutriment choisi ignoré (toujours S) | 2 sur 4 |
| V1 | voile de Traces dessiné à 0,6·hab (n1) | 1 sur 1 (lentille-traces-dessin) |
| E1 | NOTIONS_COMMANDES sans deplacerCoeur | 2 sur 4 (automate-ecran-acte2) |
| E2 | cible hors du corps non refaite (1 essai) | 1 sur 4 |
| E3 | une commande soumise hors du contrôle non comptée (verifier-ecran) | 1 sur 4 |
| F1 | filIndisponible : tout événement accepté au carnet | 1 sur 3 (carnet-fil) |

## 2. Non fait

- **Les gestes des autres commandes de l'acte II** : vouer, fermer et ouvrir (Sphincter), Troc, Accepter, Tribut, Pacte,
  Fusionner, ambition, exprimer, Passer. Leurs écrans et leurs feuilles viennent des lots I3 et I4. Leurs notions sont
  dans `NOTIONS_COMMANDES`, mais `jouerJ2` n'a pas de cas pour elles : une décision de l'une d'elles serait comptée
  manquée. `npm run verifier-ecran` les dit « sans notion ouverte (non comptées) » tant qu'aucune partie ne les ouvre.
- **Les politiques écran des lieux de l'acte II** (`politique-<lieu>.js` sur observer()) : lots L, tâche 4.
  `POLITIQUES_ECRAN_ACTE2` est vide.
- **Le seuil de J3-100 « chaque commande de l'acte II paraît »** ne peut pas être tenu avant les lieux. Sur le couloir,
  seules les notions appel, cran, poussée, coupe et deplacerCoeur sont ouvertes, et la Retenue n'est éprouvée que sur une
  trame fabriquée (§ 1.5).
- **La confrontation de la table au Scripté de chaque lieu** (J3-90, partie 4) : tâche 4 de chaque lot de lieu.
- **Le mucus du Dédale** (reste d'I2) : aucun champ ne le porte.
- **Les images** : voile de Traces, ligne `filIndisponible`, feuille du cœur, fiches d'objectif. Elles se jugent au
  banc B1, qui n'est pas au conteneur.

## 3. Écarts et incidents

- **E1, le couloir à la place des lieux.** Les essais sur partie réelle (observer-acte2, autodigestion-acte2,
  automate-ecran-acte2) et `verifier-ecran` jouent le couloir des aides, pas un lieu. La politique de la sortie est une
  aide d'essai, sous `tests/aides/`, et non une politique de lieu.
- **E2, les lignes d'I1 sans calcul.** Quatre lignes de la table, celles du lot I1, ont une `definition` qui décrit leur
  source sur le monde mais que `tools/grandeurs.mjs` ne calcule pas : satisfaction en P, stock de P, type de tissu,
  Retenue. La comparaison observer() contre le monde les laisse de côté. La ligne le dit : « pas encore calculée par
  tools/grandeurs.mjs ».
- **E3, les deplacerCoeur manqués.** Sur le couloir, 10 deplacerCoeur décidés sur 13 sont manqués après 3 essais. Le
  couloir n'a qu'une case de haut, et le bruit des gestes (± 12 px par axe) envoie la cible hors du corps. Rien n'est
  soumis à tort : chaque manqué finit sur le refus « hors du corps ». La partie est gagnée quand même, avec les 3 joués
  (21 pas).
- **E4, la place du cœur dans la carte.** L'automate prend la place du cœur de rang r dans `carte.coeurs[r]`. Cette
  liste ne garde que les lignes vivantes du champ 11 : si une ligne de rang inférieur était vide, le rang et l'indice
  différeraient. Ce cas ne se produit dans aucun essai.
- **E5, l'essai renforcé.** 9230da4 ajoute une assertion à un essai du lot (9230da4 après cb125a2) ; aucune n'est ôtée.
  Le code n'a pas changé : la mutation C3 survivait, et l'essai la prend maintenant.
- **Chemin du budget.** La tâche nomme `docs/v2/j3/budget.md` ; le registre est `docs/v2/j3/batteries/budget.md`. La
  ligne y est écrite.

## 4. Au directeur

Chacun de ces points est une proposition. Je n'ai rien changé de plus.

1. **Le sens du champ 46** : la perte d'autodigestion du sel **du dernier pouls**, par nutriment, sur deux clés neuves
   de l'état du J2 (`autodigestionPouls`, `autodigestionDernier`). *Autre voie* : le cumul depuis le début du lieu.
2. **Le libellé** « · autodigestion du sel n S », au rang 11, sous les Pertes, montré seulement s'il n'est pas nul.
   C'est une ligne neuve de la table des grandeurs, en plus du § 5.2.
3. **Le texte de `filIndisponible`** : « Le calcul reste sur la page : l’image peut ralentir. »
4. **La feuille du cœur.** Quatre points à trancher :
   - la ligne « Faim : n pouls » ;
   - l'état d'attente de la cible (Choix du § 3.3) ;
   - le refus « hors du corps », écrit dans la feuille ;
   - l'aperçu « Déplacement : … » ne dit pas quel cœur il déplace : la feuille ouverte le dit.
5. **Les mots des fiches d'objectif 7 à 12**, leurs titres et l'objectif abrégé de l'acte II (Choix). Le champ 44 ne
   porte pas le nutriment k de stock et de sain : la fiche ne peut pas le nommer. *Proposition* : une colonne de plus au
   champ 44, ou le nutriment fixé par le lieu et dit dans le texte du lieu (I5).
6. **La table des grandeurs** :
   - la ligne d'autodigestion est ajoutée ;
   - les quatre grandeurs d'I1 ne sont pas calculées par l'outil (E2) ;
   - les lignes 39 à 42 sont sans chemin jusqu'à I3 et I4.
7. **Les gestes sur une case d'un de haut** (E3). Au bruit de ± 12 px, viser une case d'un corridor d'une cellule rate
   plus souvent qu'elle ne réussit : 3 deplacerCoeur joués sur 13. Le dédale (L2) a des corridors. Deux propositions :
    - l'automate vise dans la loupe, ou la page ouvre la loupe sur un corridor ;
    - la cible du cœur s'aimante à la cellule du corps la plus proche, à 14 px comme l'Appel au doigt.
   Rien n'est changé avant la décision.
8. **Au banc B1** (images) : le voile de Traces, la ligne `filIndisponible` au carnet, la feuille du cœur et son état
   d'attente, les fiches d'objectif.
9. **Aucun lieu de l'acte II n'est livré.** J3-89 et J3-100 restent « en cours » jusqu'aux tâches 4 des lots L, chacune
   avec une ligne par lieu.

## 5. Mesures

Toutes les mesures sont faites au conteneur, sous `nice -n 19`, et sont **sous charge**.

| Quoi | Valeur | Commande |
|---|---|---|
| automate-ecran-acte2 | 4 sur 4, 2,6 s réel | `nice -n 19 node --test tests/automate-ecran-acte2.test.mjs` |
| automates et gestes (6 fichiers) | 42 sur 42, 27 s réel | `nice -n 19 node --test tests/automate-ecran-j2.test.mjs tests/automate-ecran-lieux-j2.test.mjs tests/automates.test.mjs tests/frontiere.test.mjs tests/gestes-acte2.test.mjs tests/automate-ecran-acte2.test.mjs` |
| observer, grandeurs, frontière | 51 sur 51 | `nice -n 19 node --test tests/observer-acte2.test.mjs tests/observer-j2.test.mjs tests/observer.test.mjs tests/frontiere.test.mjs tests/*grandeurs*.test.mjs` |
| verifier-ecran, couloir, graine 1 | gagnée au tic 890 ; deplacerCoeur 13 décidés, 3 soumis ; 21 pas ; 0 refus ; 2 421 ms | `nice -n 19 node tools/verifier-ecran.mjs` |
| mutations | 13 prises sur 13 | `nice -n 19 node tools/sondes/mutations-i2b.mjs <copie jetable de 2ed8004>` |
| registres | `--taches` ok, 0 violation ; `--registre` ok, 114 critères | `node tools/verif-j3.mjs --taches`, `--registre`, `--criteres-md` |

**Heures-cœur** (`docs/v2/j3/batteries/budget.md`, ligne « I2 (seconde partie, I2b) ») : 0 au plafond, car aucun run. Le
travail local est d'environ 1,2 heure-cœur sous charge, estimé des commandes : une suite complète (§ 6), les essais
ciblés, une passe de 13 mutations, verifier-ecran.

## 6. Fin du lot

- `nice -n 19 npm test` à 02fc437, avec les registres de ce commit : **1 914 essais, 1 908 passent, 6 échouent**, et ce
  sont les six de la dette, seuls :
  - 419, coupe de tronc contournée ;
  - 420, vraie boucle ;
  - 533, exploration clairsemée ;
  - 535 et 536, les deux famines du tiers lointain ;
  - 1817, « trésor : à deux nutriments … base de non-régression prise à 05807ab ».
  Aucun intermittent R2 ne s'est montré. Temps sous charge : 13 min 17 s réel, 39 min 2 s de temps utilisateur.
- `nice -n 19 npm run verifier` : code 0 (« vérification : 211 fichiers, syntaxe correcte » ; « recalages : 0 lieu livré »).
- `nice -n 19 npm run verifier-ecran` : code 0 (§ 1.5).
- Registres :
  - `node tools/verif-j3.mjs --taches` : ok, 0 violation ;
  - `--registre` : ok, 114 critères (8 passent, 22 en cours, 83 à faire, 1 échoue) ;
  - `--criteres-md` a réécrit `criteres.md`.
  J3-88, J3-89, J3-90, J3-91 et J3-100 sont « en cours », au commit 02fc437 (j3).
- Poussée : `git push origin j3`. Aucune poussée vers `essais/**` ni `batteries/**`.
