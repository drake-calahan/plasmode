# La trame du J1

La trame est la seule chose que l'interface et la peau lisent de la logique. Ce document reproduit le § 3.5 (disposition) et
le § 3.6 (événements) du cahier du jalon 1, puis dit comment `src/logique/trame.js` l'écrit et comment `src/jeu/partie.js`
la publie. `src/logique/trame-format.js` est la seule source des décalages, des colonnes et des codes : `trame.js` et le
lecteur (`src/interface/lecteur-trame.js`) l'importent, et `tests/trame-format.test.mjs` relit le tableau ci-dessous
contre lui.

## Disposition (§ 3.5)

- Les champs se suivent dans l'ordre de la table, petit-boutistes, sans remplissage.
- N = W·H. Un test de données impose W et H pairs, donc N multiple de 4 ; tous les décalages sont alors multiples de 4.
- Les blocs par cellule sont entrelacés par cellule (i = y·W + x).
- Une liste a une taille fixe ; une ligne vide porte −1 dans son premier champ (0 pour le type d'un événement).
- Les données sont celles du joueur (organisme 1), sauf le propriétaire et l'en-tête.

| # | Champ | Contenu et codage | Type | Taille (octets) | Décalage |
|---|---|---|---|---|---|
| 1 | En-tête | tic (le tic joué), pouls = floor(tic/60), W, H, cellules vivantes (tous organismes) | Uint32 × 5 | 20 | 0 |
| 2 | Cellules | m ; satisfaction en S (sat du corps, de 0 à 1) ; jeunesse = max(0 ; 1 − (tic − ne0)/12) ; Stock res_S (provision) ; 0 hors des cellules vivantes | Float32 × 4 | 16·N | 20 |
| 3 | Propriétaire | 0 libre, 1 à 4 organisme, 255 mur | Uint8 | N | 20 + 16N |
| 4 | Structure par cellule | Rang, de 1 à 64, dans la liste des structures visibles (champ 15), de la première qui couvre la cellule dans l'ordre de la Sélection ; 0 sinon | Uint8 | N | 20 + 17N |
| 5 | Veines | 8 valeurs par cellule, dans cet ordre : D_E, D_S, D_SE, D_SO, puis Qm_E, Qm_S, Qm_SE, Qm_SO, du sucre, sur les arêtes « avant » de la cellule ; Qm signé, de la cellule vers la voisine, en S par seconde ; 0 sans arête | Float32 × 8 | 32·N | 20 + 18N |
| 6 | Pénombre | revele[1][i] (0 ou 1), N octets ; puis reserveSol_S, Float32 × N, 0 hors du révélé | Uint8 ; Float32 | 5·N | 20 + 50N |
| 7 | Gisements révélés | 32 lignes : numéro (dans le lieu, § 4.2), x, y (centre), reste, reste initial, débit du dernier pouls (S par pouls), tenu + 2·rayon (tenu : 0 ou 1) | Float32 × 7 | 896 | 20 + 55N |
| 8 | Taches floues | 32 lignes : numéro (dans le lieu), centre x et y, rayon (r + 6), classe (0 petite, 1 moyenne, 2 riche) | Int16 × 5 | 320 | 916 + 55N |
| 9 | Épingles | 6 lignes : numéro, x, y, type (1 gisement, 2 etendue, 3 soin, 4 route), t0 | Int32 × 5 | 120 | 1 236 + 55N |
| 10 | Jetons | Jetons libres ; puis, pour chacun des 6 jetons : fin de son verrou (−1 s'il n'est pas verrouillé), x et y de la cible en attente (−1 sans cible), type de la cible (codes du champ 9 ; 0 sans cible) | Int32 × 25 | 100 | 1 356 + 55N |
| 11 | Cœurs | 4 lignes, dans l'ordre de coeurs[] : x, y, trésor S, P, M, plafond S, P, M, repu (bits 0 à 2 : repu_k ; bit 3 : provisoire), faim (faim_c), cible x et y de la migration (−1 sans cible) | Float32 × 12 | 192 | 1 456 + 55N |
| 12 | Bilan du pouls | 3 blocs de 7 valeurs, dans l'ordre S, P, M ; dans chaque bloc : Revenu, Entretien, Pertes, Échanges, surplus affiché (tous du dernier pouls, déjà arrondis), arrondi[k], ecart[k] (cumulé) | Float32 × 21 | 84 | 1 648 + 55N |
| 13 | Délié | n (corps déliés d'au moins 3 cellules) ; x (matière perdue par les corps déliés sur le dernier pouls, affichée) | Int32 ; Float32 | 8 | 1 732 + 55N |
| 14 | Objectif | identifiant (1 = flocons), progrès (à la dernière évaluation), cible n, fin datée en tics (−1 sans fin) | Int32 × 4 | 16 | 1 740 + 55N |
| 15 | Structures visibles | 64 lignes, dans l'ordre de la Sélection (§ 6.3), puis l'ordre des types, puis le numéro : identité (numéro), type = t + 16·c (t : rang de 0 à 11 dans TYPES, tronc = 0 ; c : rang dans TYPES[t].classes ; Artère : t = 0, c = 1), x et y de la puce, état (bit 0 : en sursis, sans observation à la dernière passe ; bits 1 et plus : longueur en cellules) | Int32 × 5 | 1 280 | 1 756 + 55N |
| 16 | Tronçons épais | 256 lignes : x0, y0, x1, y1, débit (S par pouls), classe (1 veine, 2 tronc, 3 artère) | Float32 × 6 | 6 144 | 3 036 + 55N |
| 17 | Événements du tic | 32 lignes : type, a1, a2, a3 (§ 3.6) ; le surplus part dans la trame suivante | Int32 × 4 | 512 | 9 180 + 55N |
| 18 | Lignes du bilan | 3 blocs de 8 valeurs, dans l'ordre S, P, M ; dans chaque bloc, les lignes L0 à L7 du § 5.1 sur le dernier pouls (S, non arrondies) | Float32 × 24 | 96 | 9 692 + 55N |
| 19 | Concentration | φ_S de chaque cellule ; 0 hors des cellules vivantes | Float32 | 4·N | 9 788 + 55N |

Une trame fait **59·N + 9 788 octets**, soit 647 932 octets (0,65 Mo) à Éveil (N = 10 816).

**Divergence et ajouts.** Les champs 1 à 17 sont ceux de la révision 3, dans son ordre. Celle-ci annonce 55·N + 9 620 octets.
- **Ajout du cahier** : les champs 18 et 19. La carte de lecture montre la concentration, et la feuille du bilan montre les
  lignes des termes. Aucune donnée cachée ne peut les fournir.
- **Ajout du cahier** : le champ 10 porte en plus la cible en attente de chaque jeton (x, y, type : 72 octets) ; le
  scripté d'Éveil la compte comme épinglée (§ 2.2) et ne lit que la trame, et le contrôle de la révision 3 relève cette
  cible comme non déclarée.
- Les codages en bits (tenu et rayon, type et classe, état et longueur, repu et provisoire) gardent les tailles de la
  révision 3.
- `trame-format.js` est la seule source des décalages et des ordres : trame.js et le lecteur l'importent, et un test relit
  docs/v2/trame.md contre lui.

**Définitions des champs calculés.**
- *Longueur d'une structure* : l'attribut `longueur` de son type quand il existe (tronc, pont, empreinte) ; sinon son
  nombre de cellules.
- *Puce* : la cellule de l'empreinte la plus proche du barycentre de l'empreinte, en entiers : (n·x − Σx)² + (n·y − Σy)²
  minimal, départage par indice. C'est une fonction de l'empreinte du moment, sans mémoire.
- *Tronçon épais* : un morceau d'un segment du squelette (chaîne entre deux nœuds) dont le D moyen atteint 16.
  - Un segment de L cellules se coupe en floor(L/8) morceaux égaux, de 8 à 15 cellules ; sous 8 cellules, il reste entier.
  - Sa classe suit son D moyen : capillaire D < 16, veine < 100, tronc < 900, artère ≥ 900.
  - Son débit est la moyenne, sur ses arêtes, de 6·Σ_k |Qm_k| (S par pouls).
  - Les tronçons sont calculés à chaque passe des structures de l'organisme, et gardés en champ déclaré (org.troncons) ;
    la trame les recopie à chaque tic.
- *Débit du dernier pouls d'un gisement* : la baisse de son reste entre les deux dernières fins de pouls (champ déclaré du
  gisement, mis à jour au tic ≡ 59 mod 60).

## Événements (§ 3.6)

| Événement | Code | a1 | a2 | a3 |
|---|---|---|---|---|
| gisementRevele | 1 | gisement | org | — |
| gisementAtteint | 2 | gisement | org | — |
| gisementEpuise | 3 | gisement | — | — |
| intentionAtteinte | 4 | épingle | org | cible (indice de cellule ; arbitrages du troisième contrôle du lot C, point 1 : le carnet y lit l'Appel atteint dès la pose) |
| coupe | 5 | org | cellules coupées | 1 si refus partiel « cœur » |
| delie | 6 | org | corps | cellules |
| coeurAffame | 7 | cœur (rang) | cible (indice de cellule) | org |
| coeurDeplace | 8 | cœur | vers (indice de cellule) | cause (1 faim, 2 commande, 3 refuge, 4 morceau : arbitrage 2 du lot 0b, fin du § 7.4) |
| coeurRepu | 9 | cœur | k | org |
| coeurProvisoire | 10 | cœur | cellule | org |
| coeurFondu | 11 | cœur | rang du cœur qui reçoit | org |
| coeurPerdu | 12 | cœur | cellule | org |
| organismeMort | 13 | org | — | — |
| refus | 14 | commande (1 appeler, 2 remplacer, 3 rappeler, 4 couper, 5 regler, 6 deplacerCoeur, 7 autre) | raison (1 notion fermée, 2 aucun jeton, 3 cœur, 4 commande inconnue, 5 invalide, 6 verrou, 7 épingle inconnue, 8 organisme inconnu, 9 organisme mort, 10 hors de portée) | épingle ou 0 |
| structure | 15 | genre (1 premier, 2 naissance, 3 fin, 4 retour, 5 classe, 6 reseau) | identité | type codé comme au champ 15 |
| debordement | 16 | type (1 stock, 2 solveur, 10 et suivants : DEBORDEMENTS des structures dans leur ordre) | org | — |
| objectifAtteint | 17 | objectif | progrès | — |
| floconTenu | 18 | gisement | — | — |
| premierTronc | 19 | identité | puce (indice de cellule) | — |
| lieuGagne | 20 | — | — | — |
| lieuPerdu | 21 | cause (1 fin datée, 2 plus de cellule, 3 plus de cœur) | — | — |

Les organismes sont numérotés de 1 à 4, les cœurs par leur rang dans coeurs[] (de 0 à 3), et les gisements par leur
numéro dans le lieu (F0 = 0), qui vaut le numéro du monde moins 1 (§ 4.2).


## Écriture (`src/logique/trame.js`)

- `creerEcrivain(monde, tampons)` fait une fois les vues typées de chaque partie de la trame sur chaque tampon (un
  ArrayBuffer d'au moins 59·N + 9 788 octets) ; ensuite, rien n'est alloué.
- `ecrireTrame(E, rang)` écrit dans `tampons[rang]` l'état à la fin du dernier tic joué (`monde.tic − 1`) et rend le nombre
  d'événements portés. Les données par cellule (champs 2, 5 et 19) ne sont écrites que sur les cellules du joueur
  (`org.liste`), après une remise à zéro ; une arête du champ 5 n'est écrite que si ses deux cellules sont au joueur.
- `validerEvenements(E, n)` retire de la file les n premiers événements en attente ; `evenementsEnAttente(E)` en donne le
  nombre.
- **Événements.** Les événements du monde (`monde.evenements`) sont codés dans l'ordre dans une file circulaire de
  `FILE_MAX` = 4 096 événements. Ceux des organismes 2 à 4 n'y entrent pas ; ceux sans organisme (gisementEpuise, refus
  d'une commande sans organisme, lieuGagne…) y entrent. Une trame porte les 32 plus anciens qui n'ont pas été validés.
  La partie valide les événements d'une trame quand le lecteur la prend : une trame publiée puis remplacée sans avoir
  été prise (sautée) ne valide rien, et la suivante porte donc ses événements en tête, dans l'ordre. Si la file déborde
  (personne ne prend les trames, comme dans l'arène), les plus anciens sont oubliés et comptés (`E.perdus`).
- **Gisements et taches.** Les gisements révélés au joueur (bit 0 de `monde.etat.gisementsReveles`) vont au champ 7, les
  autres au champ 8 (`tache` de sol.js), dans l'ordre des numéros, 32 au plus chacun. Les numéros écrits sont ceux du lieu
  (numéro du monde − 1). Le débit et le tenu viennent de la règle du lieu (`monde.etat.lieu.gisements`), 0 hors d'un lieu.
- **Structures.** Les structures visibles (confirmées, ni latentes ni éteintes) sont rangées par `cleSelection` (tri par
  insertion, sans `.sort`), 64 au plus ; `E.structuresTronquees` compte les trames qui en ont laissé de côté. Le champ 4
  porte le rang de la première qui couvre la cellule. « En sursis » (bit 0 de l'état) : la piste a manqué au moins sa
  dernière observation (`P_MANQUES` > 0). La longueur est l'attribut `longueur` du type quand il existe (tronc, pont,
  empreinte), arrondi à l'entier, sinon le nombre de cellules.
- **Tronçons épais.** La passe des structures range les tronçons dans `org.troncons`, champ déclaré de l'organisme
  (`rangerTroncons` de structures/installation.js : `couperTroncons` avec Dmin 16 ; débit = moyenne sur les arêtes entre
  cellules successives de 6·Σ_k |Qm_k| ; classe par D moyen : veine < 100, tronc < 900, artère ≥ 900) ; la trame les
  recopie à chaque tic. Une ligne : x0, y0 (première cellule), x1, y1 (dernière), débit, classe.
- **Délié.** n compte les corps du joueur dont les cellules ont `tDelie` ≥ 0 et qui en ont au moins 3 (champs `corps` et
  `tDelie`, recalculés aux tics ≡ 9) ; x est `bilan.delie[0]`, la perte affichée des corps déliés sur le dernier pouls.
- **Bilan.** Champ 12 : `bilan.termes` (Revenu, Entretien, Pertes, Échanges du dernier pouls, déjà arrondis),
  `bilan.surplus`, `bilan.arrondi`, `bilan.ecart` ; champ 18 : `bilan.lignes`.

## Publication (`src/jeu/partie.js`, § 3.1)

Trois tampons tournent. Au plus une trame est publiée et non prise. Un tampon est libre s'il n'est ni prêté au lecteur ni
porteur de cette trame. Chaque tic écrit sa trame dans un tampon libre, ou à défaut dans celui de la trame publiée non
prise ; une trame publiée non prise que remplace une plus récente compte comme sautée (`tramesSautees` + 1) et ses
événements partent en tête de la suivante (`evenementsReportes` les compte). `prendreTrame` rend toujours la trame du
dernier tic joué et prête son tampon ; `rendreTrame` le libère.
