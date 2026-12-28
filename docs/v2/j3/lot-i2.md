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

## 7. Corrections après contre-épreuve

Contre-épreuve : docs/v2/j3/contre-i2.md (ea6298d), verdict **non tenu** : D1 majeur, mineurs m1 à m5. Chaque défaut a
été rejoué avant d'être traité. Méthode : l'essai d'abord, vu en échec (au code d'avant, ou sous la mutation qui
survivait), commis seul ; puis le code dans un autre commit. Toutes les durées sont prises **sous charge** (4 cœurs
partagés, `nice -n 19`). Les sondes de ces corrections sont au scratchpad de la session, dossier `ci2c/` (hors dépôt).

| Défaut | Rejoué | Essai (commit) | Code (commit) | Issue |
|---|---|---|---|---|
| D1 (majeur) : voile de Traces à 0,6·hab | oui (`OPACITE_TRACES = 0.6` dans lentilles.js ; l'essai 2 le figeait) | 14b7a59 (essai 2 refondu, forme citée ; essai 3 renforcé), vu en échec | de5f0d9 | corrigé : l'opacité vaut hab, la lettre du § 2.2 ; J3-87 (Traces) reste « en cours » jusqu'à la seconde contre-épreuve |
| m1 : garde « joueur » du champ 43 sans essai | en partie (le constat « hab non remis à 0 à la mort » ne se reproduit pas ; la mutation E2 survit bien) | b90d60b | aucun (le code est juste) | couvert ; T4 prise |
| m2 : x d'un refus en calcul, cible hors maille | oui (sonde : en calcul `[6, 5488, 0, −1, 0, 0, 0, 18]`, prêt `[…, 0, …, 18]` ; hors maille `[6, −1, 0, −1, …, 5]`) | b90d60b, vu en échec | 7936919 | corrigé : x = 0 pour un refus dès le calcul ; F3, F4 prises ; mot « équivalente » corrigé (e44c019) |
| m3 : coût comparé à la formule | oui (essai 1 : `2000 * d`) | b90d60b | aucun | couvert : coût contre le S brûlé jusqu'à l'arrivée ; F5 prise |
| m4 : fichiers de mesure du registre | oui (criteres.json) | — | — | corrigé : les commandes de J3-85 et J3-87 nomment aussi trame-acte2-i2 et lentille-traces (commit du rapport) |
| m5 : « x à l'arrivée » dans trame.md et trame-format.js | oui | — | 2f74641 (documents) | une seule lecture, celle du code et du Choix porté au directeur (§ 4, point 3) |

### 7.1 D1 : l'opacité du voile de Traces vaut hab

**Rejoué.** `src/interface/lentilles.js` posait `OPACITE_TRACES = 0.6` et `o.opacite = OPACITE_TRACES * (v & SH_HAB) / 100`.
Le cahier dit : « l'habituation en voile dont l'opacité vaut `hab` (bits 0 à 6, sur 100) » (partie 5 § 2.2), et le seuil
de J3-87 : « l'opacité suit `hab` à 1/100 près ». Aucune décision ne pose le facteur 0,6 ; c'était une règle neuve, et
je l'avais donnée au § 1.4 comme un fait.

**Voie choisie.** La lettre du cahier : l'opacité vaut hab. La raison du facteur (le tissu lisible sous le voile) ne se
juge qu'à l'image ; elle va au directeur avec le banc B1 (§ 7.5, point 1), sans règle posée d'ici là.

**Essai** (14b7a59, `tests/lentille-traces.test.mjs`) : l'essai 2 est refondu une fois, sa forme d'avant citée
(« `assert.equal(o.opacite, LENT.OPACITE_TRACES * (v & F.SH_HAB) / 100, …)` ») : l'opacité égale hab, et une trame dont
toutes les cellules du joueur ont hab = 1 rend un voile d'opacité 1. L'essai 3 (partie réelle) vérifie en plus le seuil
de J3-87 : |opacité − hab| ≤ 1/100, hab lu dans le monde. Au code d'avant : 2 échecs sur 3 (« expected: 0.25, actual:
0.15 » ; « l'opacité suit hab à 1/100 près »). Rien n'est ôté.

**Code** (de5f0d9) : `o.opacite = hab` ; la constante `OPACITE_TRACES` est ôtée (aucun autre module ne la lisait).
lentille-traces 3 sur 3, lentilles-acte2, frontière et ecran-j2 : 38 sur 38. Le « opacite = 0,6·hab » du § 1.4 et le « opacité 0,6
à hab = 1 » du § 4, point 6, datent du premier passage ; ils ne valent plus, et cette section les remplace.

### 7.2 m1 : la garde « cellule vivante du joueur » du champ 43

**Rejoué.** La mutation E2 (`sh[i] = s | Math.round(100 * hab[i])`) survit aux essais de 083bed6. Mais le constat
« monde.hab n'est pas remis à 0 à la mort d'une cellule » ne se reproduit pas : `hab` est déclaré par
`champ(monde, 'hab', { type: Float32Array, j3: true })` (sel.js), donc `vivant` par défaut, et `retirer` (monde.js)
remet chaque champ vivant à sa valeur par défaut. Sonde (`ci2c/sonde-m1.mjs`) : couloir salé, tic 600, coupe en (57, 58) ;
au tic 601, les cellules (56, 58), (57, 58), (58, 58), habituées à 1,00 et 0,64, ont `proprio` 0 et `hab` 0,00.
Ce qui donne du sens à la garde, ce sont les **autres organismes** : `habituer` (sel.js) habitue les cellules de tous
les organismes. Sonde (`ci2c/sonde-m1c.mjs`) : une rivale (souche 3) sur du sel, à l'acte II, a 44 à 55 cellules à
hab > 0 aux tics 60 à 600, et 0 aux bits 0 à 6 du champ 43. Aucun essai n'avait de rivale habituée : d'où la survie.

**Essai** (b90d60b, `tests/trame-acte2-i2.test.mjs`, ajout) : (a) la maille d'Éveil à l'acte II, une rivale salée : sur
chaque cellule de la rivale à hab > 0, aux tics 60 et 300, les bits 0 à 6 valent 0 ; (b) la coupe d'une cellule
habituée du joueur : son hab revient à 0 et le champ 43 porte 0 (l'essai que demandait la contre-épreuve). Vu en échec
sous E2 (T4 de la sonde) : 1 échec sur 9 (trame-acte2-i2 et lentille-traces). Code : aucun.

### 7.3 m2 : x d'un refus pendant le calcul, cible hors de la maille

**Rejoué** (`ci2c/sonde-m2.mjs`, couloir, tic 300, fantôme complet de 10 tics) : cible (80, 52) hors du corps, en calcul
`[6, 5488, 0, −1, 0, 0, 0, 18]`, prêt `[6, 5488, 0, 0, 0, 0, 0, 18]` ; cibles (200, 52), (−1, 52), (52, 104), (1,5 ; 52),
en calcul `[6, −1, 0, −1, 0, 0, 0, 5]`, prêt `[6, −1, 0, 0, 0, 0, 0, 5]`.

**Lecture.** Un refus prévu se sait dès le lancement : `refusDuJoueur` le lit dans la jumelle où la commande vient
d'être appliquée, avant tout tic. Le Choix porté au directeur (§ 4, point 3) dit « refus : k1, x et coût à 0 » ; le −1
marque un fantôme qui calcule des pas restants, ce qu'un refus n'a pas. Je mets donc le code d'accord avec ce Choix, qui
reste au directeur (§ 7.5, point 2).

**Essai** (b90d60b, `tests/fantome-acte2.test.mjs`, ajout) : six cibles (hors du corps ; x = L, x = −1, y = H, y = −1,
x non entier), en calcul et prêt, `[6, cible, 0, 0, 0, 0, 0, raison]`, cible −1 et raison « invalide » (5) hors de la
maille, raison « cible invalide » (18) hors du corps. Au code d'avant : 1 échec sur 5 (x = −1 en calcul).

**Code** (7936919, `src/jeu/fantome.js`, `ecrireFantome`) : `a[3] = F.fini || F.refus !== 0 ? F.acteReste : -1`.
fantome-acte2, fantome, partie : 36 sur 36.

**Le mot « équivalente ».** La F1 de la première passe (`a[3] = F.acteReste`) n'était pas équivalente : elle écrivait 0
pour un refus en calcul, le code −1, et aucun essai ne regardait ce cas. lot-i2.md (§ 3, E4, et § 5) et le commentaire
de `mutations-i2.mjs` le disaient à tort. Le commentaire est corrigé (e44c019) ; ce rapport le corrige ici, sans réécrire
les sections d'avant. Depuis 7936919, cette ancienne F1 est équivalente au code (acteReste vaut −1 jusqu'à `conclure`, 0
pour un refus) ; la branche est tenue par F3.

### 7.4 m3 : le coût contre le S brûlé par l'exécution

**Rejoué.** L'essai 1 compare le coût à `2000 * d`, la formule, dans ses deux `deepEqual`.

**Essai** (b90d60b, `tests/fantome-acte2.test.mjs`, ajout ; l'essai 1 n'est pas touché) : le fantôme de 60 tics vers la
cellule la plus loin du cœur ; puis la partie rejouée avec la même commande **jusqu'à l'arrivée** (au plus 600 tics). Sur
l'étape `coeurs` de la partie rejouée, l'essai lit `cumul.pertes[0]` de l'organisme avant et après, et garde la
différence aux tics où l'étape publie un `coeurDeplace` de cause `commande`. Il vérifie : le déplacement fini, le cœur
sur la cible, autant de pas que k1, aucune perte de l'étape aux autres tics, et `coût = round(1 000 × S brûlé)`. Il
passe au code (le code est juste). Vu en échec sous F5 (le pas brûle `PRIX_PAS_COEUR + 1` aux Pertes) : 1 échec sur 5 ;
l'essai 1 passe sous F5, ce qui montre ce qu'il manquait.

### 7.5 m4, m5, la sonde

- **m4.** Dans `docs/v2/j3/criteres.json`, la commande de J3-85 devient `node --test tests/lecteur-trame-acte2.test.mjs
  tests/trame-acte2-i2.test.mjs`, et celle de J3-87 `node --test tests/lentilles-acte2.test.mjs
  tests/lentille-traces.test.mjs`. Je n'ai pas versé les essais dans les fichiers du cahier : déplacer un essai d'un
  fichier à l'autre, c'est le renommer. Les deux commandes passent : 11 sur 11 et 8 sur 8. La table est rendue par
  `node tools/verif-j3.mjs --criteres-md`.
- **m5.** La ligne du champ 45 de docs/v2/trame.md, la section Écriture et le commentaire d'`AA_*` disent maintenant la
  lecture du code : « x, les pas qui restent jusqu'à l'arrivée, comptés à la fin du fantôme (−1 tant qu'il calcule, 0
  pour un refus prévu) ». Cette lecture tient le mot du cahier (« les pas restants à l'arrivée », partie 5 § 2.5,
  l. 5384 de la copie) : x compte jusqu'à l'arrivée, à l'instant où le fantôme finit. Le directeur la confirme ou la
  change (§ 7.6, point 2).
- **La sonde.** `tools/sondes/mutations-i2.mjs` gagne cinq mutations (e44c019) : T4 (m1), F3 et F4 (m2), F5 (m3), L3
  (D1, l'ancien facteur 0,6). L'essai de fumée attend les quinze ids : il est refondu une fois, sa forme d'avant citée
  (2599ea0, vu en échec, 1 sur 1). Résultat dans une copie jetable de e44c019 (`git worktree add --detach`, retirée),
  `nice -n 19 node tools/sondes/mutations-i2.mjs <copie>`, 53 s réel, sous charge : **15 sur 15 prises**. Détail : G1 1
  sur 10, J1 1 sur 11, A1 1 sur 7, T1 1 sur 6, T2 1 sur 6, T3 1 sur 11, T4 1 sur 9, F1 1 sur 5, F2 2 sur 5, F3 1 sur 5,
  F4 1 sur 5, F5 1 sur 5, L1 1 sur 3, L2 2 sur 3, L3 2 sur 3.

### 7.6 Au directeur

1. **D1 et le banc B1.** Le voile a maintenant l'opacité hab : à hab = 1, il couvre la case (couleur `voileTraces`,
   rgb(236, 230, 214), `globalAlpha` 1). Le tissu habitué au sel est donc caché à hab = 1. Si le banc B1 juge le tissu
   illisible, il faudra une décision qui pose un facteur (le premier passage avait 0,6) et qui change le seuil de J3-87.
   **Proposition** : garder la lettre du § 2.2 jusqu'au banc B1, et y juger l'image. Pour l'instant, rien n'est posé.
2. **x du champ 45** (reprise du § 4, point 3) : x vaut −1 pendant le calcul. Pour un refus prévu, il vaut 0 dès le
   calcul. Une fois prêt, il compte les pas qui restent jusqu'à l'arrivée à la fin du fantôme. La cible vaut −1 hors de
   la maille. **Proposition** : confirmer.
3. **Le lot reste partiel** (§ 2) : J3-88 (cœur, objectif), J3-89, J3-90, J3-91 (partie I2) et J3-100 ne sont pas
   portés. La contre-épreuve les compte comme manques déclarés. Le directeur dit s'ils passent avant C3 (décision 91).

### 7.7 Fin des corrections

- `time nice -n 19 npm test` à 2f74641 : **1 847 essais** (1 844 + les trois ajouts de b90d60b), 1 841 passent, 6
  échouent, 0 annulé, 0 sauté ; 12 min 33 s réel, 36 min 20 s de processeur, sous charge (code 1). Les six échecs sont
  la dette nommée, et elle seule : n° 398 (coupe de tronc contournée), 399 (vraie boucle), 508 (exploration
  clairsemée), 510 et 511 (famines du tiers lointain), 1750 (« trésor : à deux nutriments … base de non-régression prise
  à 05807ab » ; 1747 avant les trois ajouts). Aucun intermittent R2 d'allocation.
- `nice -n 19 npm run verifier` : code 0 (« recalages : 0 lieu livré, 0 clé changée, toutes inscrites » ;
  « vérification : 200 fichiers, syntaxe correcte »), 4,1 s.
- Registres : `node tools/verif-j3.mjs --taches` ok, 0 violation (attentes : P0-2, et I2-1 jusqu'à sa seconde
  contre-épreuve) ; `--registre` ok (114 critères : passe 7, en cours 12, à faire 95). J3-85, J3-87 et J3-96 restent
  « en cours ». Leurs valeurs et les commandes de J3-85 et J3-87 sont mises à jour (m4), et la table est rendue par
  `--criteres-md`.
- Heures-cœur : aucun run de CI. Le calcul local, environ 0,7 heure-cœur sous charge, est noté dans batteries/budget.md ;
  le total reste 33,58.
- taches.md : la ligne de la tâche I2-1 porte les commits des corrections (dernier : 2f74641) ; la ligne de la
  contre-épreuve porte son hash, ea6298d, reporté ici.
