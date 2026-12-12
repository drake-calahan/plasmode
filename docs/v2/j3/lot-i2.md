# Lot I2 du J3 : champs 43 à 45, fantôme de deplacerCoeur, lentille Traces, points 89 (b, g, j) et 90 (g)

Rang 8 du § 7.1 (partie 5 du cahier du J3), après L1 et A1. Branche `j3`, de d07ce09 (tête après la seconde
contre-épreuve d'A1) à la tête de ce lot. Machine de 4 cœurs partagés : toute durée ci-dessous est mesurée **sous
charge**.

Le lot est **partiel**. Il livre les points imposés (89 b, 89 g, 89 j, 90 g), les champs 39 à 45 de la trame, le
champ 45 rempli par le fantôme de `deplacerCoeur` et la lentille Traces. Il ne livre ni les feuilles du cœur et de
l'objectif, ni les gestes de « Déplacer le cœur », ni `observer()` de l'acte II, ni `GRANDEURS_AFFICHEES`, ni l'automate
à l'écran de l'acte II (§ 2).

## 1. Fait

| Point | Essai d'abord (vu en échec, commis seul) | Code | Preuve |
|---|---|---|---|
| 89 (j) : diagonale fermée par un mur de coin dans `longueurSortie` | 518d918 (objectifs-acte2, cas a et b) | aucun : le code de L1 était juste | mutation J1, 1 échec sur 11 |
| 90 (g) : A1 (3, sain) avec un stock non vide | 5cb00c2 (stock de 72 P lu sur le monde) | aucun | mutation A1, 1 échec sur 7 |
| 89 (g) : cumul `autodigestion[k]`, compté dans les Pertes | 49807ef, puis ed74eda (refonte, forme citée) | 5f6101a | sel-habituation 10 sur 10 ; journaux-j2 6 sur 6 ; mutation G1, 1 échec sur 10 |
| 89 (b), J3-85 : champs 39 à 45, trame de 78·N + 17 412 octets | 4a08160, 9e5828e, 06ef6f7 (huit essais de taille refondus, forme citée) | e80a14c | 17 fichiers liés, 168 sur 168 ; mutations T1, T2, 1 échec sur 5 chacune |
| J3-96 (a) : champ 45 écrit par le fantôme de `deplacerCoeur` | 28f8953, puis 720c326 (ajout) | bdf4e62 | fantome, fantome-acte2, partie, frontière, allocations : 80 sur 80 ; mutations F1, F2, T3 |
| J3-87 (Traces) : la lentille Traces | ac43b9a | 21ba506 | lentille-traces 3 sur 3 ; mutations L1 (1 sur 3), L2 (2 sur 3) |
| 78 (f), 86 (j) : `tools/sondes/mutations-i2.mjs` | 06cfb7a (fumée) | ba0975b, b266de9 | `--verifier` : 10 motifs trouvés une fois chacun |

### 1.1 Décision 89 (g) : la mesure d'abord

Dans une copie jetable de j3 (`git worktree add --detach /home/user/i2-mut`), j'ai ajouté la clé `'autodigestion'` à
`CUMULS` (corps.js), puis lancé `nice -n 19 node --test tests/journaux-j2.test.mjs`. Résultat : **4 échecs sur 6**
(les empreintes J2-45 de detour, contact et lampe à la graine 1, et la campagne à la graine 1). Comme le prévoit 89 (g),
la clé va donc dans l'état du J2 : `org.etatJ2.autodigestion`, K nombres, déclarée dans `etatOrganismeJ2` (corps.js).
Pour chaque quantité, `autodigerer` (sel.js) l'ajoute à ce cumul, à `cumul.pertes` et, pour une cellule déliée, à
`pertesDelie`. Avec le code, journaux-j2 passe 6 sur 6. L'instantané porte la clé : un essai le vérifie.

### 1.2 Champs 39 à 45 (89 b, 85 d)

Décalages de la décision 85 (d), relus par l'essai sur sept mailles :

| # | Nom | Type | Octets | Décalage |
|---|---|---|---|---|
| 39 | relations | Int32 × 19 × 4 | 304 | 76·N + 14 964 |
| 40 | phage | Uint8 × N | N | 76·N + 15 268 |
| 41 | sitesOrgane | Int32 × 16 × 32 | 2 048 | 77·N + 15 268 |
| 42 | ambitions | Int32 × 8 | 32 | 77·N + 17 316 |
| 43 | selHab | Uint8 × N | N | 77·N + 17 348 |
| 44 | objectifActe | Int32 × 8 | 32 | 78·N + 17 348 |
| 45 | apercuActe | Int32 × 8 | 32 | 78·N + 17 380 |

La trame finit à 78·N + 17 412 octets : 861 060 à Éveil, 1 031 100 à 114 × 114. Les champs 39 à 42 sont réservés à
leur place et à leur taille et restent à 0. Leurs lots (parties 2 et 3) les écriront. trame.md porte les 45 lignes,
et trame-format.test les relit. Les colonnes sont `SH_SEL`, `SH_HAB`, `OA_*` et `AA_*`.

Ces essais de taille et de listes ont été refondus une fois, avec leur forme d'avant citée :
- trame-format ;
- trame-j2 ;
- trame ;
- lecteur-trame ;
- lecteur-trame-acte2 ;
- perf-j2 ;
- partie.

La ligne `tailleTrame` de trame-j3 n'a pas changé. Elle compare deux fonctions ; seul un commentaire la date.

### 1.3 Champ 45 par le fantôme (J3-96 a)

`lancerFantome` compte, dans la jumelle où la commande vient d'être appliquée :
- la cible, `y·L + x` ;
- le nombre de pas dans le corps jusqu'à elle (k1).

`conclure` lit les pas qui restent au cœur à la fin du fantôme (x). `ecrireFantome` écrit :
- code 6 ;
- la cible ;
- k1 ;
- x, à −1 tant que le fantôme calcule ;
- le coût, 2 000 × k1 ;
- la raison du refus prévu.

`republierTrame` recopie ces valeurs au champ 45. `ecrireJ3` remet le champ à 0 à chaque trame.

L'essai compare le fantôme de 30 et de 60 tics à l'exécution rejouée dans la partie, sur le même nombre de tics :
- pas restants égaux ;
- à 30 tics, le cœur n'est pas arrivé.

Une cible hors du corps donne la raison 18 (« cible invalide »), sans pas ni coût. Un fantôme annulé, ou sans acte de
l'acte II, donne 0.

### 1.4 Lentille Traces (J3-87)

Index 4 dans la rotation, après Besoins. Elle n'y entre que si le lieu nomme `traces` ou `tracesComplete`
(principal.js). `couchesActe2` rend, pour chaque case dont le champ 43 n'est pas nul :
- `sel` (bit 7) ;
- `hab` (bits 0 à 6, divisés par 100) ;
- `opacite` = 0,6·hab.

ecran-j2.js dessine un voile pâle d'opacité `opacite`, puis un point blanc sur chaque case salée. L'essai sur une partie
réelle remplace Mer de sel, qui n'est pas livrée, par le couloir des essais de sortie, salé par l'essai.

## 2. Non fait

- **Feuille du cœur avec [Déplacer le cœur], et les quatre touchers** (toucher le cœur, bouton, cible, [Confirmer] ;
  refus « hors du corps »). Ni controle.js ni hud.js n'ont changé pour cela. J3-88 (cœur) et J3-91 (partie I2) restent
  ouverts.
- **Feuille Objectif des types 7 à 12, et les textes des fiches** (textes/acte2.js). Le champ 44 qui les nourrira est
  là ; les feuilles, non. J3-88 (objectif) est ouvert.
- **`observer()` de l'acte II, `src/interface/grandeurs-affichees.js` (`GRANDEURS_AFFICHEES`), extension de
  tools/grandeurs.mjs** : J3-89 et J3-90 ne sont pas commencés.
- **NOTIONS_COMMANDES de l'automate à l'écran, `tests/automate-ecran-acte2.test.mjs`, `npm run verifier-ecran`** :
  J3-100 n'est pas commencé. Aucune commande de notion n'a été livrée par ce lot. NOTION_DE_COMMANDE
  (tools/arene-acte2.mjs) n'a donc pas changé (décision 90 e).
- **Mucus de la lentille Traces complète (Le dédale)** : Le dédale n'est pas livré, et ses champs d'empreinte et
  d'odeur ne sont pas relus.
- **Ligne « Autodigestion » à l'écran** : le cumul existe, mais aucune place de trame ne le porte (§ 4, point 4).

La raison est la même pour tout ce qui précède : le temps du lot est allé aux points imposés, à la trame (huit fichiers
d'essais à refondre), à la reprise de deux essais (§ 3) et aux mutations. Le lot suivant de l'interface reprend ces
points dans l'ordre ci-dessus.

## 3. Écarts et incidents

- **E1. Pas de lieu de l'acte II.** Tous les essais sur partie réelle tournent sur le couloir des essais de sortie
  (tests/aides/couloir-sortie.mjs). Les objectifs stock, sain, rive, pôles et revenu y sont posés par l'essai, et le
  sel aussi. Mer de sel et Le dédale ne sont pas chargeables.
- **E2. Deux essais refaits dans des commits d'essai seul.** ed74eda : la cible de `restaurer` était un monde vide,
  refusé. 9e5828e : `while (monde.tic < tic) avancerPartie(P, 1)` ne finissait pas, parce qu'une issue décidée arrête
  les tics. Ce second incident a coûté environ 15 minutes d'un cœur ; le processus a été arrêté. Dans les deux cas, la
  forme d'avant est citée et l'essai échouait déjà, pour la bonne raison, au code d'avant.
- **E3. Le commentaire de l'ancien essai A1 (3, sain)** dit le stock vide. Or le corps porte environ 14,4 P à l'entrée
  (réserves, stock mobile, chantiers), lus dans le premier montage de 90 (g). L'assertion de l'ancien essai reste
  juste : elle est linéaire, sans saturation. Le commentaire n'est pas corrigé, pour ne pas toucher un essai hors de
  son point. L'ajout de 90 (g) le dit (expert-acte2.test.mjs, l. 145).
- **E5. Renvoi.** L'essai de 89 (g) (sel-habituation) renvoie à « lot-i2.md § 3 » pour la mesure ; elle est au § 1.1.
- **E4. Deux mutations survivaient à la première passe** (§ 4) : T3 a été prise par un essai ajouté (720c326), et F1
  était équivalente, donc remplacée.

## 4. Au directeur

1. **Champ 44, colonnes « seuil » et « tic de fin » par type** (Choix, trame.md) :
   - seuil : `quantite` (stock, sain), `duree` (rive, pôles ; en tics, comme `tenus`), `l0` (sortie), `part1000`
     (revenu) ;
   - fin : `a` (stock, sain), `avant` sinon la fin du lieu (sortie), `ronde`·1 800 (revenu), la fin du lieu (rive,
     pôles).

   Le « R(2) » du cahier est lu comme R de la ronde `rondeRef`, en S × 1 000 par pouls. Le seuil de fièvre de sain
   (`iota1000`) n'est pas dans le champ ; la fiche pourra le dire en mots depuis les données du lieu. **Proposition** :
   confirmer, ou fixer R(2) à la ronde 2 littérale.
2. **Champ 43** (Choix) : le bit du sel suit le masque de pénombre (cases révélées), comme le sol ; hab n'est écrit
   que sur les cellules vivantes du joueur. **Proposition** : confirmer.
3. **Champ 45 pour `deplacerCoeur`** (Choix) :
   - x = pas restants **à la fin du fantôme** (60 tics, 6 pas au plus), −1 tant qu'il calcule ;
   - cible = indice de cellule ;
   - refus : k1, x et coût à 0, avec la raison.

   Le coût suit k1, le trajet entier, comme le cahier (« 2 S × pas »), et non les pas faits dans le fantôme.
   **Proposition** : confirmer.
4. **Ligne « Autodigestion » des Pertes à l'écran.** Le champ 18 a 8 lignes par nutriment ; les étendre changerait la
   trame des actes I et II. **Proposition** : un champ 46 `autodigestion` (Float32 × 3, 12 octets, à 78·N + 17 412),
   à 0 hors du sel, qui porte la perte du dernier pouls (différence de `etatJ2.autodigestion` d'un pouls à l'autre).
   La feuille du bilan la montrerait sous Pertes. Rien n'est posé sans décision.
5. **Titres des champs 39 à 45** dans trame-format.js et trame.md : « Relations », « Phage », « Sites et organes »,
   « Ambitions », « Sel et habituation », « Objectif de l'acte II », « Aperçu de l'acte ». Choix, à confirmer.
6. **Banc B1** (ne se voit qu'à l'image) : le voile et les points de la lentille Traces (opacité 0,6 à hab = 1, rayon
   0,15 cellule), lisibles sur le tissu ou non.

## 5. Mesures

| Quoi | Valeur | Commande |
|---|---|---|
| Effet d'une clé de cumul sur J2-45 | 4 échecs sur 6 | copie jetable, `'autodigestion'` dans CUMULS ; `nice -n 19 node --test tests/journaux-j2.test.mjs` |
| journaux-j2 avec `etatJ2.autodigestion` | 6 sur 6, 65 s sous charge | `nice -n 19 node --test tests/journaux-j2.test.mjs` |
| Mutations (première passe, copie jetable de ba0975b) | G1 1/10, J1 1/11, A1 1/7, T1 1/5, T2 1/5, **T3 0/7**, **F1 0/2** (équivalente), F2 1/2, L1 1/3, L2 2/3 | `nice -n 19 node tools/sondes/mutations-i2.mjs /home/user/i2-mut --json` |
| Mutations (après 720c326 et b266de9) | T3 1/8, F1 1/3 | `node tools/sondes/mutations-i2.mjs /home/user/i2-mut --seules=T3,F1` |
| Essais liés à la trame | 168 sur 168 | 17 fichiers (trame*, lecteur*, partie, fantome, frontière, allocations, vue-ecran, perf-j2, objectifs-acte2) |
| Taille de trame | 78·N + 17 412 ; Éveil 861 060 octets | tests/trame-format.test.mjs |
| npm test, verifier, registres | § 6 | |

## 6. Fin du lot

- `nice -n 19 npm test` à b266de9 : 1 844 essais, 1 838 passent, 6 échouent, 752 s réel sous charge (code 1). Les six
  échecs sont ceux de la dette, et eux seuls : coupe de tronc contournée (398), vraie boucle (399), exploration
  clairsemée (508), les deux famines du tiers lointain (510, 511), « trésor : à deux nutriments … base de
  non-régression prise à 05807ab » (1747). Aucun intermittent R2 d'allocation.
- `nice -n 19 npm run verifier` : code 0 (« recalages : 0 lieu livré, 0 clé changée, toutes inscrites » ;
  « vérification : 200 fichiers, syntaxe correcte »).
- Registres : `node tools/verif-j3.mjs --taches` ok ; `--registre` ok (114 critères : passe 7, en cours 12,
  a faire 95) ; J3-85, J3-87 et J3-96 passent « en cours » (criteres.json, table rendue par `--criteres-md`).
- Heures-cœur : aucun run de CI lancé par ce lot ; le calcul local est noté dans batteries/budget.md (total
  inchangé, 33,58).
- Ligne J3-111 de taches.md : tâche I2-1, et le hash d07ce09 de la seconde contre-épreuve d'A1 reporté.
