# La trame du J1, du J2 et de l'acte II

La trame est la seule chose que l'interface et la peau lisent de la logique. Ce document reproduit le § 3.5 (disposition) et
le § 3.6 (événements) du cahier du jalon 1, et leurs ajouts du cahier du jalon 2 (§ 3.5, § 3.6 : champs 20 à 35, codes 22 à
37), puis les champs 36 à 47 et les codes 38 et 39 du cahier du jalon 3 (§ 3.1, partie 1 § 5.4, partie 4 § 7.4, partie 5
§ 2.5 ; décisions 73 f, 85 d, 89 b, 92 e et 148 b), puis les champs 50, 48, 49 et 51 à 56 et les codes 60 à 65 du sprint S1 (docs/v2/s1/SPEC.md § 3.1 ; décisions 162, 172, 182 et 194), et dit comment
`src/logique/trame.js` l'écrit et comment `src/jeu/partie.js` la publie. `src/logique/trame-format.js` est la seule source des décalages, des colonnes et des codes : `trame.js` et le
lecteur (`src/interface/lecteur-trame.js`) l'importent, et `tests/trame-format.test.mjs` relit le tableau ci-dessous
contre lui (les 56 champs), comme `tests/trame-j2.test.mjs` ; `tests/trame-j3.test.mjs` vérifie les champs 36 à 38,
`tests/trame-acte2-i2.test.mjs` les champs 39 à 45, `tests/autodigestion-acte2.test.mjs` le champ 46, `tests/victoires-v1.test.mjs` le champ 47, `tests/trame-s1.test.mjs` le champ 50, `tests/pouls-s1.test.mjs` les champs 48 et 49, `tests/vivres-s1.test.mjs` le champ 51, `tests/coeur-172.test.mjs` le champ 52, `tests/lame-172.test.mjs` le champ 53, `tests/coups-194.test.mjs` le champ 54, `tests/comptes-194.test.mjs` le champ 55, `tests/poussee-ecran.test.mjs` le champ 56.

## Disposition (§ 3.5)

- Les champs se suivent dans l'ordre de la table, petit-boutistes, sans remplissage.
- N = W·H. Un test de données impose W et H pairs, donc N multiple de 4 ; tous les décalages sont alors multiples de 4.
- Les blocs par cellule sont entrelacés par cellule (i = y·W + x).
- Une liste a une taille fixe ; une ligne vide porte −1 dans son premier champ (0 pour le type d'un événement).
- Les données sont celles du joueur (organisme 1), sauf le propriétaire et l'en-tête. Au J2, **les champs 2, 3 et 5 portent
  les données de toute souche sur les cellules révélées à l'organisme 1, 0 ailleurs (mur 255 au champ 3)** (masque de
  pénombre, ci-dessous).

| # | Champ | Contenu et codage | Type | Taille (octets) | Décalage |
|---|---|---|---|---|---|
| 1 | En-tête | tic (le tic joué), pouls = floor(tic/60), W, H, cellules vivantes (tous organismes) | Uint32 × 5 | 20 | 0 |
| 2 | Cellules | m ; satisfaction en S (sat du corps, de 0 à 1 ; −1 pour une cellule d'un lambeau de la rivale visée, montrée, qu'aucun de ses cœurs ne tient plus, sous `conduite: 1` : `SAT_LAMBEAU`, décision 163 i du J3) ; jeunesse = max(0 ; 1 − (tic − ne0)/12) ; Stock res_S (provision) ; 0 hors des cellules vivantes | Float32 × 4 | 16·N | 20 |
| 3 | Propriétaire | 0 libre, 1 à 4 organisme, 255 mur | Uint8 | N | 20 + 16N |
| 4 | Structure par cellule | Rang, de 1 à 64, dans la liste des structures visibles (champ 15), de la première qui couvre la cellule dans l'ordre de la Sélection ; 0 sinon | Uint8 | N | 20 + 17N |
| 5 | Veines | 8 valeurs par cellule, dans cet ordre : D_E, D_S, D_SE, D_SO, puis Qm_E, Qm_S, Qm_SE, Qm_SO, du sucre, sur les arêtes « avant » de la cellule ; Qm signé, de la cellule vers la voisine, en S par seconde ; 0 sans arête | Float32 × 8 | 32·N | 20 + 18N |
| 6 | Pénombre | revele[1][i] (0 ou 1), N octets ; puis reserveSol_S, Float32 × N, 0 hors du révélé | Uint8 ; Float32 | 5·N | 20 + 50N |
| 7 | Gisements révélés | 32 lignes : numéro (dans le lieu, § 4.2), x, y (centre), reste, reste initial, débit du dernier pouls (S par pouls), tenu + 2·rayon (tenu : 0 ou 1) | Float32 × 7 | 896 | 20 + 55N |
| 8 | Taches floues | 32 lignes : numéro (dans le lieu), centre x et y, rayon (r + 6), classe (0 petite, 1 moyenne, 2 riche) | Int16 × 5 | 320 | 916 + 55N |
| 9 | Épingles | 6 lignes : numéro, x, y, type (1 gisement, 2 etendue, 3 soin, 4 route ; 5 la Morsure ; sprint S1, lot S1-1b : 6 Tenir), t0 | Int32 × 5 | 120 | 1 236 + 55N |
| 10 | Jetons | Jetons libres ; puis, pour chacun des 6 jetons : fin de son verrou (−1 s'il n'est pas verrouillé), x et y de la cible en attente (−1 sans cible), type de la cible (codes du champ 9 ; 0 sans cible) | Int32 × 25 | 100 | 1 356 + 55N |
| 11 | Cœurs | 4 lignes, dans l'ordre de coeurs[] : x, y, trésor S, P, M, plafond S, P, M, repu (bits 0 à 2 : repu_k ; bit 3 : provisoire), faim (faim_c), cible x et y de la migration (−1 sans cible) | Float32 × 12 | 192 | 1 456 + 55N |
| 12 | Bilan du pouls | 3 blocs de 7 valeurs, dans l'ordre S, P, M ; dans chaque bloc : Revenu, Entretien, Pertes, Échanges, surplus affiché (tous du dernier pouls, déjà arrondis), arrondi[k], ecart[k] (cumulé) | Float32 × 21 | 84 | 1 648 + 55N |
| 13 | Délié | n (corps déliés d'au moins 3 cellules) ; x (matière perdue par les corps déliés sur le dernier pouls, affichée) | Int32 ; Float32 | 8 | 1 732 + 55N |
| 14 | Objectif | identifiant (1 = flocons), progrès (à la dernière évaluation), cible (n des flocons ; 1 000 pour les types 2 à 5, dont le progrès est en millièmes : décision 77 d), fin datée en tics (−1 sans fin) ; puis (lot U1a du J3, U1-3, décision 125 b) OB_GISEMENT, le numéro du gisement visé par relie et tenir (celui des champs 7 et 8 ; −1 sinon), et OB_ETAPE, les prélèvements passés de relie (les tics t_p du lieu déjà joués ; −1 sinon) | Int32 × 6 | 24 | 1 740 + 55N |
| 15 | Structures visibles | 64 lignes, dans l'ordre de la Sélection (§ 6.3), puis l'ordre des types, puis le numéro : identité (numéro), type = t + 16·c (t : rang de 0 à 11 dans TYPES, tronc = 0 ; c : rang dans TYPES[t].classes ; Artère : t = 0, c = 1), x et y de la puce, état (bit 0 : en sursis, sans observation à la dernière passe ; bits 1 et plus : longueur en cellules) | Int32 × 5 | 1 280 | 1 764 + 55N |
| 16 | Tronçons épais | 256 lignes : x0, y0, x1, y1, débit (S par pouls), classe (1 veine, 2 tronc, 3 artère) | Float32 × 6 | 6 144 | 3 044 + 55N |
| 17 | Événements du tic | 32 lignes : type, a1, a2, a3 (§ 3.6) ; le surplus part dans la trame suivante | Int32 × 4 | 512 | 9 188 + 55N |
| 18 | Lignes du bilan | 3 blocs de 8 valeurs, dans l'ordre S, P, M ; dans chaque bloc, les lignes L0 à L7 du § 5.1 sur le dernier pouls (S, non arrondies) | Float32 × 24 | 96 | 9 700 + 55N |
| 19 | Concentration | φ_S de chaque cellule ; 0 hors des cellules vivantes | Float32 | 4·N | 9 796 + 55N |
| 20 | Territoire | 0 à personne, 1 à 4 organisme, 255 mur ; une autre souche n'est écrite que sur les cellules révélées au joueur | Uint8 | N | 9 796 + 59N |
| 21 | Contact | Pour toute cellule vivante au contact qui perd : min(254 ; ceil(paroi^e·m/(6·kC·(N − R)))), e = REGLAGE_CONTACT.paroiPerte (décision 71 ; 2 au point adopté, décision 74), « tombe dans N pouls » ; 255 au contact sans perte ; 0 sinon | Uint8 | N | 9 796 + 60N |
| 22 | Fantôme et aperçu | bit 0 meurt, bit 1 tombe (corps délié par l'acte ; la branche entière d'un rendre), aperçu prêt : du fait de l'acte seulement, ce qui meurt ou tombe aussi sans lui n'y est pas (décision 172 c) ; bit 2 dans la région du fantôme ; bits 3-4, 5-6, 7-8, 9-10 : aperçu de Plasticité de la carte en focus sur les arêtes E, S, SE, SO (0 rien, 1 hausse, 2 baisse, 3 stable) ; bit 11 (`FANTOME_SAUVEE`, décision 194 f du J3), aperçu prêt : la cellule mourrait au pouls sans l'acte, et vit, encore reliée, avec lui ; écrit par republierTrame seulement, 0 dans la trame d'un tic | Uint16 | 2·N | 9 796 + 61N |
| 23 | Souches | 4 lignes, par numéro d'organisme : numéro, souche (1 joueur, 2 Azur), période (tics), phase (tic du début du dernier battement), allèles visibles (bits 0-1 Plasticité, 2-3 Rythme, 4-5 Largeur, 6-7 Paroi ; 8-9 Métabolisme, 10-11 Reproduction depuis le lot E1 du J3, partie 3 § 2.10 ; les greffes portées en 2 × 4 bits depuis le lot E3, décision 106 c : case 0 bits 12-15, case 1 bits 16-19, 0 vide, 1 à 7, `SO_GREFFES` = 12, lues par `greffesPortees`), Humeur envers le joueur (0 pour lui), état (bit 0 vivant, 1 épargnée dans ce lieu, 2 dévorée, 3 un cœur à merci ; lot R7 : 5 sous Pacte avec le joueur ; lot R8 : 4 fusionnée, SO_FUSIONNEE), cellules vivantes, matière totale (millièmes de S), trésor S (millièmes) ; ligne à −1 pour une souche sans cellule révélée au joueur (Choix, voir plus bas), sauf une souche fusionnée, dont la ligne reste (Choix du lot R8) | Int32 × 10 | 160 | 9 796 + 63N |
| 24 | Intentions des autres souches | 24 lignes : org, genre (1 Appel de gisement, 2 d'étendue, 3 de flair, 4 Morsure, 5 Poussée, 6 coupe étrangère, 7 sort d'un cœur, 8 Rétracter ; 9, cran, n'est que dans la feuille du champ 25 ; 11 Troc proposé, lot R6), x, y, cible, tEffet (−1 pour une épingle d'Appel posée) ; la cible d'un sort (genre 7) est négative quand la rivale épargne (décision 194 f du J3) : l'événement sortAnnonce ne passe qu'une fois, et une partie reprise doit savoir si son cœur est menacé ; d'abord les épingles des rivales dont la cible est révélée, puis leurs télégraphes (etatJ2.telegraphes, genre ≠ 0) dont le lieu est révélé (décision 45), puis (lot R6, partie 2 § 5.4) le Troc proposé ouvert de chaque rivale : genre 11, x et y la cellule de contact du joueur à la proposition, cible 1, tEffet la fin de la fenêtre (le premier tic où `accepter` est refusé ; la ligne est écrite tant que tic + 1 < fin) | Int32 × 6 | 576 | 9 956 + 63N |
| 25 | Feuille des rivales | 3 lignes (organismes 2 à 4) : g_Voracité, g_Expansion, g_Prudence, g_Rancune, g_Flair (S sur 10 pouls), genre de l'action préparée, x, y, U, prix | Float32 × 10 | 120 | 10 532 + 63N |
| 26 | Observateur | En-tête : points, niveau, plafond, tic de la prochaine fin de ronde, part visible (dixièmes de %), extraction par pouls de référence (dixièmes de S), gains prévus de la ronde, Vigilance de départ ; puis 4 lignes : genre, tAnnonce, tEffet, fin, cible, cx, cy, n, c0, c1, c2, état | Int32 × 8 ; Int32 × 12 × 4 | 224 | 10 652 + 63N |
| 27 | Poussées | 4 lignes, une par organisme : org, cœur (rang), épingle, reste (S), fin (tic) | Float32 × 5 | 80 | 10 876 + 63N |
| 28 | Merci et cicatrices | 4 lignes : org, cœur, fin, attaquant ; puis 16 lignes, les cicatrices les plus récentes : x, y, rayon, fin (des entiers : le demi du centre et la fraction du rayon sont perdus, et le cercle couvre plus que la plaie ; ce qui arrête une pointe se lit au champ 53) | Int32 × 4 | 320 | 10 956 + 63N |
| 29 | Tableau de bord et aperçus | Coût, Longueur, Détour, Fragilité, Dépendance au cœur, α (colonnes 0 à 5 : le tableau de bord de la dernière passe des structures, α = maillage ; −1 pour une mesure indéfinie ou avant la première passe ; décision 61) ; entretien des veines et du tissu du dernier pouls (S) ; aperçus pour les crans 1, 2, 4, la Curiosité 0, 1, 2, les exploratrices 0, 1, 2, la Garde Forte, Moyenne, Faible ; cran, Curiosité, φC ; fin du verrou de réglage (−1) | Float32 × 24 | 96 | 11 276 + 63N |
| 30 | Pioche | État (0 fermée, 1 ouverte, 2 choisie, 3 ouverte et passable : acte II, cahier du jalon 3, partie 3 § 5.4), nombre de cartes (une carte est là si locus ≥ 0 ou greffe > 0 ; lot I3), 5 × (locus, allèle, greffe ; une greffe s'écrit locus −1, allèle −1, greffe n), carte en focus, locus et allèle en attente (−1 ; une greffe en attente s'écrit 8 + case, numéro : décision 97 e du J3, lot I3 ; constantes PI_FERMEE à PI_PASSABLE, CASE_GREFFE de trame-format.js) ; puis 5 × 2 aperçus de carte, progression du fantôme de carte, perte de biomasse du lieu (part) | Int32 × 20 ; Float32 × 12 | 128 | 11 372 + 63N |
| 31 | Pause et fantôme | Republiée (0 ou 1), statut (0 aucun, 1 local en calcul, 2 prêt, 3 complet en calcul), progression (millièmes), code de la commande en attente ; puis ce que l'acte change au pouls suivant, moins le même pouls sans lui (décision 172 c ; avant : le pouls entier) : Revenu, Entretien, Pertes, Échanges, Surplus (S), cellules qui meurent, qui tombent, Humeur | Int32 × 4 ; Float32 × 8 | 48 | 11 500 + 63N |
| 32 | Structures des autres souches | 32 lignes : org, identité, type (t + 16·c), x et y de la puce, état (comme le champ 15), nx et ny de la normale (millièmes), gisements servis (bits), cellules que la coupe délierait | Int32 × 10 | 1 280 | 11 548 + 63N |
| 33 | Marques | Marques du lieu par catégorie (7), de la campagne (7) ; puis s_c des 6 catégories de fin | Int32 × 14 ; Float32 × 6 | 80 | 12 828 + 63N |
| 34 | Contact | 64 lignes, les cellules au contact révélées à l'organisme 1, triées par indice : les 64 indices (Int32), puis les 64 couples tenue R_j, pression N_j (S/s) | Int32 ; Float32 × 2 | 768 | 12 908 + 63N |
| 35 | Épingles et jetons du joueur | 6 lignes d'épingles, dans l'ordre du champ 9 : numéro, type (1 à 4 ; 5 Morsure), organisme visé (0 hors Morsure) ; puis 6 lignes de jetons, dans l'ordre du champ 10 : état (0 libre, 1 pris, 2 immobilisé, 3 verrouillé), fin de l'état (−1 sans fin), cause (0 aucune, 1 Poussée, 2 coupe étrangère, 3 Morsure) | Int32 × 3 × 12 | 144 | 13 676 + 63N |
| 36 | P des cellules | Acte II (cahier du jalon 3, partie 1 § 5.4 ; J3-19) : mt[1], la matière de P du tissu (composition[1]·m + mtEcart[1]) ; satisfaction en P du dernier transport (sK[1]) ; stock de P (stock mobile (capacite[1]·m + capaciteVeine[1]·vol)·φ[1] plus la réserve provision[1]) ; 0 hors des cellules vivantes du joueur, et partout à K = 1 | Float32 × 3 | 12·N | 13 820 + 63N |
| 37 | Tissus | Bits 0 à 2 : typeTissu (0 à 6) ; bit 7 : un changement de type en attente (typeCible ≠ 255 et ≠ typeTissu) ; bits 3 à 6 à 0 ; 0 hors des cellules vivantes du joueur, et partout à K = 1 | Uint8 | N | 13 820 + 75N |
| 38 | Retenue | 32 lignes alignées sur celles du champ 7 (le gisement de la ligne r) : cran (0, 1, 2), plafond (P par pouls ; −1 sans plafond, Piller), N de la colonie (sa réserve, au tic), équilibre N* au rythme prévu (−1 s'il n'existe pas), pouls avant le lysat (−1 jamais), P par pouls prévu au cran ; ces trois colonnes sont celles de l'aperçu, recalculé en fin de pouls (J3-06) et au tic de la commande `retenue` (décision 82 c du J3) ; puis N* de chaque cran, Cueillir, Récolter, Piller (RE_EQ_0 à RE_EQ_2, −1 s'il n'existe pas : l'équilibre de `apercuRetenue` à ce cran, décision 82 d du J3) ; une ligne sans colonie, sans gisement ou à K = 1 porte −1 partout | Float32 × 9 | 1 152 | 13 820 + 76N |
| 39 | Relations | Lot R6 (partie 2 § 5.4 ; décision 116 d ; `ecrireRelations` de troc.js) : lignes, organismes 2 à 5 (0 partout sur une ligne sans organisme, et dans tout le champ à l'acte I) ; colonnes (RL_*) : 0 Humeur ; 1 fin du Pacte (lot R7 : `etatJ2.pacte.fin`, le premier tic hors Pacte ; −1 sans Pacte) ; 2 fin du Pacte rompu (−1 sans) ; 3 à 5 Front commun, actif, round(1 000·seuil), round(1 000·part) (le même sur chaque ligne) ; 6 à 10 le Troc proposé ouvert, k1, x, k2, y, fin (0, 0, 0, 0, −1 sans ; « ouvert » : tic + 1 < fin, comme au champ 24) ; 11 donsRonde (Humeur gagnée au Troc dans la ronde, plafond 3) ; 12 à 14 (lot R9 : raid) 0 ; 15 (lot R8, RL_CONTACT_AMI) `etatJ2.contactAmi`, pouls de contact ami ; 16 à 18 v_0, v_1, v_2 de la rivale (troc.js, valeurNutriment ; −1 pour k ≥ K). Taille inchangée : aucun errata de trame | Int32 × 19 × 4 | 304 | 14 972 + 76N |
| 40 | Phage | round(PH_ECHELLE·ι), PH_ECHELLE = 255, lu par `iotaDe` de vue-ecran.js (lot I3) : round(255·ι) du Phage sur les cellules révélées au joueur (`org.revele` du joueur) et tenues par un organisme, 0 ailleurs ; tout à 0 dans un monde sans Phage (lot R4, J3-22 ; réservé à 0 par le lot I2 avant) | Uint8 | N | 15 276 + 76N |
| 41 | Sites et organes | Les sites d'organe du joueur (lot E4, partie 3 § 5 ; `ecrireSitesTrame` d'organes/sites-organe.js), une ligne par site : piste (numéro de la structure ; −1 pour une ligne vide, et pour un site fabriqué sans piste) ; type de structure ; x ; y ; maturité ; vocation (0 aucune, 1 Citerne, 2 Sphincter, 3 Cœur relais, 4 Bouche, 5 Jardin, 6 Enclos) ; état (0 germe, 1 mûr, 2 en construction, 3 actif, 4 étiolé) ; construit en ‰ ; cartes 1 à 3 ; scores des cartes × 1 000 ; fin du verrou (−1 sans verrou en cours) ; drapeaux (bit 0 Sphincter fermé, bit 1 Nourrir d'abord, bit 2 troisième carte) ; colonnes SG_PISTE à SG_DRAPEAUX (0 à 15), drapeaux SG_FERME, SG_SOIN, SG_TROISIEME de trame-format.js, lues par `siteDe` de vue-ecran.js (lot I3 ; une ligne vide : piste −1 et tout le reste à 0 ; une ligne à piste 0 est lue vide aussi par l'écran, `siteDe`, la logique numérotant ses structures à partir de 1 : lot I3) | Int32 × 16 × 32 | 2 048 | 15 276 + 77N |
| 42 | Ambitions | Réservé (lot I2) : à 0 jusqu'au lot de la partie 3 ; ambitions et compteurs de pioche | Int32 × 8 | 32 | 17 324 + 77N |
| 43 | Sel et habituation | Bit 7 : du sel sur la case (monde.sel ≠ 0), sur les cases révélées au joueur (champ 6) ; bits 0 à 6 : round(100·hab) sur les cellules vivantes du joueur, 0 ailleurs (Choix du lot I2 : le sel suit le masque de pénombre, comme le sol) | Uint8 | N | 17 356 + 77N |
| 44 | Objectif de l'acte II | Types 7 à 12 (0 partout sinon) : type ; millièmes d'avancement (`etatObjectif.progres`) ; tenus (tics de la suite, rive et pôles ; 0 ailleurs) ; seuil (quantite pour stock et sain, duree pour rive et pôles, l0 pour sortie, part1000 pour revenu) ; R de la ronde de référence et R de la ronde en cours (revenu ; S × 1 000 par pouls) ; ι max au cœur × 1 000 (sain) ; tic de fin (a pour stock et sain, avant ou la fin du lieu pour sortie, ronde·1 800 pour revenu, la fin du lieu pour rive et pôles ; −1 sans fin). Seuil et fin par type : Choix du lot I2, portés au directeur | Int32 × 8 | 32 | 17 356 + 78N |
| 45 | Aperçu de l'acte | Le fantôme de l'acte II (0 hors du fantôme : remis à 0 à chaque trame écrite) : code de l'acte (COMMANDES ; 0 aucun), cible (une cellule ; −1 sans), k1, x, k2, y, coût en S × 1 000, raison du refus prévu (RAISONS ; 0 aucune) ; rendre (lot T2b-1b), une structure ou une cellule : x les cellules qui partent, k1 le S × 1 000 que leur fonte rend au corps en 3 pouls, connus au lancement; deplacerCoeur : k1 le nombre de pas, k2 le cœur déplacé, son rang plus 1 (0 au refus prévu ; décision 96 d, lot I3), x les pas qui restent jusqu'à l'arrivée, comptés à la fin du fantôme (−1 tant qu'il calcule, 0 pour un refus prévu ; Choix d'I2 sur « les pas restants à l'arrivée » du cahier, partie 5 § 2.5), y les tics de l'ordre à l'arrivée, au rythme vrai, joués dans la jumelle sans décision d'une rivale (décision 186 a : 0 tant qu'ils ne sont pas sus et au refus prévu, 1 800 pour trois minutes et plus, −1 si le cœur n'arrive pas ; avant, décision 165 e, les tics d'un pas), coût le S brûlé par ses pas jusqu'à l'arrivée quand y est su, sinon 2 S × pas, ou 0 tant que son cœur a faim là où sa marche de faim est ouverte (décision 164 g) ; vouer, fermer, ouvrir (lot I3, J3-96 (a) ; Choix du lot I3) : cible la cellule de la place du site (y·L + x de sa ligne du champ 41 ; −1 sans site), k1 le site, x l'effet dans la jumelle après la commande (vouer : le code de la vocation du site, 0 sans vœu ; fermer et ouvrir : 1 fermé, 0 ouvert), k2, y et coût à 0 ; le Troc (lot R6, Choix du lot) : code 11 (traiter, acte troc ; y calculé par `trocRendu` quand la commande n'en donne pas) ou 15 (accepter), cible la rivale (son numéro d'organisme, non une cellule), k1, x, k2, y vus du joueur (il donne x de k1, reçoit y de k2 ; pour accepter, la proposition ouverte lue dans la partie), coût 0 ; la Morsure (décision 168 c, tâche S1-2c2) : code 10 (mordre), cible la rivale, k1 le S qu'elle aura pris en y tics (× 1 000), y 150 (15 s), le reste à 0 ; toute la ligne à 0 tant que le fantôme, fini au pouls, ne les a pas joués | Int32 × 8 | 32 | 17 388 + 78N |
| 46 | Autodigestion | La perte d'autodigestion du sel du dernier pouls, par nutriment (k = 0 à 2 ; 0 au-delà de K) : la différence d'`etatJ2.autodigestion` d'une fin de pouls à l'autre, prise par `bilanPouls` au même instant que les lignes du champ 18 ; une part de la ligne « part non recyclée » (L4) ; 0 hors du sel (décision 92 e du J3, lot I2b) | Float32 × 3 | 12 | 17 420 + 78N |
| 47 | Voies de la rivale | Les deux voies de l'objectif rivale (Premier contact ; lot V1 du J3, décision 148 b) : le plus long compte de pas de merci d'un cœur de la souche visée envers le joueur, borné au nombre de pas (VO_PRESSION ; 6 à la merci), ce nombre de pas (VO_PAS, MERCI.pas), les cellules vivantes de la souche visée, toutes, révélées ou non (VO_RESTE), le siège (VO_SIEGE : bit 1 la brèche coupée, bit 2 la souche assiégée ; bit 9 (VO_REDESCEND, 256), le dernier pas de ce compte n'a rien compté, il redescend, décision 210-1, lot T2b-7 ; aux bits 3 à 8, VO_FAIMS, un de plus que les pas de ce compte où ce cœur n'avait rien à manger, comptés par la règle au pas même, `faimsDe` les rend ; 0, inconnu : un lieu sans la donnée `conduite: 1`, ou un compte qui courait dans une sauvegarde d'avant ; décision 194 du J3, point 4) ; −1 partout hors de l'objectif rivale | Int32 × 4 | 16 | 17 432 + 78N |
| 50 | Ordres et routes | Une ligne par épingle du joueur, dans l'ordre du champ 9 (sprint S1, lot S1-1a ; colonnes OR_* de trame-format.js) : ordre (1 Prendre, 2 Explorer, 3 soin, 4 route, 5 Morsure, 6 Tenir, 7 Relier ; 0 sans épingle), d'abord (1 pour l'épingle de `prioriser`), servie (les pointes servies vers elle, tic par tic, sur les 51 à 60 derniers tics ; −1 sous le service « max »), tenues (cellules tenues sur sa cible au dernier relevé, Prendre, et Tenir sur un gisement), sans progrès (tics), jalonCourant (OR_JALON : pour une Route, le rang de 1 à 4 du jalon qui attire ; 0 pour toute autre épingle), nbJalons (OR_NB_JALONS : 2 à 4 ; 0 pour toute autre épingle), x1, y1, x2, y2, x3, y3, x4, y4 (OR_X1 : les cellules des jalons d'une Route dans l'ordre du tracé, −1 au-delà de nbJalons et pour toute autre épingle ; l'origine de la Route, à l'état, ne s'écrit pas ; pour une Route, tenues, sans progrès, seuil et reste parlent du jalon courant, le champ 9 donne sa cellule et le type 4 : tâche S1-2a1, SPEC S1 § 2.8), seuil (cellules à tenir pour que l'épingle se libère : min(8 ; cellules du gisement), 1 pour Explorer ; pour une Route, min(8 ; cellules du gisement) au dernier jalon sur un gisement révélé, 1 à tout autre ; 0 sinon ; Tenir sur un gisement non vide : le seuil de Prendre, qui ne la libère pas), reste (tics avant l'usure ; −1 : elle ne s'use pas ; pour une Morsure, sous `usureMorsure`, les tics depuis son dernier progrès vont dans « sans progrès » et ce qui lui reste ici, lot S1-1f). **Un Relier** (tâche S1-2a2, décision 158 d) relit ces colonnes : jalonCourant, ses cellules déjà poussées ; nbJalons et seuil, les cellules de son passage (1 à 20) ; x1, y1 et x2, y2, ses deux bouts, cellules du corps à la pose ; x3, y3, x4, les pas du passage depuis le premier bout, dix par entier, trois bits chacun, le premier aux bits bas (codes PAS_X et PAS_Y de trame-format.js ; nbJalons + 1 pas) ; y4 (OR_TENU, décision 164 f, tâche S1-2a3 ; −1 avant), 1 dès la jonction : le passage est ouvert et cet Appel le tient ; 0 tant qu'il se pousse, ou de nouveau après un passage refait ; tenues à 0 ; reste, ce qui lui reste avant l'usure, −1 une fois tenu. Tenu, jalonCourant sous nbJalons dit que des cellules sont mortes et se repoussent. **Un Appel (2, Explorer) ou une Morsure (5)** (décision 212 a, lot T2b-7) écrit à x4 (OR_SUIT) le cœur de rivale qu'il vise : 1, l'épingle le suit tant que le joueur le voit ; 0, il est sorti de vue, elle reste à la dernière case vue ; −1, elle ne vise aucun cœur. `cheminRelier(vue, r)` (src/interface/relier.js) en refait le chemin | Int32 × 6 × 17 | 408 | 17 448 + 78N |
| 48 | Échéances | `echeances` : ce qui est daté dans la partie du joueur, 8 lignes au plus, triées par tEffet, puis genre, puis x (sprint S1, lot S1-1c ; colonnes EC_* de trame-format.js) : genre (GENRES_ECHEANCE : 1 examen de l'objectif, 2 fin d'une ronde, 3 fenêtre de raid, 4 faim d'un cœur, 5 usure d'une épingle, 6 fin d'un scellé, 7 fin du verrou d'un organe, 8 retour de cran, 9 fin du lieu, 10 éclosion ; 0 ligne vide), tDebut, tEffet (des tics), x, y, etat. Le lot S1-1c n'écrit que le genre 4 (les autres viennent avec la frise, T2) : une ligne par cœur affamé du joueur, tDebut la fin de pouls de sa première faim, tEffet le tic de sa marche si la faim dure, ou −1 si le cœur n'ira nulle part : le lieu le garde en place (`coeurFixe`, décision 155 c), il est déjà à sa cible, rien n'est absorbé, un autre corps est à 6 cellules au plus ou une commande le déplace (`coeurIrait` de coeur.js, décision 157 e) (le premier pas de faim, tic ≡ pasFaim − 1, où elle compte 3 pouls), x et y sa cellule, etat ses pouls de faim d'affilée (1 à 3 ; 3 : il marche, tEffet son prochain pas) | Int32 × 8 × 6 | 192 | 17 856 + 78N |
| 49 | Budget du pouls | `budget` : les comptes du joueur à la dernière fin de pouls, tic ≡ 59 (mod 60) (sprint S1, lot S1-1c ; budget.js ; colonnes BP_*), 0 avant la première : revenu S, entretien S (négatif) et surplus S (ceux du champ 12, entiers), P stocké (la grandeur que lit l'objectif `stock` de Carmin : réserves, stocks mobiles, chantiers et trésors du corps relié à un cœur non provisoire), P pourri pendant ce pouls, P en Citerne (la part du P stocké dans les cellules de Citerne), pouls d'affilée où le trésor S du cœur de rang 0 finit à 90 % de son plafond au moins, pousse du corps (BP_SEUL, lot S1-1f, décision 154 c, écrite à chaque trame et non au pouls : 0 le lieu n'a pas `pousseChoisie`, 1 sans attrait le corps va partout, 2 il suit l'odeur d'un flocon, 3 il ne prend que le flocon qu'il touche ; avant ce lot, réservé, 0). Les trois colonnes de P valent 0 à un seul nutriment | Float32 × 8 | 32 | 18 048 + 78N |
| 51 | Vivres de la rivale | `vivres` : où en est le cœur de la rivale que vise l'objectif (décision 162 e du J3, § 0.44 ; colonnes VI_* de trame-format.js ; Premier contact) : le cœur que le joueur presse le plus, sinon le moins nourri (jamais un cœur provisoire tant qu'elle en a un vrai, décision 175) ; x, y (sa cellule, −1 et −1 tant que le joueur ne l'a pas révélée), reste (ce qui reste à manger sous le corps qui le porte, tous nutriments, arrondi au-dessus ; 0 : il ne mange plus, la règle même du siège, sans masque de pénombre), flocons (ceux qui le nourrissent, un bit par gisement : 1 << son numéro du champ 7), faim (1 quand les vivres de la rivale sont à 200 ou moins, ou quand une baisse en une fois lui a pris plus de la moitié de ses vivres, 100 au moins, jusqu'à ce qu'elle en ait regagné 100 : décision 164 c ; elle va manger ailleurs), rang du cœur ; −1 partout hors de l'objectif rivale, dans un lieu sans la donnée `conduite: 1`, et sans cœur vivant | Int32 × 6 | 24 | 18 080 + 78N |
| 52 | Chemins des cœurs | `chemins` : le chemin que chaque cœur du joueur a devant lui (décision 172 c du J3, § 0.54 ; colonnes CM_* de trame-format.js ; la flèche du cœur le trace), une ligne par cœur, dans l'ordre du champ 11 : pas (CM_PAS : leur nombre jusqu'à la cible que la règle vise à cet instant, 80 au plus, la suite n'est pas écrite ; le champ 11 garde celle du dernier pas ; 0 si le cœur ne marche pas à cet instant : faim sous 3, `coeurFixe`, un autre corps à 6 cellules au plus, rien d'absorbé, ou arrivé), puis ses pas depuis sa cellule (CM_PREMIER et la suite), dix par entier, trois bits chacun, le premier aux bits bas (codes PAS_X et PAS_Y, comme au champ 50). C'est le plus court chemin dans le corps, par les fonctions mêmes de la marche de faim (coeur.js, `cheminDuCoeur`) : le premier pas est celui que la règle fera si le corps ne change pas d'ici là. Pendant un déplacement ordonné (décision 186 b, § 0.68), le chemin est celui de l'ordre, jusqu'à la cellule où le joueur envoie le cœur, à toute faim et dans tout lieu, par les fonctions mêmes de sa marche (coeur.js, `cheminOrdonne`), et l'entier CM_PREMIER porte CM_ORDONNE (1 << 30, un bit que les dix pas n'emploient pas) ; 0 pas s'il ne reste aucun chemin. Le champ 11 garde la cible de la faim : les propositions et l'observateur la lisent | Int32 × 4 × 9 | 144 | 18 104 + 78N |
| 53 | Portée de la Lame | `porteeLame` : par cellule, où un trait de la Lame du joueur est accepté chez une rivale à cet instant (décision 172 c, point 2 ; bits PL_* de trame-format.js) : 1 (PL_TRAIT), un trait qui passe ici suffit ; 2 (PL_BOUT), un trait qui commence ou finit ici suffit (un mur ; ou partout, dans un lieu sans `pousseChoisie`, qui ne lit que les deux bouts) ; 4 (PL_BRAS), la cellule est dans le couloir d'une de ses Morsures qui a pris. Écrit par le juge même du refus « hors territoire » (coupe.js, `porteeLame` et `caseAcceptee`) : l'écran l'éclaire Lame armée et juge le trait avec lui. Ces trois bits, 0 partout tant que la notion `coupe` n'est pas ouverte. 8 (PL_PLAIE, décision 185) : cette pointe du joueur vise une cellule où une plaie refuse une naissance ; écrit par la règle même (coupe.js, `plaiesVisees`, avec `front` et `bdir` comme la croissance et la fin de plaie de `naissanceCicatrice`), sans rien changer à l'état ; seulement sur les cellules du joueur ; aucune conduite ne le lit, l'écran le lit pour dire ce qui arrête un Appel (arret.js), le champ 28 n'en donne que le temps. 16 (PL_SANS_APPEL, décision 205 c) : aucun nouvel Appel du joueur ne part de cette cellule à lui, déliée ou d'un bras qui se rétracte (intention.js, `cellulesSansAppel`, comme `depart` de passage.js) ; seulement là où un Appel va droit (`appelDroit`) ; l'écran le lit pour que l'aperçu d'un Appel parte du bras qui servira (passage-appel.js, `apercuAppel`). 32 (PL_SOL_EN_PLAIE, décision 211-5) : une plaie refuse toute naissance dans cette cellule libre, qu'une pointe la vise ou non (coupe.js, `solEnPlaie`) ; aucune conduite ne le lit, l'écran le lit pour dire ce qui arrête un Appel dont aucune pointe ne vise la plaie, et qu'un Appel ne recoud pas encore une boucle que le scalpel vient de couper (décision 211-6). 64 (PL_RENDUE, décisions 204 a et 221 e) : cette cellule du joueur est d'un bras qui se rétracte (rendre.js, `cellulesRendues`), coupe ouverte ou non ; l'écran le lit pour offrir [Poussée] quand seul ce bras-là est à l'épingle (offre.js) | Uint8 × N | N | 18 248 + 78N |
| 54 | Coups du joueur sur la rivale | `coups` : ce que tes coupes et tes Morsures ont pris à la rivale que vise l'objectif, depuis le début de la partie (décision 194 d du J3, § 0.76, 167 entière ; colonnes CJ_* de trame-format.js ; lu par la carte de fin), mesuré par la règle au tic même (`src/logique/coups.js`) et recopié : tes coupes acceptées chez elle (CJ_COUPES ; −1, leur nombre est inconnu : une partie reprise d'une sauvegarde d'avant ce champ), les cellules qu'elles ont tuées (CJ_TUEES), celles de ces coupes qui ont pris du S à l'un de ses cœurs (CJ_UTILES) ; puis deux coups, genre (GENRES_COUP : 1 une coupe, 2 une mort sous ta Morsure ; 0 aucun), tic (−1 sans) et S pris, arrondi comme le reste du champ 51 : le dernier (CJ_DERNIER_GENRE, CJ_DERNIER_TIC, CJ_DERNIER_S), celui qui a pris les derniers S de son cœur, effacé dès que chacun de ses cœurs a retrouvé de quoi manger, sauf pendant qu'elle est à ta merci ; et le plus fort (CJ_FORT_GENRE, CJ_FORT_TIC, CJ_FORT_S). Ce qu'un coup prend : le S sous les cellules que ce cœur atteint juste avant, moins juste après, le reste du monde égal ; au cœur qu'il laisse le moins nourri. −1 partout hors de l'objectif rivale et dans un lieu sans la donnée `conduite: 1` | Int32 × 9 | 36 | 18 248 + 79N |
| 55 | Comptes du gain | `comptes` : d'où vient le gain du joueur, flocon par flocon, et ce qui lui a été ôté, au dernier pouls fini (décision 194 b, § 0.76 ; comptes.js ; colonnes CG_* de trame-format.js ; le panneau Économie en nomme la cause d'une chute) ; des S non arrondis, tous positifs, écrits au même tic que les lignes du champ 18, 0 avant le premier pouls. 0 à 31 (CG_FLOCONS, CG_NB_FLOCONS) : le sucre que son corps a tiré de chaque flocon, rangé par son numéro du champ 7 (GI_NUMERO ; leur somme est la ligne 0 du champ 18 ; le débit GI_DEBIT, lui, compte toutes les souches). 32 et 33, le contact : ce qu'il a cédé (CG_CEDE), ce qu'il a pris (CG_PRIS). 34 à 38, ce qui est tombé au sol ou s'est brûlé : dans tes coupes (CG_COUPE), dans celles d'une autre souche (CG_COUPE_ELLE), avec des cellules mortes sans voisine (CG_ISOLEE), au scalpel (CG_SCALPEL), aux pas d'un cœur que tu as déplacé (CG_COEUR). 39 et 40 : ce qu'un morceau coupé des cœurs a brûlé (CG_DELIE) et ce qu'une branche rendue a brûlé (CG_RENDUE), deux parts des lignes 4 et 5 du champ 18. 41 à 43, trois autres parts de la ligne 4 : brûlé sous la lampe (CG_LAMPE ; 37 n'est que le scalpel), le prix d'une carte exprimée (CG_GENE), ce que la carte d'une cellule brûle ensuite (CG_AUTRE : le second prix de l'Éclaireuse, le cœur du Quorum, le Trésor gonflé) ; le sel a son champ, 46. Aucune règle ne les lit | Float32 × 44 | 176 | 18 284 + 79N |
| 56 | Chemins de la Poussée | `cheminsPoussee` : le chemin d'une Poussée du joueur, cellule par cellule (décision 182 a à c du J3, § 0.64 ; lot T2b-1a ; colonnes PP_* de trame-format.js), deux lignes : la Poussée en cours, puis (PP_APERCU) celle que l'aperçu joue, écrite par `republierTrame` comme le champ 45 et 0 hors de lui. Épingle (PP_EPINGLE) ; cellules du chemin, celles déjà nées comprises (PP_N : 0 sans chemin) ; celles déjà nées (PP_FAITES) ; prix d'une cellule et somme déjà payée, en millièmes de S (PP_PRIX, PP_PAYE) ; tic de fin (PP_FIN) ; à l'aperçu refusé pour son chemin, la raison (PP_RAISON : 36 à 40, 0 sinon) et son détail (PP_DETAIL : 38, le tic où la plaie se referme ; 39, le numéro de la rivale) ; puis ses cellules, y·W + x, 22 au plus (PP_PREMIER et la suite, 0 au-delà). C'est la ligne même de la règle (poussee.js, `ecrireChemin`) : l'aperçu est le chemin que la commande prendrait à ce tic. Un chemin que le jeu bouche se refait en cours de route, et la ligne suit. Celle d'une rivale n'y est jamais : le joueur ne voit pas ce qu'elle vise | Int32 × 2 × 30 | 240 | 18 460 + 79N |
| 58 | Seconds cœurs et cœur pressé | `seconds` : les parts d'un corps coupées de leur cœur à qui la règle promet un second cœur (décision 203 d du J3, § 0.85 ; lot T2b-5 ; colonnes SC_* de trame-format.js), 8 lignes au plus, celles du joueur d'abord ; une ligne de zéros est vide. Organisme (SC_ORG) ; état (SC_ETAT, ETATS_SECOND : 1 un cœur y naîtra, 2 aucun flocon sous elle, il ne naîtra pas tant que c'est vrai, 3 quatre cœurs déjà, 4 le second cœur d'une rivale bat, et son vrai cœur aussi, 5 il bat, son vrai cœur est mort, et il compte pour la merci (le champ 51 en montre un) ; ceux du joueur sont au champ 11) ; place (SC_X, SC_Y) : où il naîtrait à cet instant, la cellule aux plus grosses veines ; tic où il naîtra si rien ne change (SC_TIC : 180 tics après la coupure ; celui d'une rivale, 180 tics après le dernier pas de contact où l'adversaire a touché cette part, décisions 210-3 et 215 b, lot T2b-7 : il recule alors de dix tics par seconde ; 0 aux états 4 et 5) ; cellules (SC_CELLULES) ; 1 si le joueur les voit toutes (SC_ENTIERE) ; 1 si une coupe l'a détachée, 0 si elle s'est usée ou rompue (SC_COUPEE, juste tant qu'une autre coupe n'a pas touché cet organisme). La règle même le dit (coeur.js, `partsPromises`). D'une rivale, seulement ce que le joueur voit : pas de ligne sans une cellule révélée, SC_CELLULES compte les révélées, et la place est la révélée la plus proche. `presse` : ta force contre le cœur du champ 51, une fois vu (colonnes PR_*) : des cellules de la rivale qui le touchent, et de la sienne (décision 210-2, lot T2b-7), celle que les tiennes sont le plus près de faire céder (PR_X, PR_Y), combien des tiennes la touchent (PR_CELLULES), leur force et sa tenue au dernier pas de contact, en centièmes de S par seconde (PR_FORCE, 0 au moins, et PR_TENUE), et 1 si la force passe la tenue (PR_PRESSE : ce pas compte pour la merci, traiter.js) ; −1 partout sinon | Int32 × 8 × 8 ; Int32 × 6 | 280 | 18 700 + 79N |
| 59 | Passages des Appels | `passages` : par épingle du joueur, dans l'ordre du champ 9, le bras qui la sert et le chemin qu'il suit (décision 199 b du J3, § 0.81 ; lot T2b-1c ; passage.js ; colonnes PS_* de trame-format.js) : le bout de ce bras (PS_TETE_X, PS_TETE_Y : la cellule du corps d'où il la rejoint au plus court, relevée une fois par seconde), puis les sommets de son passage, x et y, de son départ à l'épingle, 8 au plus (PS_PREMIER et la suite) : une ligne brisée, droite entre deux sommets. −1 au-delà, et partout pour une épingle sans passage : une Route et un Relier (le champ 50 les porte), une Morsure, un Tenir qui n'attire pas, un lieu sans `appelDroit`. Le passage est celui de ce que le joueur a vu : une rivale dans l'ombre n'y ferme rien. Ceux des rivales n'y sont jamais | Int32 × 18 × 6 | 432 | 18 980 + 79N |

Une trame fait **79·N + 19 412 octets** (cahier du jalon 3, § 3.1, avec l'errata de la décision 85 d, le champ 46 de
la décision 92 e, le champ 47 de la décision 148 b : les champs 36 à 47, écrits à tout acte, à 0 ou −1 à K = 1, hors de
l'acte II ou hors de l'objectif rivale ; et les champs 50, 48, 49, 51 à 56, 58 et 59 du sprint S1 ; 57, à un autre lot) : 1 046 096 octets (1,0 Mo) dans un lieu de
114 × 114 (N = 12 996), et 873 876 octets à Éveil (N = 10 816). Avant les décisions 203 et 199, la trame faisait 79·N + 18 700 octets
(1 045 384 et 873 164) : le champ 58 commence là, le champ 59 à 79·N + 18 980. Avant les décisions 182 et 194,
la trame faisait 79·N + 18 248 octets (1 044 932 et 872 712) : le champ 54 commence là. Avant la décision 172, la trame faisait 78·N + 18 104 octets
(1 031 792 et 861 752) : le champ 52 commence là. Avant la décision 162, la
trame faisait 78·N + 18 080 octets (1 031 768 et 861 728) : le champ 51 commence là. Avant le lot S1-1c, la trame faisait 78·N + 17 856 octets
(1 031 544 et 861 504) : les champs 48 et 49 commencent là. Les champs 1 à 47 font 78·N + 17 448 octets (avant S1, la
trame entière : 1 031 136 et 861 096 octets) ; le champ 50 commence là, et les champs 48 et 49, réservés au lot S1-1a, le
suivent : un champ se lit par son nom ou son numéro, pas par son rang. Les champs 1 à 46
font 78·N + 17 432 octets (avant le lot V1 du J3, la trame entière : 1 031 120 et 861 080 octets) ; le champ 47 commence
là. Les champs 1 à
45 font 78·N + 17 420 octets (lot I2) ; le champ 46 commence là. Les champs 1 à 38 font 76·N + 14 972 octets (76·N +
14 588 avant les colonnes RE_EQ_0 à RE_EQ_2 de la décision 82 d du J3) ; le champ 39 commence là. Les champs du J2 (1 à 35) font **63·N + 13 820 octets** (cahier du jalon 2, § 3.5 ; au J1, 59·N +
9 796) : 832 568 octets à 114 × 114, 695 228 à Éveil ; le champ 36 commence là. B = 9 796 + 59N est le début du champ 20.
Errata du lot U1a du J3 (décision 125 b) : le champ 14 passe de 4 à 6 Int32 (OB_GISEMENT et OB_ETAPE), ce qui décale de
8 octets tous les champs qui le suivent ; avant, la trame faisait 78·N + 17 424 octets (1 031 112 à 114 × 114, 861 072 à
Éveil), les champs du J2 63·N + 13 812 (832 560, 695 220), le J1 59·N + 9 788, et B valait 9 788 + 59N.
Les champs 39 à 42 sont réservés par le lot I2 à leur place et à leur taille (à 0) ; leurs lots les écriront. Le lot E4 écrit
le champ 41 (−1 en colonne piste de chaque ligne vide, hors des lieux à sites compris). Le lot R4 écrit le champ 40 (ι du
Phage). Le lot R6 écrit le champ 39 (relations ; décision 116 d), à sa taille.
Le lot R9 (raid de Carmin, J3-34) y écrit les colonnes 12 à 14 de la ligne de chaque rivale (RL_RAID_PHASE,
RL_RAID_PONT, RL_RAID_TA de trame-format.js) : la phase du raid (1 annoncé, 2 Poussée, 3 Morsure et coupe 1, 4 coupe 2,
5 fin, en attente du verdict ; 0 sans raid), la cellule du pont visé et t_A ; 0 sans raid. Au champ 24, le raid est une
ligne de genre 10 (GENRES_INTENTION.raid) : x, y l'épingle du raid, cible 1, t_effet t_A + 180, de la trame du tic t_A à
celle du tic t_A + 360 compris.

**Le J2 (lot 0a, tâche 1).**
- *Masque de pénombre.* Sur une cellule non révélée à l'organisme 1, les champs 2, 3 (0, sauf mur 255), 5, 20, 21 et 34 ne
  montrent rien d'une autre souche. Le compte de cellules vivantes du champ 1 est celui des cellules du joueur et des
  cellules révélées. Les lignes des champs 24 et 32 dont la cible ou la puce est cachée sont vides, sauf le télégraphe d'un
  acte contre le joueur. `tests/trame-j2.test.mjs` change une cellule d'Azur non révélée et compare la trame, octet pour
  octet.
- *Taches floues.* Un gisement dont `monde.etatJ2.sansTache[numero]` vaut 1 n'a pas de ligne au champ 8 tant qu'il n'est
  pas révélé ; révélé, il s'écrit au champ 7 comme les autres.
- *Champs écrits depuis l'état déclaré* (§ 3.7) : à 0 tant que leur règle manque. Le champ 22 et le champ 31 (sauf
  « republiée ») ne sont écrits que par `republierTrame` (fantôme, carte), à 0 dans la trame d'un tic.
- *Événements du J2* : tous les organismes (au J1, les événements des organismes 2 à 4 n'entraient pas dans la trame) ;
  les codes 1 à 21 gardent leur règle du J1.
- *Choix* (lot 0a) : les champs mixtes (26, 30, 31, 33, 34) sont faits de deux parties qui se suivent, l'une après
  l'autre et non ligne par ligne ; au champ 34, les 64 indices, puis les 64 couples (R, N). Le champ 28 est une seule
  partie de 20 lignes de 4 valeurs (4 mercis, puis 16 cicatrices), le champ 35 une seule partie de 12 lignes de 3. Une
  ligne du champ 23 est à −1 tant que la souche n'a aucune cellule révélée au joueur (« jamais vue » demanderait une
  mémoire de plus ; voir le rapport du lot 0a, tâche 1).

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
| refus | 14 | commande (1 appeler, 2 remplacer, 3 rappeler, 4 couper, 5 regler, 6 deplacerCoeur, 7 autre, 8 rendre, 9 pousser, 10 mordre, 11 traiter, 12 exprimer, 13 pioche, 14 retenue ; lot R6 : 15 accepter ; lot E4 : 16 vouer, 17 fermer, 18 ouvrir ; sprint S1 : 19 prioriser) | raison (1 notion fermée, 2 aucun jeton, 3 cœur, 4 commande inconnue, 5 invalide, 6 verrou, 7 épingle inconnue, 8 organisme inconnu, 9 organisme mort, 10 hors de portée, 11 hors territoire, 12 lieu gagné, 13 exclu, 14 pas à merci, 15 déjà épargnée, 16 structure inconnue, 17 trésor vide, 18 cible invalide, 19 pas de pioche, 20 expression en attente ; J3, lot E2 : 29 greffe exclue, 30 allèle non acquis ; lot E4 : 31 site pas mûr ; lot R6, le Troc : 21 y changé, 22 Troc refusé, 23 pas de contact, 24 Humeur insuffisante, 25 pas de proposition, 32 trésor insuffisant ; lot R7 : 28 pacte en cours ; lot R8 : 26 fusion impossible, 27 fusion déjà faite ; sprint S1, lot S1-1b : 34 ordre invalide (tâche S1-2a1 : aussi un ordre que le lieu ferme, une liste de jalons mal formée, un jalon dans un mur) ; tâche S1-2a1 : 33 jalon hors de portée (tâche S1-2a2 : ou passage d'un Relier de plus de 20 cellules) ; lot S1-1f : 35 déjà là, décision 154 f ; lot T2b-1a, décision 182 b, le chemin d'une Poussée est bouché : 36 le bras y est déjà, 37 ce bras est coupé du cœur, 38 une plaie est encore fraîche, 39 une rivale ou son contact, 40 un mur, 41 un bras qui se rétracte) | épingle ou 0 ; raisons 36 à 41 : 38, le tic où la plaie se referme, 39, le numéro de la rivale, 0 pour les autres ; raison 33 : le rang du jalon refusé, de 1 à 4 (tâche S1-2a1), ou, pour un Relier, les cellules du passage, 21 au moins (tâche S1-2a2) ; raisons 29 à 32, et 34 : l'organisme refusé (pour 34 d'un Relier, plus 16 fois sa cause, CAUSES_RELIER : 1 pas deux bras, 2 aucun passage, 4 déjà reliés de près, 5 deux parts détachées ; l'organisme se lit donc `a3 & 15` ; pour 34 d'une Route, le rang du jalon ne passe pas dans la trame : l'aperçu, `src/interface/route.js`, le dit ; décision 106 d du J3, lot I3b ; l'écran n'annonce que celles du joueur, a3 = 1) ; raison 3 d'une coupe : la cellule du cœur qui l'a arrêtée, 0 sans elle (décision 203 d du J3) |
| structure | 15 | genre (1 premier, 2 naissance, 3 fin, 4 retour, 5 classe, 6 reseau) | identité | type codé comme au champ 15 |
| debordement | 16 | type (1 stock, 2 solveur, 10 et suivants : DEBORDEMENTS des structures dans leur ordre) | org | — |
| objectifAtteint | 17 | objectif | progrès | — |
| floconTenu | 18 | gisement | — | — |
| premierTronc | 19 | identité | puce (indice de cellule) | — |
| lieuGagne | 20 | — | — | — |
| lieuPerdu | 21 | cause (1 fin datée, 2 plus de cellule, 3 plus de cœur, 4 objectif manqué) | — | — |
| coeurAMerci | 22 | cœur (rang) | org du cœur | org attaquant |
| sortAnnonce | 23 | org qui décide | acte (1 dévorer, 2 épargner) | tEffet |
| annonce | 24 | genre (1 prélèvement, 2 lampe) | tEffet | cible |
| intervention | 25 | genre | cellules touchées | matière ôtée, en millièmes de S |
| marque | 26 | catégorie (1 à 7) | fait (§ 3.10.15) | org |
| piocheOuverte | 27 | nombre de cartes | 1 passable (une pioche de l'acte II), 0 à la première pioche (lot E3b) | numéro de la pioche dans le lieu (1 pour la première de l'acte II du lieu ; 0 à la première pioche, La lampe) |
| telegraphe | 28 | org | genre (codes du champ 24) | tEffet |
| poussee | 29 | org | épingle | quantité, en millièmes de S |
| retracte | 30 | org | identité de structure (0 : une branche morte, par sa cellule) | cellules |
| entaille | 31 | org coupé | cellule (indice) | — |
| expression | 32 | org | locus, ou 8 + case pour une greffe (décision 97 e du J3, lot I3) | allèle, ou le numéro de la greffe |
| humeur | 33 | org | valeur | cause (1 Morsure, 2 coupe, 3 chevauchement, 4 retour vers 0, 5 Épargner ; lot R6 : 6 Troc ; lot R7 : 7 Tribut, 8 Pacte rompu) |
| devore | 34 | org dévoré | par | — |
| epargne | 35 | org épargné | par | — |
| contactNoue | 36 | org | autre org | — |
| merciLeve | 37 | cœur (−1 s'il est mort) | org | — (décision 159 c du J3 : aussi au premier pas sans pression, pour un cœur du joueur à la merci d'une rivale ; son sort quitte le champ 24 au même tic) |
| typeEnAttente | 38 | cellule | type visé | org, toujours 1 (décision 73 f du J3 : un changement de type qui attend depuis plus de 20 pouls, publié une fois au 21e pouls d'attente ; champ attenteType, en tics ; seul celui du joueur entre dans la trame, Choix du lot C2) |
| lysat | 39 | gisement (numéro dans le lieu) | nutriment | — (J3-05, lot C2 : la colonie vidée devient un lysat stérile) |
| raidAnnonce | 40 | rivale | cellule du pont visé (indice) | tEffet = t_A + 180, le tic de la Poussée (lot R9, partie 2 § 2.8 ; J3-34) |
| raidFini | 41 | rivale | 1 sauvé, 0 tombé | pertes : cellules du joueur à ≤ 3 de l'épingle du raid perdues de t_A + 240 à t_A + 360 (lot R9 ; publié à t_A + 420) |
| trocPropose | 42 | rivale | k1 + 4·k2 + 16·x (elle donne x de k1, demande y de k2) | y (lot R6, partie 2 § 3.3 ; encodage : Choix du lot R6) |
| troc | 43 | rivale | k1 + 4·k2 + 16·x, vu du joueur (il donne x de k1, reçoit y de k2) | 4·y + gain d'Humeur de la rivale (0 à 3) (lot R6 ; Choix du lot R6) |
| tribut | 44 | rivale | k1 + 16·x (le joueur donne x de k1) | gain d'Humeur de la rivale (0 à 3) (lot R7, partie 2 § 3.4 ; encodage : Choix du lot R7) |
| pacte | 45 | rivale | fin du Pacte (premier tic hors Pacte) | — (lot R7, partie 2 § 3.5) |
| pacteRompu | 46 | rivale | — | — (lot R7 : une Morsure ou une coupe du joueur rompt le Pacte ; l'Humeur −6 suit, cause 8) |
| fusion | 47 | rivale | cellules passées au joueur | min(65 535 ; round(S)) + 65 536·min(32 767 ; round(P)), le trésor ajouté (lot R8, partie 2 § 3.6 ; encodage : Choix du lot R8) |
| mortPhage | 49 | cellules mortes du Phage depuis le pouls d'avant (toutes souches) | — | — (lot R4, J3-22 : publié une fois par pouls, au tic ≡ 59 mod 60, s'il y en a) |
| siteNe | 50 | site (0 à 31) | type de structure | org, toujours 1 (lot E4 : un site d'organe naît ; ceux du joueur seulement) |
| siteMur | 51 | site | cartes : c1 + 8·c2 + 64·c3 (codes des vocations, 0 sans carte) | org, toujours 1 |
| voeu | 52 | site | vocation | org, toujours 1 |
| organeActif | 53 | site | vocation | org, toujours 1 (80 % de l'empreinte au tissu organe) |
| organeEtiole | 54 | site | vocation | org, toujours 1 (5 pouls de suite sous 0,3) |
| sphincter | 55 | site | 1 fermé, 0 ouvert | org, toujours 1 |
| piochePassee | 58 | numéro de la pioche dans le lieu | — | — (lot E3b, J3-43, décision 120 g : une pioche de l'acte II passée ; aucune marque) |
| coeurSuccede | 59 | cœur (rang) | cellule | org (décision 68 a du J3 : la succession d'un cœur provisoire, décision 63 e ; les codes 40 à 58 sont ceux des lots suivants de l'acte II) |
| epingleUsee | 60 | épingle | org, toujours 1 | cible (indice de cellule) (sprint S1, § 2.4 : une épingle du joueur retirée faute de progrès, son jeton libre ; 56 et 57 restent réservés) |
| rupture | 61 | org, toujours 1 | cellule morte (y·L + x) | cause : 1 atrophie (entretien), 2 coupe du joueur, 3 coupe étrangère, 4 prélèvement du scalpel, 5 Morsure (au contact, une Morsure de la rivale posée à 6 cellules ou moins), 6 mort d'un cœur, 7 usure (au contact, sans elle ; décision 163 g) ; 0 une mort que la table ne nomme pas (lampe, Phage, branche rendue) (sprint S1, § 2.16) |
| morsureUsee | 62 | épingle | org, toujours 1 | cible (y·L + x) (sprint S1, lot S1-1f, décision 154 e : une Morsure du joueur tombée faute d'effet, son jeton libre) |
| relie | 64 | épingle | tenu, toujours 1 (décision 164 f ; avant, org, 1 aussi) | une cellule du passage, son milieu (y·L + x) (tâches S1-2a2 et S1-2a3 : le passage d'un Relier du joueur est poussé en entier, il est ouvert ; l'épingle et son jeton restent, et le tiennent jusqu'à [Lever] ; l'écran dit « passage ouvert », jamais « boucle fermée ») |
| relierTombe | 65 | épingle | cause (CAUSES_RELIER : 1 un bras perdu, 2 plus aucun passage, 3 le passage refait dépasse 20 cellules) | une cellule du passage perdu, son milieu (y·L + x) (tâche S1-2a2 : l'ordre du joueur tombe, son jeton est libre) |
| odeurSuivie | 66 | épingle (0 : une cible qui attend la fin de son verrou) | gisement (numéro du lieu) | nouvelle cible (y·L + x) (décision 161 k du J3, tâche S1-2c3 : l'Appel du joueur posé sur une odeur devient Prendre sur le flocon révélé, même épingle, même jeton ; lot T2b-1b : le dernier jalon d'une Route aussi) |
| coeurHorsDeVue | 67 | épingle (0 : une cible qui attend la fin de son verrou) | 0 | la cellule où elle reste (y·L + x), la dernière où il a vu ce cœur (décision 212 a du J3, lot T2b-7 : un Appel ou une Morsure posé sur le cœur d'une rivale le suit tant que le joueur le voit) |
| annonceTombee | 63 | org | cellule annoncée (y·L + x) | genre (GENRES_INTENTION) (décision 162 f du J3 : une Morsure, une coupe ou une Poussée annoncée par une rivale et refusée à son échéance ; sous la donnée `conduite` du lieu) |

Les organismes sont numérotés de 1 à 4, les cœurs par leur rang dans coeurs[] (de 0 à 3), et les gisements par leur
numéro dans le lieu (F0 = 0), qui vaut le numéro du monde moins 1 (§ 4.2).


### `rupture` et `delie` (sprint S1, § 2.16 ; `src/logique/rupture.js`)

`rupture` part au tic de la mort qui sépare une partie du corps du joueur de son cœur ; `delie` (inchangé : a1 organisme,
a2 corps, a3 cellules) part au tic ≡ 9 (mod 10) suivant, quand les corps sont recomposés. L'écran apparie une `rupture` et
le `delie` qui la suit sous 10 tics. C'est le même pouls, sauf au prélèvement du scalpel : il tombe à la fin du dernier tic
d'une ronde (3 599, 5 399), après la recomposition de ce tic, et son `delie` part au tic 9 du pouls suivant (3 609, 5 409) : la première dit où et pourquoi, le second combien de cellules sont perdues.

- Une cellule morte publie une `rupture` au plus, même si elle détache deux morceaux. Plusieurs cellules mortes au même tic
  (une coupe, un prélèvement) publient une `rupture` par morceau détaché : la cellule morte par où le cœur atteignait ce
  morceau, au bord de lui.
- Un corps déjà délié qui se rompt encore ne publie que son `delie`.
- Relais : quand le cœur de rang 0 meurt et qu'un autre prend son rang, `rupture` porte la cellule du cœur mort et la cause
  6, que le corps se sépare ou non. Un cœur mort l'emporte sur ce qui l'a tué.
- Une diagonale fermée par la naissance d'une cellule d'une autre souche délie sans mort : `delie` part seul.

## Écriture (`src/logique/trame.js`)

- `creerEcrivain(monde, tampons)` fait une fois les vues typées de chaque partie de la trame sur chaque tampon (un
  ArrayBuffer d'au moins `tailleTrame(W, H)` octets, 79·N + 19 412) ; ensuite, rien n'est alloué.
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
  empreinte), arrondi à l'entier, sinon le nombre de cellules. Depuis la décision 59 du cahier du jalon 2 (J2-43 b), ce
  rangement est fait par la passe des structures de l'organisme 1 (`structures/selection.js`, dans les tableaux de travail
  des structures : `selLignes`, `selRang`, `selN`), refait après une restauration et après une copie de monde, et la trame
  ne fait que le recopier : la trame, écrite à chaque tic, était désoptimisée à la première structure confirmée du joueur
  et au premier départage de puces ; la passe, elle, est chauffée sur de vraies pistes. Ce n'est pas un état : il se
  déduit des pistes.
- **Tronçons épais.** La passe des structures range les tronçons dans `org.troncons`, champ déclaré de l'organisme
  (`rangerTroncons` de structures/installation.js : `couperTroncons` avec Dmin 16 ; débit = moyenne sur les arêtes entre
  cellules successives de 6·Σ_k |Qm_k| ; classe par D moyen : veine < 100, tronc < 900, artère ≥ 900) ; la trame les
  recopie à chaque tic. Une ligne : x0, y0 (première cellule), x1, y1 (dernière), débit, classe.
- **Délié.** n compte les corps du joueur dont les cellules ont `tDelie` ≥ 0 et qui en ont au moins 3 (champs `corps` et
  `tDelie`, recalculés aux tics ≡ 9) ; x est `bilan.delie[0]`, la perte affichée des corps déliés sur le dernier pouls.
- **Acte II (champs 36 à 38).** `ecrireJ3` écrit les champs 36 et 37 sur les cellules vivantes du joueur (0 ailleurs) ;
  à K < 2 ils restent à 0, remis à 0 une fois par tampon. Le champ 38 a une ligne par ligne du champ 7 : `ecrireRetenueTrame`
  (retenue.js) y écrit le cran, le plafond et N au tic, puis l'équilibre, l'épuisement et le prévu de l'aperçu
  (`retenueSuivi`, recalculé en fin de pouls et au tic de la commande `retenue`), puis N* de chaque cran (la demande du
  dernier pouls bornée par le plafond du cran, comme `apercuRetenue`) ; −1 partout sans colonie. Aucun nombre à virgule n'y passe par un appel de
  fonction (pas d'allocation).
- **Acte II (champs 39 à 45, lot I2).** 42 reste à 0 ; le lot R6 écrit le champ 39 (`ecrireRelations`, sans allocation ; tout à 0 à l'acte I) ; le lot E4 écrit le champ 41 (`ecrireSitesTrame`, sans
  allocation) ; le lot R4 écrit le champ 40 (round(255·ι) sur les cellules révélées au joueur et tenues ; remis à 0 une
  fois dans un monde sans Phage). `ecrireJ3` écrit le champ 43 (sel sur les cases révélées,
  hab des cellules du joueur) et le champ 44 (`colonnesObjectifActe` de lieux/objectifs-acte2.js, depuis l'objectif du
  lieu et son état), et remet le champ 45 à 0 ; une trame republiée avec un fantôme de l'acte II (`republierTrame(P,
  { fantome })`, `fantome.acte`) y recopie les 8 entiers de l'aperçu (fantome.js, `ecrireFantome`). Pour
  `deplacerCoeur`, le fantôme compte les pas dans la jumelle au lancement (k1) et ceux qui restent jusqu'à l'arrivée à
  sa fin (x, −1 tant qu'il calcule) ; le coût est 2 000 × k1, ou 0 si ces pas sont gratuits au lancement (`pasGratuit`, coeur.js, la fonction de la règle ; décision 164 g), et y les tics par pas au lancement (`rythmePas`, de même ; décision 165 e) ; un refus prévu porte sa raison, avec k1, x, y et coût à 0
  dès le calcul ; une cible hors de la maille porte la cible −1.
- **Champ 46 (lot I2b, décision 92 e).** `ecrireJ3` y recopie `org.etatJ2.autodigestionDernier` (K nombres, 0 au-delà),
  que `bilanPouls` (bilan.js) tient à chaque fin de pouls : la différence d'`etatJ2.autodigestion` (sel.js, `autodigerer`)
  depuis la fin de pouls d'avant (`autodigestionPouls`). La feuille du bilan l'écrit sous les lignes des Pertes,
  « · autodigestion du sel n S » (`ligneAutodigestion`, textes/acte2.js : en minuscules comme les lignes du champ 18,
  « du sel » pour la distinguer de la ligne L5 ; Choix du lot I2b, au directeur), quand elle n'est pas nulle.
- **Champ 47 (lot V1, décision 148 b).** `ecrireJ3` l'écrit par `ecrireVoies` : à l'objectif rivale du lieu
  (`etat.lieu.objectif.type`), le premier organisme (2 et suivants) de la souche `objectif.souche` (2 par défaut, comme
  objectifs.js) ; VO_PRESSION, le plus grand `compte` des lignes de `monde.etatJ2.mercis` de cet organisme dont
  l'attaquant est le joueur (1), borné à `MERCI.pas` (traiter.js : une ligne à merci garde son compte, 6) ; VO_PAS,
  `MERCI.pas` ; VO_RESTE, ses cellules vivantes (`n`, toutes : la victoire « plus de cellule » les compte toutes, quand
  le champ 23 ne donne que les révélées) ; VO_SIEGE, VO_BRECHE (1) si `etatJ2.brecheC` vaut 1, plus VO_ASSIEGEE (2) si
  `assiegee` (traiter.js, sans masque : la règle du siège de la décision 86 a, celle qui fait compter un pas sans
  pression), plus VO_REDESCEND (256) si la ligne de VO_PRESSION porte `redescend` ; −1 dans les quatre colonnes hors de l'objectif
  rivale. Le panneau Objectif de Premier contact (hud.js, `panneauDans`) en tire « 6 s de suite (n/6) », ou « n s sur 6 » d'un cœur pressé, avec
  « Elle est sans flocon » (VO_ASSIEGEE) ou « Prive-la de flocons », et « (reste N, dont M visibles) », M au champ 23
  (SO_CELLULES d'Azur ; lot S1-1b, décision 153 a et c ; avant, « (pression n sur 6) » et « (reste N) ») ; une trame sans ce
  champ (VO_PAS ≤ 0, ou −1) donne les deux voies sans leurs nombres. VO_RESTE à 0 dit aussi au suivi d'Azur (suivreAzur) que
  le lieu est gagné sans plus aucune de ses cellules : `organismeMort` ne suit qu'à la seconde (153 b). Rien de neuf dans l'état : le champ ne lit que l'état déclaré.
- **Bilan.** Champ 12 : `bilan.termes` (Revenu, Entretien, Pertes, Échanges du dernier pouls, déjà arrondis),
  `bilan.surplus`, `bilan.arrondi`, `bilan.ecart` ; champ 18 : `bilan.lignes`.

## Publication (`src/jeu/partie.js`, § 3.1)

Trois tampons tournent. Au plus une trame est publiée et non prise. Un tampon est libre s'il n'est ni prêté au lecteur ni
porteur de cette trame. Chaque tic écrit sa trame dans un tampon libre, ou à défaut dans celui de la trame publiée non
prise ; une trame publiée non prise que remplace une plus récente compte comme sautée (`tramesSautees` + 1) et ses
événements partent en tête de la suivante (`evenementsReportes` les compte). `prendreTrame` rend toujours la trame du
dernier tic joué et prête son tampon ; `rendreTrame` le libère.
