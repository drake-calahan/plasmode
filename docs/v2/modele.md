# PLASMODE v2 : le modèle du corps

Ce document dit ce que fait le code de `src/logique/` pour le corps : ce que porte le monde, l'ordre du tic, chaque
règle avec ses équations, les commandes, les événements, les comptes de matière et les paramètres. Il décrit le code tel
qu'il est : quand une règle change, ce document change avec elle. Le tableau des paramètres et l'ordre du tic sont
vérifiés par `tests/modele.test.mjs` (et `node tools/modele.mjs`). Les couches, le déterminisme et les conventions sont
dans `architecture.md`.

Unités : la cellule (longueur), la seconde (temps ; un tic dure dt = 0,1 s), l'unité de matière (quantité d'un
nutriment). Une concentration φ est une quantité de matière par unité de capacité. Notation : x⁺ = max(x, 0) ; un
paramètre de l'organisme s'écrit `ainsi` (il est dans `org.P`) ; un paramètre par nutriment se lit au nutriment en
cours (`capacite` pour `capacite[k]`). Le nutriment 0 est le sucre.

## 1. Ce que porte le monde

### La maille et les arêtes

Une grille de L × H cellules bordée de murs. Les 8 voisines d'une cellule sont numérotées de sorte que d et d xor 1
soient opposées : 0 Est, 1 Ouest, 2 Sud, 3 Nord, 4 Sud-Est, 5 Nord-Ouest, 6 Sud-Ouest, 7 Nord-Est. Chaque cellule i
possède 4 arêtes, vers l'Est, le Sud, le Sud-Est et le Sud-Ouest, d'indice 4·i + k (k = 0 à 3) ; les 4 autres
appartiennent aux voisines.

- **Pas ouvert** (`ouverte`) : le pas de i vers sa voisine de direction d est ouvert si la voisine n'est ni un mur ni
  une cellule d'un autre organisme que celui de i et, pour une diagonale, si aucune de ses deux cellules de coin n'en
  est une : un mur en diagonale ne se traverse pas par les coins (consigne 10 d), et une cellule d'un autre organisme
  est un obstacle comme un mur (cahier § 3.1), si bien que deux corps ne se croisent jamais par les coins. La règle
  vaut pour tout ce qui passe d'une cellule à sa voisine : arêtes du transport et des veines, croissance, onde du pouls,
  partage de la matière d'une morte, cœur, morceaux du corps. Les distances de l'attrait ne contournent que les murs
  (§ 3.10).
- **Diagonale qui se ferme** : quand une cellule naît à un coin d'une diagonale dont les deux bouts sont à un autre
  organisme (`fermerCoins`, à chaque naissance), cette diagonale se ferme et ses champs d'arête (D, Q, Qm, empreinte)
  reviennent à leur valeur par défaut : la veine est coupée, comme celles d'une cellule morte. Rouverte (la cellule du
  coin meurt), elle repart de zéro. Une diagonale fermée n'a donc jamais de veine (`tests/organismes.test.mjs`).
- **Arête** : elle n'existe qu'entre deux cellules du même organisme, par un pas ouvert. Sa conductance D est la veine.
- **Longueur** ℓ d'une arête : 1 (droite) ou √2 (diagonale), multipliée par un facteur tiré une fois de la graine dans
  [1 − b, 1 + b] si le monde a un `bruitLongueur` b > 0 (0 par défaut). Conductance g = D / ℓ ; volume de la veine
  √D · ℓ, compté pour moitié dans chacune de ses deux cellules.

### Champs par cellule et par arête

Ce sont des champs déclarés (`champ`) : sauvegardés par les instantanés et résumés par `empreinteMonde`. Les champs
« vivants » d'une cellule (et ceux de ses 8 arêtes) reviennent à leur valeur par défaut quand elle meurt ; ceux du sol
restent.

| Champ | Par | Sens |
|---|---|---|
| `mur`, `proprio`, `pos` | cellule (sol) | mur ; organisme propriétaire (0 : libre) ; place de la cellule dans `org.liste` |
| `reserve[k]`, `richesse[k]` | cellule (sol) | matière du nutriment k dans le sol ; concentration de réserve jusqu'à laquelle le tissu posé dessus y puise |
| `gisement` | cellule (sol) | numéro du gisement posé sur la cellule (0 : aucun, détritus compris) |
| `odeur`, `mucus` | cellule (sol) | odeur des gisements, de 0 à 1 ; mucus laissé par les cellules mortes, de 0 à 1 |
| `m`, `cible` | cellule | biomasse ; biomasse visée par le tissu |
| `phi[k]` | cellule | concentration du stock mobile (dans les veines et le cytoplasme) |
| `provision[k]` | cellule | réserve locale (quantité) |
| `chantier[k]` | cellule | matière mise de côté pour construire (quantité) |
| `solution[k]`, `variation[k]` | cellule | solution du gradient conjugué au dernier tic et sa variation d'un tic à l'autre (départ du solveur) |
| `vol` | cellule | volume des veines de la cellule : Σ √D · ℓ / 2 sur ses 8 arêtes |
| `usage` | cellule | usage du tissu au dernier tic (flux net qui la traverse, appétits, absorption, prélèvement du cœur) |
| `sat` | cellule | satisfaction de l'entretien au dernier tic, de 0 à 1 (1 par défaut) |
| `tissu` | cellule | vocation : 0 tissu ordinaire, 1 cœur |
| `front`, `score`, `bdir`, `dirige` | cellule | pointe (0 non, 1 oui, 2 née et pas encore évaluée) ; note, direction et attrait (1 : attirée par une intention) de sa meilleure voisine libre |
| `dir` | cellule | direction dans laquelle la cellule est née (255 : aucune) |
| `capX`, `capY`, `ecart` | cellule | cap continu (§ 3.2) : cap (cx, cy), entiers de norme 256 ou nuls, et écart entier de la cellule au trait de son cap ; nuls tant que la règle est éteinte |
| `elu` | cellule | 1 : exploratrice élue de son bloc au dernier tic |
| `tFeu` | cellule | tic du dernier passage de l'onde du pouls (−2³⁰ : jamais) |
| `ne` | cellule | tic de naissance |
| `corps` | cellule | corps de la cellule au dernier calcul des corps (composantes connexes des arêtes de son organisme, § 3.9) ; 0 avant le premier |
| `tDelie` | cellule | tic où son corps est devenu délié, sans cœur (§ 3.9) ; −1 : pas délié |
| `droitProvisoire` | cellule | 1 : son corps délié a droit au cœur provisoire (né délié à 30 cellules ou plus, encore 15 au moins ; § 3.9) |
| `rendue` | cellule (Uint8, J2) | 1 et plus : la cellule appartient à une branche rendue par Rétracter (§ 3.13), son rang depuis la fourche ; mC = 0, plus de pointe, fonte en τM ; 0 sinon |
| `D` | arête | conductance (la veine) |
| `Q` | arête | débit du dernier tic : Σ_k `poidsFlux` · \|flux_k\| |
| `Qm[k]` | arête | flux net lissé de chaque nutriment (signé, de la cellule de départ vers l'autre) |
| `empreinte` | arête | mémoire de service de la veine, de 0 à 1 |
| `attrait` | cellule, par organisme | attrait des intentions de l'organisme pour ses pointes (`champOrganisme`) |
| `revele` | cellule, par organisme (Uint8) | 1 : la cellule est révélée à l'organisme, pour toujours (pénombre, § 3.8) |

### L'état simple

- `org` : `id`, `nom`, `joueur`, `P` (paramètres, § 7), `liste` et `n` (ses cellules, dans un ordre stable et sauvegardé :
  une naissance ajoute au bout, une mort met la dernière cellule à la place de la morte), `etat`.
- `org.etat` : `coeurs`, les cœurs de l'organisme, quatre au plus, chacun { `cellule`, `tresor[k]`, `phase`, `prochain`,
  `rang`, `repu[k]` (0 ou 1), `faim`, `provisoire` (0 ou 1), `cible`, `deplacement` { x, y, actif } } (§ 3.9 ; `coeurs[0]` :
  le cœur de départ) ; `revenu[k]`, `prelevement[k]` (ceux de ses cœurs ensemble, § 3.9) ; `smax`,
  `phiMoy` (sélection du front des pointes, § 3.3) ; `pointes`, `exploratrices` (pointes servies au dernier tic) ;
  `iterations` (du gradient conjugué au dernier tic, somme sur les nutriments) ; `reduction` (part des sorties du
  transport retirée au dernier tic faute de contenu, 0 quand le solveur a convergé, § 3.3) ; `baryPoids`, `baryX`, `baryY`
  (absorption lissée et ses moments) ; `nees`, `mortes` ; `ticCoupe` (tic de la dernière coupe qui a ôté des cellules,
  −1 : aucune ; § 3.9, morceaux) ; `cumul` (cumuls par nutriment depuis le début, § 3.11) ;
  `intentions` (les épingles), `numeroIntention`, `visee`, `jetons` (§ 3.10) ; `bilan` (le bilan du pouls, § 3.11) ; `mort` (organismeMort publié).
- `monde.etat` : `gisements` (fiches, § 3.8 ; `gisements[0]` est vide), `gisementsReveles` (un entier par gisement,
  un bit par organisme : le gisement lui est révélé, § 3.8), `regles` (options des règles, § 7), `cadre`
  (la partie utile de la maille, pour les images), `acte` (l'acte du lieu, qui donne les plafonds du trésor, § 3.9 ;
  0 hors d'un lieu).
- `monde.brule[k]`, `monde.apporte[k]` : ce qui a été brûlé, ce que le lieu a apporté en cours de partie (§ 6).
- `monde.travail` : les tableaux de travail des règles, créés à l'installation, jamais sauvegardés : ce qu'une étape y
  écrit est lu plus loin dans le même tic (`phiFin`, `sK`, `usageAvant`, `volA` du transport aux veines et au tissu ;
  `sup`, `dmx`, `imx` des veines au tissu ; `morts` du relevé à l'enterrement ; le système du solveur).

## 2. L'ordre du tic

`avancer(monde)` passe les étapes dans cet ordre (« 1/s » : une fois par seconde), celui du cahier du jalon 1 (§ 7.4,
tâche 6) réduit à ce qui existe au jalon 1 : commandes ; pouls ; pointes ; transport ; veines ; tissu ; croissance ;
morts, puis, une fois par seconde, corps et statut délié, pas des cœurs, cœurs provisoires et fontes, mucus, gisements,
atteinte des Appels ; passe des structures ; bilan (les règles du lieu, les entités, les vaisseaux et les contacts n'ont
pas d'étape au jalon 1 ; les objectifs sont au lot A, hors de `src/logique/`). Celle des commandes, posée par
`creerMonde`, applique les commandes en attente, dans l'ordre de soumission (§ 4), et ne joue que si la file n'est pas
vide ; les autres sont celles que pose `installerRegles`, qui place `jetons` avant elle :

Ordre du tic : `jetons` → `commandes` (si la file n'est pas vide) → `lieu` (J2 : effets datés, souche) → `pouls` → `pointes` → `transport` → `veines` → `tissu` → `croissance` → `morts` → `enterrer` → `odeurs` (décision 161 k) → `coeurs` → `mucus` (1/s) → `gisements` (1/s) → `viser` (1/s) (décision 212 a) → `intentions` (1/s) → `tissusPassifs` (1/s) (J3-04 : rien avant l'acte II) → `contacts` (10:1) (J2, souche) → `structuresDues` → `structures` (aux tics de passe) → `territoires` (J2) → `rivales` (J2 : toutes les rivales au tic ≡ 2 mod 10, décision 44) → `objectifs` → `bilans` → `finDePouls` (60:59) (J2 : expression, marques, aperçus, Humeur ; souches) → `observateur` (J2, souche)

puis le numéro du tic augmente de 1. Une étape d'une fois par seconde tourne au tic dont le numéro (avant l'incrément)
a pour reste 9 modulo 10 : le dernier tic de chaque seconde (tics 9, 19, 29…). `bilans` tourne à chaque tic (matière de
chaque organisme, bilan du pouls écrit à la fin du pouls) et ne publie `organismeMort` qu'à ce tic-là ; `coeurs` tourne à chaque tic : il calcule les corps et fait naître ou fondre les cœurs
provisoires à ce tic-là, et la migration de faim, calculée à chaque tic, ne fait ses pas qu'aux tics de reste
`pasFaim` − 1 modulo `pasFaim` (59 modulo 60). Leurs calculs sont faits à chaque tic pour qu'ils soient optimisés tôt
(§ 11).

| Étape | Fonction | Ce qu'elle fait | § |
|---|---|---|---|
| `jetons` | `finirVerrous` (`intention.js`) | les verrous des jetons qui finissent à ce tic : l'épingle en attente se pose, ou le jeton redevient libre (posée par `installerRegles` avant l'étape des commandes) | 3.10 |
| `commandes` | `appliquerCommandes` (`monde.js`) | les commandes en attente, gardées au journal | 4 |
| `pouls` | `battre` (`pouls.js`) | chaque cœur bat à son tic `prochain`, l'onde avance d'une couche | 3.1 |
| `pointes` | `evaluerPointes` (`pointes.js`) | un quart des cellules note ses voisines libres | 3.2 |
| `transport` | `transporter` (`transport.js`) | pointes servies, pas implicite de chaque nutriment, transferts, épaississement | 3.3 |
| `veines` | `adapterVeines` (`veines.js`) | flux des arêtes, conductances, empreinte, volume, usage | 3.4 |
| `tissu` | `ajusterTissu` (`tissu.js`) | biomasse visée, résorption, fonte des cellules rendues (`fonteRendre`, 3.13), autodigestion | 3.5 |
| `croissance` | `bourgeonner` (`croissance.js`) | en deux phases : les pointes prêtes demandent leur voisine, puis chaque cellule demandée naît de la plus forte demande | 3.6 |
| `morts` | `releverMorts` (`croissance.js`) | relevé des cellules trop maigres, sur l'état du début de l'étape | 3.7 |
| `enterrer` | `enterrer` (`croissance.js`) | elles meurent ; leur matière va à leurs voisines vivantes, ou au sol | 3.7 |
| `odeurs` | `suivreOdeurs` (`odeur.js`) | les Appels et les fins de Route du joueur posés sur une odeur suivent les flocons révélés par les naissances du tic | 3.10 |
| `coeurs` | `etapeCoeurs` (`coeur.js`) | les corps, le cœur d'un corps séparé sans coupe dans le plus grand morceau et le statut délié (au tic de reste 9), la migration de faim (ses pas aux tics de reste 59 modulo 60), les cœurs provisoires et les fontes (au tic de reste 9) | 3.9 |
| `mucus` | `effacerMucus` (`sol.js`) | le mucus s'efface | 3.8 |
| `gisements` | `releverGisements` (`sol.js`) | reste des gisements, annonces, odeur | 3.8 |
| `viser` | `suivreCoeurs` (`viser-coeur.js`) | un Appel ou une Morsure du joueur posé sur le cœur d'une rivale suit ce cœur tant que sa cellule est révélée ; sinon l'épingle reste à la dernière case où il l'a vu et `coeurHorsDeVue` le dit une fois (J3, décision 212 a ; rien au jalon 1) | J3, § 0.94 |
| `intentions` | `verifierIntentions` (`intention.js`) | épingles atteintes retirées, leurs jetons libres | 3.10 |
| `tissusPassifs` | `tissusPassifs` (`tissu.js`) | J3-04 : cuirasse, grenier, gaine (demandes de type, servies au passage si gratuites) | J3 partie 1 § 2.4 |
| `structuresDues` | (`structures/installation.js`) | fait jouer `structures` à ce tic s'il est celui de la passe d'un organisme : tic ≡ 2o − 1 (mod 10) pour l'organisme o | [structures.md](structures.md) |
| `structures` | `passeDuTic` (`structures/installation.js`) | la passe de l'organisme o, d'un seul tenant, aux tics ≡ 2o − 1 (mod 10) : reconnaissance des structures de son réseau, sans effet sur le corps ; absente (avec `structuresDues`) si `installerRegles` reçoit `structures: false`. Suivi selon D5 (lot 0b, tâche 13) : une structure absente reste visible 10 passes, quel que soit son type, latente jusqu'à 25 (55 pour Pont et Charnière), puis finie ; elle finit aussitôt si une cellule de son empreinte est morte ou si une arête entre deux de ses cellules a été coupée depuis sa dernière observation ; toute fin est datée de la dernière observation. Démentis par le nœud entier (lot 0b, restes du contrôle des structures) : une structure en sursis n'est jamais affichée sur une structure contraire observée qui passe par le même nœud, son disque de gisement et les jonctions qu'il a absorbées compris. Un gisement épuisé reste un site, et son amas ne change pas | [structures.md](structures.md), § 2 et § 5 |
| `objectifs` | `etapeObjectifs` (`lieux/regle.js`) | règle du lieu (§ 3.2 du cahier du jalon 1) : débits des gisements à chaque tic ≡ 59, défaites plusDeCellule et plusDeCoeur, flocons tenus et objectif aux tics ≡ 0 (cellules reliées à un cœur non provisoire, au moins `TENU_MIN` = 8 sur le gisement), fin datée, qu'une merci ouverte retient (§ 3.14, décision 262) ; sans effet si le monde n'a pas de lieu | jalon 1 |
| `bilans` | `faireBilans` (`bilan.js`) | matière de chaque organisme, bilan du pouls à sa fin, organisme mort | 3.11 |

Les étapes `pouls`, `pointes`, `transport`, `veines`, `tissu` et la première phase de `croissance` servent les
organismes dans l'ordre de `ordre(monde)` : au tic t, avec n organismes, le a-ième servi est
`organismes[1 + (t + a) mod n]`. L'ordre tourne d'un cran à chaque tic. Aucun résultat n'en dépend (cahier du jalon 1,
§ 7.4, tâche 6) : ce qui touche deux organismes se décide sur l'état du début de l'étape (croissance et morts en deux
phases, § 3.6 et § 3.7), et toute somme sur les organismes se fait par numéro croissant. Ce que `transport` et `tissu`
brûlent est gardé par organisme (`monde.travail.bruleOrg`) et versé à `monde.brule` par numéro (`verserBrule`,
`corps.js`) ; les annonces que `transport` publie sont rangées par numéro d'organisme, celles d'un même organisme dans
leur ordre (`rangerAnnonces`, `monde.js`). Les autres étapes vont par numéro d'organisme (`jetons`, phase 2 de
`croissance` par indice de la cellule neuve, `morts`, `enterrer`, `morceaux`, `coeurs`, `intentions`, `structures`,
`bilans`), `mucus` par cellule de la maille, `gisements` par numéro de gisement. `tests/ordre.test.mjs` joue la même
partie à deux organismes (b = 0,15, 600 s) avec l'ordre normal, inversé et décalé d'un cran (`monde.sensRotation`,
`monde.decalageRotation` : crochets d'essai, jamais sauvegardés) : mêmes annonces à chaque tic et même empreinte toutes
les 60 s, au bit près.

## 3. Les règles

### 3.1 Le pouls (`pouls.js`)

Une onde excitable part des cœurs (§ 3.9). À chaque tic, pour chaque organisme :

1. Le front est l'ensemble des cellules de l'organisme allumées au tic précédent (`tFeu` = tic − 1), sans les cœurs qui
   ont battu au tic précédent.
2. Chaque cœur c bat quand tic ≥ `prochain`_c et que sa cellule est à l'organisme : `tFeu` de sa cellule = tic, elle
   rejoint le front, `rang`_c augmente de 1 et `prochain`_c = tic + `periodePouls` (cahier du jalon 1, § 7.3, tâche 2 :
   ce battement par cœur remplace le battement global aux tics multiples de `periodePouls` ; au départ, `prochain` = 0,
   et un cœur né en cours de partie prend le prochain battement de `coeurs[0]`). Un cœur mort ne renaît jamais.
3. L'onde avance de `vitesseOnde` couches : chaque cellule du front allume ses voisines de l'organisme, par un pas
   ouvert, qui ne sont plus réfractaires (tic − `tFeu` ≥ `refractaire`) ; elles forment le front suivant. Le long d'une
   bande, la couche r (r ≥ 1) s'allume au tic du battement + ⌈r / `vitesseOnde`⌉ − 1, et une onde qui trouve la première
   couche réfractaire meurt au cœur (`tests/regles.test.mjs`).

Valeur de l'onde dans une cellule, avec a = tic − `tFeu` et T = `periodePouls` : w = f(a / T) si a < T,
f(a / T − 1) si T ≤ a < 2T, 0 au-delà, où f(x) = 16·x·(0,5 − x) pour x < 0,5 et f(x) = −16·(x − 0,5)·(1 − x) sinon :
une arche positive (systole, jusqu'à 1) puis négative (diastole, jusqu'à −1). Chaque cœur module son prélèvement par
f(a_c / T), a_c = (tic − `prochain`_c) mod T, l'âge de son dernier battement : la phase de son battement.

### 3.2 Les pointes (`pointes.js`)

Une pointe est une cellule qui a au moins une voisine libre où pousser. À chaque tic, un quart des cellules est évalué :
la cellule i note ses voisines si (tic − `ne`_i) ≡ 0 (mod 4) (cahier du jalon 1, § 7.4, tâche 6 : ne0) ; les autres
gardent leur note. Une cellule entrée au corps au tic t (née d'une pointe, ou semée : `ne` = 0 pour le corps de départ
des scènes, § 8) note pour la première fois au tic t + 4, puis tous les 4 tics. (La goutte d'Éveil, au lot A, étale
les siennes : ne0 = −(i mod 4), cahier du jalon 1, § 4.3.)

Pour la cellule i, chaque direction d dont la voisine j est libre (ni mur, ni cellule d'un organisme quelconque : une
cellule d'un autre organisme est un obstacle) par un pas ouvert reçoit la note :

note = `attrait`[j] + `wOdeur`·odeur[j] − `wMucus`·mucus[j] + `wBruit`·bruit(j) + `wNourriture` (si j porte un
gisement révélé à l'organisme et non vide) + inertie

- gisement non vide : numéro de gisement ≠ 0 et réserve d'un nutriment > 0 sur la cellule j ; révélé : son bit dans
  `monde.etat.gisementsReveles` (§ 3.8, pénombre ; cahier du jalon 1, § 4.4 : « 3·[voisine dans un gisement révélé non
  vide] », lu cellule par cellule pour « non vide », comme avant la pénombre) ;
- inertie, si la cellule est née d'une pointe (direction de naissance `dir`), selon l'écart d'angle entre d et `dir`
  en huitièmes de tour : 0 → + `wInertie`, 1 → + `wInertie` / 2, 2 → 0, 3 ou 4 → − `wInertie` ;
- bruit fixe : bruit(j) = (hache(j, g) et 65535) / 65536, dans [0, 1), avec la graine d'époque
  g = (graine du monde + 0x9E3779B9·(id − 1)) xor (0x632BE5AB·(⌊tic / `epoqueBruit`⌋ + 1)) (en entiers de 32 bits) :
  il change toutes les `epoqueBruit` tics et diffère d'un organisme à l'autre ;
- une voisine couverte de mucus frais (mucus > `mucusBloquant`) n'est pas notée, sauf si elle a un attrait (> 0), un
  gisement non vide (révélé ou non) ou une odeur (> 0) (`tests/regles.test.mjs`).

Si aucune voisine n'est notée, ou si la meilleure note est atteinte par deux directions ou plus (égalité exacte : aucune
voisine n'est choisie ce tic, cahier du jalon 1, § 7.4, tâche 6), `front` = 0. Sinon `front` = 1, `score` = la
meilleure note, `bdir` = sa direction, `dirige` = 1 si cette voisine a un attrait > 0. Une cellule née a `front` = 2
jusqu'à sa première évaluation.

**Cap continu** (interrupteur `capContinu` de l'organisme, cahier du jalon 1, § 7.4, tâche 7). Allumé, la voisine retenue
ne suit plus la meilleure note mais le cap de la cellule, comme une droite discrète :

- chaque cellule porte un cap (`capX`, `capY`) = (cx, cy), entiers, de norme 256 ou nul (nul pour le corps semé), et un
  écart entier e (`ecart`) ;
- rnd(x) = signe(x)·floor(|x| + 0,5) (rnd(−x) = −rnd(x)) ;
- à chaque note, les voisines admises et leurs notes sc sont celles de la règle ci-dessus, **sans l'inertie** ; u_v = (dx,
  dy) est le pas vers la voisine v (dx, dy ∈ {−1, 0, 1}) ; g = Σ_v (sc_v − sc_min)·u_v, sc_min la plus faible note des
  admises (sommé par paires miroir, est et ouest, sud-est et sud-ouest, nord-est et nord-ouest : l'image x → −x d'un état
  a exactement le g opposé en x et le même en y) ;
- si g ≠ 0 : cap ← rnd(cap + (256·g/|g| − cap)/4), composante par composante, puis cap ← rnd(256·cap/|cap|) ; un cap nul
  prend rnd(256·g/|g|) ; si g = 0, le cap ne change pas ;
- la voisine retenue est, parmi les admises où cap·u_v > 0, celle qui minimise |e + cap × u_v| (cap × u = cx·uy − cy·ux) ;
  à égalité, la plus forte note ; à égalité encore, aucune (`front` = 0) ; aucune admise devant le cap (cap nul compris) :
  `front` = 0 ;
- `score` = la note de la voisine retenue, `bdir` sa direction, `dirige` comme ci-dessus ;
- la cellule née prend le cap de sa mère et l'écart e + cap × u_v (§ 3.6) ; une cellule qui meurt revient à un cap et un
  écart nuls.

Éteint (`capContinu` = 0, la valeur par défaut), les champs du cap restent nuls et la règle est celle d'avant.
`tests/ordre.test.mjs` : un tic depuis un état miroir reste miroir à 1e-9, règle éteinte puis allumée, et deux voisines
miroir à égalité exacte ne sont pas choisies.

**Pousser seul** (`pousseChoisie`, une donnée de lieu, décision 154 a du J3 : 1 dans les six lieux de la campagne, posée
à l'état du lieu par `lieux/charger.js`, comme `tresorMinJoueur` ; absente, 0, l'exploration libre d'avant, pour les rivales, les scènes d'essai, un lieu sans la
donnée et une partie sauvée avant elle). Sans Appel actif, toutes les pointes sont non dirigées, et le corps explorait en tous sens : à Premier contact,
de 55 à 145 cellules par minute que le joueur n'avait pas demandées (graines 1 à 3). Dans un lieu, une pointe non
dirigée du joueur ne reste une pointe que si la voisine retenue est permise (`porteeSeule`, pointes.js) :

| Le joueur | Une voisine sans attrait est permise |
|---|---|
| n'a pas la notion de Curiosité (Éveil, Le détour, Premier contact) | sur un flocon |
| Curiosité 0 | nulle part (`gExploratrice` = 0) |
| Curiosité 1 | sur un flocon, ou dans l'odeur d'un flocon |
| Curiosité 2 | partout |

Le corps couvre donc seul un flocon qu'il touche, et n'envoie un bras ailleurs que vers un Appel ou parce que le joueur a
choisi la Curiosité. Sous cette règle, une pointe refusée porte `bdir` = 8 (sans direction) : l'aperçu d'un autre cran relit alors
sa direction et compte les cellules en quête avec la portée de ce cran (`apercus.js`). La trame dit la règle en cours au champ
49, colonne 7 (`trame.md`). `tests/bras.test.mjs`, `tests/pousse-s1f.test.mjs`, `tests/attend-s1f.test.mjs` ; le critère du
joueur, au contrôle et par gestes : `tests/controle-joueur-s1f.test.mjs`.

**Décision J1-06b (lot 0b du jalon 1, tâche 7) : la croix est acceptée, le cap continu reste éteint.** Mesures, graines
1 à 20 appariées, règle actuelle (cap 0) contre cap continu (cap 1) :

- anisotropie (`node tools/anisotropie.mjs --scene reference --b 0.15 --graines 1-10` puis `11-20` `--duree 3000 --cap 0`
  ou `1`, partie de référence jouée par le joueur du prototype ; A4, A8 et le rapport axes/diagonales des tronçons du
  squelette, `docs/v2/structures.md`, § 2.1) : A8 moyen 0,664 [0,434 ; 0,900] → 0,238 [0,028 ; 0,551], soit −64,2 %
  (seuil : −30 %) ; A4 moyen 0,812 → 0,698 ; 8,55 → 7,90 tronçons par partie ;
- cas stables (`node tools/convergence.mjs --tolerances 1e-3 --graines 1-10` puis `11-20` `--param capContinu=0` ou `1`
  `--json`) : cordon, une seule veine dès 91 s → 91 s (0 %) ; largeur à 60 s 5 → 5 cellules (0 %) ; famine, moitié
  perdue en 162,2 s → 159,6 s (−1,6 %) ; **livraison au cœur de 360 à 420 s, 2,210 → 1,176 S/s (−46,8 %)**, hors des
  5 % : le cordon n'explore pas (gExploratrice 0) et ne voit pas la règle des pointes ; dans la partie, les pointes au
  cap tournent d'un quart par note vers l'attrait et le suivent moins vite que la meilleure note, et le réseau touche
  moins de gisements à 360 s (partie de référence, graines 1 à 10 : 9,00 gisements touchés en moyenne contre 7,30, pour
  517 et 520 cellules).

A8 baisse de plus de 30 % mais une des quatre grandeurs sort des 5 % : selon J1-06b, la croix est acceptée et A8 devient
un critère d'image (J1-20). L'interrupteur reste dans le code, éteint, avec ses essais.

**J1-06 (A4 ≤ 0,15 sur chaque graine), règle retenue (cap 0), graines 1 à 10, 3 000 tics : manqué** (`node
tools/anisotropie.mjs --scene reference --b 0.15 --graines 1-10 --duree 3000`) : A4 de 0,713 à 0,965 (moyen 0,841 ;
tronçons des 10 parties réunis : 0,834), A8 moyen 0,639, rapport axes/diagonales moyen 0,06 : à 300 s, les troncs de
la partie de référence suivent les diagonales. Le cap continu ne le tient pas non plus (A4 de 0,559 à 0,787 ; réunis
0,668). À 6 000 tics (même commande, `--duree 6000`), A4 va de 0,066 à 0,428 (moyen 0,201 ; 3 graines sur 10 sous 0,15).
Une partie de 3 000 tics n'a que 7 à 10 tronçons : un réseau sans direction préférée de 8 tronçons égaux donne A4 = 0,316
en moyenne, et les 10 graines sous 0,15 avec une probabilité de 9·10⁻⁹ (tirage de 200 000 réseaux) ; le seuil ne peut
pas être tenu à cette taille, quelle que soit la règle. Le cahier fait échouer le jalon quand A4 dépasse 0,15 : la
décision revient au directeur (rapport du lot 0b, `docs/v2/j1/lot-0b.md`).

### 3.3 Le transport (`transport.js`)

Pour chaque organisme : les pointes servies, puis, pour chaque nutriment, un pas implicite de dt et les transferts qui
en découlent, puis l'épaississement.

**Arêtes.** Les cellules de l'organisme sont prises dans l'ordre de la maille (ligne par ligne, de gauche à droite, par
un tri par comptage refait à chaque tic) ; pour chacune, ses 4 arêtes vers une cellule du même organisme par un pas
ouvert, de conductance g = D / ℓ. C'est aussi l'ordre d'élimination du préconditionneur.

**Onde et pompe.** Pour chaque cellule : l'onde w (§ 3.1) et le facteur de pompe
f = min(1, (m − `mPompe0`) / (`mPompe1` − `mPompe0`)) si m > `mPompe0` et w ≠ 0, sinon 0 : seules les masses pompent.

**Pointes servies.** Elles se décident sur le sucre (φ = φ[0] au début du tic). Un corps délié (§ 3.9) a ses pointes
gelées : `front` est remis à 0 sur ses cellules (`tDelie` ≥ 0) à chaque tic, avant le service des pointes ; elles ne
sont ni servies, ni candidates à l'élection, ni prêtes à bourgeonner. Option des essais `delieGele` (1, la règle du jeu ;
0 : les pointes d'un délié poussent comme les autres) : seule la scène de l'exploration sans cible
(tests/emergence.test.mjs) la pose à 0, parce qu'elle juge le réseau du prototype, qui n'a pas de corps délié
(arbitrage 2 du directeur sur la correction 5 du lot A ; docs/v2/j1/lot-a.md, § 16).

- Seuil du front : S = smax − (`largeur0` + `largeur1`·φmoy), où smax est la meilleure note d'une pointe dirigée et φmoy
  la concentration du sucre moyenne pondérée par la biomasse, toutes deux relevées au tic précédent (`org.etat.smax`,
  `org.etat.phiMoy`). Riche, le front est large ; pauvre, seules les meilleures pointes avancent
  (`tests/regles.test.mjs`).
- Une pointe dirigée (`front` = 1, `dirige` = 1) est servie si sa note ≥ S et φ > `phiPointe` : appétit a₀ = `gPointe`,
  seuil p = `phiPointe`. Sous Garde Forte (`phiCoeur` ≤ 0,45), une pointe qui va à une épingle Tenir (`epingleDe`, service
  relatif) prend `phiCoeur` pour seuil au lieu de `phiPointe` : elle partage avec le cœur, qu'elle précédait (décision 259 du
  jalon 3 ; `tests/partage-t35.test.mjs`).
- Une pointe non dirigée avec φ > `phiExploratrice` est servie si elle a été élue au tic précédent (`elu` = 1) :
  a₀ = `gExploratrice`, p = `phiExploratrice`. Elle est aussi candidate à l'élection de ce tic, avec sa note augmentée de
  `wJeune`·(1 − âge / `ageJeune`) si son âge (tics depuis sa naissance) est inférieur à `ageJeune`. Dans chaque bloc d'au
  plus `bloc` × `bloc` cellules de la maille (pavage symétrique dans les deux axes, jalon 2, décision 44 : chaque moitié
  de la maille est pavée depuis son bord, la colonne ou la ligne du milieu d'une maille impaire est une bande à part ;
  `blocDe`, `tests/pavage.test.mjs`), la meilleure candidate (la première de `org.liste` en cas d'égalité) est élue
  pour le tic suivant : une seule exploratrice par bloc (inhibition latérale), et le pseudopode qui avance garde le rôle
  (`tests/regles.test.mjs`).
- smax et φmoy de ce tic sont gardés pour le suivant ; `org.etat.pointes` et `org.etat.exploratrices` comptent les
  pointes servies.

**Couplage de l'entretien.** Si plus d'un nutriment entretient le tissu (`entretien` ou `entretienVeine` > 0),
σ = min, sur ces nutriments, de φ⁺ / (`demiSaturation` + φ⁺), au début du tic : la consommation de chacun sera ramenée à
la satisfaction du plus rare, celle du début du tic (un couplage retardé, donc stable).

**Le système de chaque nutriment.** Pour chaque cellule, avec φ, la réserve, m et vol du début du tic :

- capacité C = (`capacite`·m + `capaciteVeine`·vol)·`facteurC` (facteurC = 1 hors d'une Citerne active, 4 dedans : § 3.21) ;
- entretien d₀ = `entretien`·m + `entretienVeine`·vol ; avec le couplage, si ce nutriment entretient le tissu, d₀ est
  multiplié par σ / s₀, s₀ = φ⁺ / (`demiSaturation` + φ⁺) (si s₀ > 0) ;
- chantier : manque = cible − m ; besoin = `composition`·(manque⁺ + `mNeuve` si `front` ≠ 0) ; le chantier est ouvert si
  chantier < besoin : l'appétit pour ce nutriment s'éteint quand le chantier couvre le prochain travail (épaissir
  jusqu'à la cible, plus, pour une pointe, le prix d'une cellule neuve) ;
- épaississement dT = `composition`·manque / `tauTissu` si manque > 0 et chantier ouvert, sinon 0 ;
- consommation (Michaelis-Menten linéarisé) : c = (d₀ + dT) / (`demiSaturation` + φ⁺) ;
- appétit de pointe a = a₀ si a₀ > 0, φ⁺ > p et chantier ouvert, sinon 0 ;
- réserve : capacité cR = `capaciteReserve`·m, doublée dans le Lobe gras d'un cœur (Rc = 2·`capaciteReserve`·m, § 3.9),
  niveau ψ = réserve / cR (0 si la réserve est vide) ; échange kr = cR / `tauRestitution` si φ⁺ < ψ, cR /
  `tauRemplissage` sinon ;
- pompe, si f > 0 : en systole (w > 0), injection J = `pompe`·réserve⁺·w·f, au plus réserve⁺ / dt (la pompe ne tire
  jamais plus que la réserve ne contient : une source fixe, bornée avant la résolution) ; en diastole (w < 0),
  aspiration : kr augmente de cR·`aspiration`·|w|·f ;
- retenue du Lobe (repli `retenueLobe` = 1, la valeur par défaut, § 3.9) : dans le Lobe gras d'un cœur, tant que le trésor du nutriment de ce
  cœur est à 0,9 de son plafond ou plus, kr = 0 quand φ⁺ < ψ (la réserve ne rend rien, diastole comprise ; la systole injecte toujours), sauf
  en famine (s₀ = φ⁺ / (`demiSaturation` + φ⁺) < `sFaim`) ;
- cœurs : dans la cellule de chaque cœur c (§ 3.9), si elle est à l'organisme, si ce cœur n'est pas repu de ce nutriment
  (§ 3.9) et si φ⁺ > `phiCoeur`, un puits h = `prelevement`·(1 + `modulationCoeur`·w_c) vers `phiCoeur`. w_c est l'onde du
  pouls sur la cellule du cœur, lue sur la phase du cœur (onde((tic − `prochain`_c) mod `periodePouls`), § 3.1) : c'est
  celle de sa cellule tant qu'il n'en a pas changé depuis son battement ; un cœur qui vient de passer sur une voisine, que
  l'onde a allumée un tic ou deux après le battement, garde sa phase. Un corps délié n'a pas de cœur, donc pas de puits
  (h = 0). Un cœur en détresse (§ 3.9) n'a pas de puits (h = 0), et pas de dégel : son trésor reste gelé. Chaque cœur prélève chaque nutriment pour lui-même : la loi du minimum ne porte que sur la construction
  (§ 3.6).

L'inconnue est φ', la concentration de fin de pas. Pour chaque cellule :

C·(φ' − φ) / dt = − Σ_arêtes g·(φ' − φ'_voisine) − c·φ' − a·(φ' − p) − kr·(φ' − ψ) + (1 − `coutPompe`)·J − h·(φ' − `phiCoeur`)

soit A·φ' = b, avec A = diag(C / dt + c + a + kr + h) plus le laplacien pondéré par les g (symétrique, définie positive,
à diagonale strictement dominante) et b = C / dt·φ + a·p + kr·ψ + (1 − `coutPompe`)·J + h·`phiCoeur`.

**Le gradient conjugué** (`gradientConjugue`), préconditionné :

- `preconditionneur` = 1 : Cholesky incomplet sans remplissage, sur la diagonale (DIC) :
  M = (Δ + Lᵢ)·Δ⁻¹·(Δ + Lᵢᵀ), où Lᵢ est la partie de A sous la diagonale dans l'ordre d'élimination et
  δ_v = A_vv − Σ_{arêtes u → v} g² / δ_u (pour cette matrice, δ_v ≥ C / dt + c + a + kr + h + Σ des conductances vers
  les cellules suivantes > 0 : la factorisation existe toujours) ; `preconditionneur` = 0 : Jacobi (la diagonale) ;
- départ (`departExtrapole` = 1) : x₀ = (φ + variation)⁺, où variation est la variation de la solution entre les deux
  tics précédents (0 pour une cellule née il y a deux tics ou moins : il lui faut une solution aux deux tics
  précédents) ; avec 0 : x₀ = φ ;
- arrêt dès que rᵀD⁻¹r ≤ `tolerance`²·(r₀ᵀD⁻¹r₀ + 10⁻¹²·bᵀD⁻¹b) + 10⁻³⁰, où D est la diagonale de A (quel que soit le
  préconditionneur) et r₀ = b − A·φ le résidu des concentrations du début du tic, c'est-à-dire ce qui change en un tic ;
  ou après `iterationsMax` itérations (un garde-fou : le modèle exige un solveur convergé).

**Les termes bornés.** Trois termes du système peuvent devenir des sources quand la solution passe sous leur cible,
alors que leur compte ne peut pas les payer : le puits du cœur (actif selon la concentration du début du tic) ferait
rendre au trésor ; l'appétit d'une pointe ferait rendre au chantier plus qu'il ne contient ; l'échange ferait rendre à
la réserve plus qu'elle ne contient. Après chaque résolution, pour chaque cellule (`retenir`) :

- cœur : si φ⁺ < `phiCoeur` sur la cellule d'un cœur, son puits est retiré (h ôté de la diagonale, h·`phiCoeur` du
  second membre) ;
- chantier : si a·(φ⁺ − p)·dt < −(chantier + dT·φ⁺ / (`demiSaturation` + φ⁺)·dt), le chantier rend tout ce qu'il
  contient, épaississement du tic compris : a et dT / (`demiSaturation` + φ⁺) sont ôtés de la diagonale, et le second
  membre reçoit chantier / dt au lieu de a·p ;
- réserve : si kr·(φ⁺ − ψ)·dt < −(réserve⁺ − min(J·dt, réserve⁺)), la réserve rend tout ce que la pompe n'en tire pas :
  kr est ôté de la diagonale, et le second membre reçoit (réserve⁺ − min(J·dt, réserve⁺)) / dt au lieu de kr·ψ.

Si un terme a été retenu, le système est résolu de nouveau (au plus 4 fois de plus ; chaque terme retenu était une
source plus forte que ce qui le remplace : la solution suivante est plus basse partout, et un terme retenu le reste
jusqu'à la fin du tic). Les transferts tirés de la solution sont alors ceux qu'elle a supposés. En 10 minutes de la
partie de référence, le cœur est retenu de 5 à 13 fois (graines 1, 2, 3 et 7), le chantier et la réserve jamais ; dans
les parties tirées au sort de `tests/sorties.test.mjs` (24 000 tics), le cœur 876 fois, le chantier 19 fois (pointes
d'un corps maigre), la réserve jamais.

La solution est φ*. Pour le tic suivant : variation = φ* − solution (si la cellule est née avant le tic précédent,
sinon 0), puis solution = φ*.

**Les transferts.** Cellule par cellule, dans l'ordre de `org.liste`, avec s = φ*⁺ / (`demiSaturation` + φ⁺) (la
satisfaction de ce nutriment, gardée dans `sK`) :

| Transfert | Quantité pendant le tic | De → vers |
|---|---|---|
| entretien | d₀·s·dt | stock mobile → brûlé (`cumul.entretien`) |
| épaississement | dT·s·dt | stock mobile → chantier |
| appétit de pointe | a·(φ*⁺ − p)·dt, au moins − (chantier + épaississement du tic) ; − (chantier + épaississement) si le chantier est retenu | stock mobile → chantier (négatif : le chantier rend) |
| échange avec la réserve | kr·(φ*⁺ − ψ)·dt, au moins − (réserve⁺ − pompe) ; − (réserve⁺ − pompe) si la réserve est retenue | stock mobile → réserve (négatif : la réserve rend) |
| pompe | min(J·dt, réserve⁺) | réserve → stock mobile pour la part (1 − `coutPompe`), brûlé pour la part `coutPompe` (`cumul.pompe`) |
| absorption | `absorption`·dt·(1 − ψ / richesse), au plus la réserve du sol ; seulement si le sol de la cellule a de la réserve et une richesse > 0, si la quantité est positive et si la cellule n'est pas dans un corps délié (`tDelie` = −1 : son corps porte un cœur, de départ ou provisoire ; arbitrage 1 a du directeur sur la correction du lot A ; un délié n'absorbe rien, ni d'un gisement ni des détritus : arbitrage 4 sur la correction 2, tests/delie.test.mjs) | sol → réserve (`cumul.extrait`) |
| prélèvement d'un cœur | h·(φ*⁺ − `phiCoeur`)·dt sur sa cellule, au moins 0 ; 0 si le cœur est retenu | stock mobile → trésor de ce cœur jusqu'à son plafond, le reste aux réserves de son Lobe gras (§ 3.9) |

L'usage de la cellule, remis à 0 au début de l'étape, reçoit `poidsFlux`·(appétit de pointe⁺ + absorption +
prélèvement du cœur) / dt pour chaque nutriment ; les veines y ajouteront le flux net (§ 3.4). L'absorption de tous les
nutriments, et ses moments en x et en y, nourrissent le barycentre de l'absorption :
baryPoids += (dt / `tauBarycentre`)·(absorption du tic − baryPoids), de même pour baryX et baryY avec Σ absorption·x et
Σ absorption·y ; leur rapport (baryX / baryPoids, baryY / baryPoids) est le barycentre lissé.

**Les sorties bornées.** Aucune sortie ne dépasse ce que le corps (au J1, l'organisme) contient. Ses sorties sont l'entretien, l'échange
vers la réserve quand il est positif, le prélèvement du cœur, et l'épaississement plus l'appétit de pointe quand leur
somme est positive ; sa base B est Σ C·φ plus ce que rendent les chantiers et les réserves plus la part mobile de la
pompe. Si les sorties dépassent B, elles sont toutes multipliées par θ = B / sorties (θ = 1 sinon). Avec un solveur
convergé, cela n'arrive pas (les termes bornés y pourvoient : aucune partie de référence ni aucune des parties tirées au
sort de `tests/sorties.test.mjs`) ; un solveur arrêté trop tôt (`iterationsMax` 0) y conduit. `org.etat.reduction` garde
1 − θ du dernier tic (le plus grand sur les nutriments).

**La correction par corps** (cahier du jalon 1, § 7.3, tâche 8 ; cahier du jalon 2, § 3.10.11 : par organisme au J1, par
corps au J2). Les corps du tic sont les composantes du graphe des arêtes du transport de l'organisme (les pas ouverts,
la règle de `composerCorps`), calculées à chaque tic au transport (`monde.travail.racine`, rien n'est gardé d'un tic à
l'autre) : une coupe ou un prélèvement de l'étape 2 est vu par la correction du même tic, une mort du tic précédent par
celle du tic suivant. La réduction θ, Ma, E et la correction ci-dessous se font corps par corps : chaque corps reçoit la
correction de son propre écart, et aucune matière ne passe d'un corps à l'autre (`tests/matiere-acte1.test.mjs`). Un
organisme d'un seul corps fait exactement les sommes du J1. Ma de l'organisme (l'identité ci-dessous) est la somme de
ceux de ses corps, et `org.etat.reduction` le plus grand 1 − θ de ses corps. Chaque sortie est le terme de la matrice évalué en
φ*, avec le même coefficient (s = φ*⁺/(K½ + φ), φ du début du tic), puis bornée par son compte. Le contenu mobile attendu
de l'organisme est Ma = Σ (C·φ − entretien − épaississement − appétit de pointe − échange + part mobile de la pompe −
prélèvement du cœur), sur ses cellules, les sorties multipliées par θ. Le contenu provisoire de chaque cellule est
σᵢ = Cᵢ·φ*ᵢ⁺, et E = Ma − Σ σᵢ est ce que la correction déplace.

- Si Ma ≥ 0 : σᵢ ← σᵢ·Ma / Σ σ quand Σ σ > 0 ; σᵢ ← Ma·Cᵢ / Σ C quand Σ σ = 0. Le total de l'organisme est ainsi
  exactement le total attendu, quel que soit le résidu laissé par le solveur : une résolution inachevée ne peut pas
  diverger.
- Si Ma < 0 : σ ← 0 et φ ← 0 ; le brûlé (L2, `cumul.entretien`, et `monde.brule`) reçoit Ma, négatif, que l'écart du bilan
  compte aussi, et `debordement` { debordement : `stock` } est publié. La réduction θ garde Ma ≥ 0 (à l'arrondi près)
  dans toute partie : seul un état où le stock mobile est déjà négatif y conduit (`tests/lignes.test.mjs`, cas écrit).

Hors de ce cas, rien n'est jamais compté comme un brûlé négatif ni laissé en stock négatif : le transport ne crée pas de
matière (`tests/sorties.test.mjs` : à chaque tic, le brûlé du monde et chaque cumul des organismes ne décroissent jamais,
aucun compte n'est négatif).

**L'identité du transport.** Pour chaque organisme et chaque nutriment, à chaque tic : E = dt·Σ rᵢ + R, à 10⁻¹² près
(rapporté au contenu mobile Σ C·φ), où r = b − A·φ* est le résidu vrai de la dernière résolution (recalculé après le
solveur), et R = Σ (terme·dt − transfert compté) + Σ Cᵢ·min(φ*ᵢ ; 0). Les termes sont ceux de la matrice, chacun avec son
coefficient : entretien et épaississement c·φ*, appétit aG·(φ* − pr), échange kr·(φ* − ψ), pompe −(1 − coût)·J, cœur
hK·(φ* − φC) ; un chantier retenu rend tout (−chantier/dt, sans épaississement), une réserve retenue ce qu'elle a hors de
la pompe, un cœur retenu n'a plus de puits. Le transfert compté est Σ C·φ − Ma (il comprend θ). La borne écrite :
|dt·Σ r| ≤ dt·√(Σ A_ii)·√(rᵀD⁻¹r) (D : la diagonale de A). À chaque tic, `bilan.ecart[k]` += R (+ Ma si Ma < 0).
`monde.travail.identite` garde, pour le dernier tic, par organisme (indice org.id) et par nutriment, 8 nombres : E, dt·Σr,
R, la borne, Ma, Σ σ, Σ C·φ et le cas (0 : Σ σ > 0, 1 : Σ σ = 0, 2 : Ma < 0). `tests/lignes.test.mjs` vérifie l'identité,
recalcule chaque ligne du transport et chaque compte de cellule depuis l'état déclaré et φ* (`monde.solution`), et
s'assure que trois mutations la font échouer (interrupteurs `MUTATIONS` de transport.js : `creditDouble`,
l'épaississement crédité deux fois ; `debitOublie`, l'absorption non retirée du sol ; `phiEtoileDenominateur`,
s = φ*⁺/(K½ + φ*⁺) ; 0 en jeu).

**Le périssable** (si la perte de la cellule est > 0) : `perte`·dt de la part positive du contenu mobile et de la
réserve brûle (`cumul.perissable`), après la correction ; la perte de la cellule est celle de l'organisme (`perte` : 0 pour
S, 0,0174 par seconde pour P, soit 9,9 % par pouls, 0 pour M ; `PERTE_PAR_K`), changée cellule par cellule par le point
d'appel `tauxPerte` (antibiotique 0,052 : `PERISSABLE` ; tissu.js, `perteCellule` ; J3-01, cahier du jalon 3, partie 1
§ 2.1), après la Citerne active (0,0085 pour P, dès qu'une cellule de Citerne active existe, et non par le chargeur :
`perteComposee`, décisions 98 j et 100 d du J3, § 3.21). Enfin φ = contenu / C, recopié dans `phiFin` (que lisent les veines). À la fin de `transporter`,
après tous les organismes, `perirHorsTissu` (perir.js) fait périr de même le chantier de chaque cellule et le trésor de
chaque cœur (à la perte de la cellule du cœur), au brûlé et à `cumul.perissable` (à `pertesDelie` aussi pour une
cellule d'un corps délié) ; le tissu ne périt jamais.

**La matière de tissu et les types** (J3-02, cahier du jalon 3, partie 1 § 2.2). Chaque cellule a un type de tissu,
`typeTissu` (0 ordinaire, 1 organe, 2 cuirasse, 3 blindé, 4 kyste, 5 grenier, 6 gaine ; le champ `tissu` garde la
vocation, Divergence D-2), et une matière de tissu par nutriment, mt[k] = `composition`[k]·m + `mtEcart`[k] (tissu.js,
`matiereTissu`) : `composition` est l'ordinaire de l'organisme ([1,5 ; 0] depuis la Divergence D-1 : le tissu ordinaire
ne contient pas de P), `mtEcart` l'écart d'une cellule d'un autre type (un organe de m = 1 : 0,5 de P). Un type t se
construit à comp_k(t) = `composition`[k] + `COMPOSITIONS`[t][k] − `COMPOSITIONS`[0][k] (`compType`) : l'épaississement
prend comp(t)·Δm au chantier et verse le surcoût à l'écart ; la cellule neuve d'une pointe est ordinaire. Toute perte de
biomasse Δm (résorption, autodigestion, fonte de Rendre, morsure) rend `composition`·Δm plus la part Δm/m de l'écart :
chaque mt[k] perd Δm/m. La matière d'un organisme, la mort, la sortie, le prélèvement de l'observateur et la merci
comptent mt. Un organe entretient aussi P (`ENTRETIEN_TYPE`, 0,010 par seconde et par unité de biomasse : `entretienType`),
et sa satisfaction est le minimum sur S et P. Une cellule ordinaire a un écart nul : elle calcule ce qu'elle calculait au
J2, bit pour bit.

**Le changement de type** (J3-03, cahier du jalon 3, partie 1 § 2.3 ; décision 70 b). Une demande pose `typeCible`[i]
(255, `SANS_DEMANDE` : aucune). La cible vaut mt'[k] = comp_k(cible)·m, relue à chaque tic. Le manque
max(0 ; mt'[k] − mt[k]) = max(0 ; SC[cible][k]·m − `mtEcart`[k]) entre dans le besoin du chantier de la cellule, que
l'appétit de l'épaississement remplit (dk/τM) et que la fin du transport ne rend pas au stock. À l'étape du tissu, après
`ajusterTissu`, `changerTypes` paie d'un bloc : si chaque chantier couvre son manque, tous sont pris au même tic (compte
`construit`) et l'excédent max(0 ; mt[k] − mt'[k]) va à la réserve (compte `recycle`), l'écart devient SC[cible]·m et le
type change ; sinon rien n'est pris et la cellule attend (`typeEnAttente`), avec son type et son entretien. L'attente se
compte (décision 73 f du J3) : `attenteType`[i] (Uint16, en tics, saturé à 65 535) avance de 1 à chaque passage de
l'étape du tissu où la cellule attend, et revient à 0 dès qu'elle n'attend plus (servie, demande effacée ou sans
demande) ; quand il atteint 20·60 + 1 (`ATTENTE_PUBLIEE`, le premier tic du 21e pouls d'attente), l'événement
`typeEnAttente` { org, cellule, vise } (code 38 ; a1 la cellule, a2 le type visé) est publié, une fois. Le passage des
tissus passifs (1/s) sert les demandes sans compter l'attente. Un kyste ne
paie ni ne rend. L'expression d'un allèle de composition (`changerComposition`) change l'ordinaire de l'organisme et
retire Δcomposition·m à chaque écart : mt reste inchangé, et ce qui se construit ensuite se construit à la nouvelle
composition, plus le surcoût du type. Sous le périssable (décision 73 a du J3, proposition B), la part de type du besoin
est divisée par (1 − perte·dt) de la cellule (`perteCellule`), dans l'appétit comme au plafond de la fin du transport :
le chantier plafonné au besoin, puis entamé par `perirHorsTissu`, couvre encore exactement le manque (sans périssable, la
division par 1 est exacte, et le tic ne change pas).

**Les tissus passifs** (J3-04, cahier du jalon 3, partie 1 § 2.4 ; seuils `TISSUS_PASSIFS`). Rien avant l'acte II ni à
K = 1. À chaque contact (tics ≡ 1), une cellule au contact d'une souche étrangère avance `stress` de 10 et remet
`sansContact` à 0, une autre fait l'inverse (contact.js ; Uint16 saturés). Au bloc 1/s (tics ≡ 9, étape `tissusPassifs`
après les intentions), `grenierT` avance de 10 si l'usage hors absorption est sous use0 (0,05), sinon revient à 0
(décision 73 e du J3 : l'usage moins la part que l'absorption du tic y a mise, Σk poidsFlux[k]·absorbé[k]/dt, tableau de
travail `absorbe` rempli par le transport ; le retour du grenier lit le même usage) ; chaque cellule a ses
indicateurs q : stress/180, grenierT/600, et pour la gaine D/max(25 ; Dmax/4) au plus fort de ses arêtes vers ses
voisines de l'organisme, Dmax étant la plus grande conductance des arêtes internes de l'organisme à ce passage (décision
80 du J3 : candidat (i) de la décision 77, adopté par règle fixe ; la condition |Qm[S]| > 0,1 de C1b est ôtée ; le
plancher de 25 garde une plaque aux conductances égales et faibles hors de la gaine, et le seuil relatif ne prend, dans
un corps à hiérarchie de veines, que les plus grosses ; Dmax est lu par organisme, sans tableau neuf : `qGaine` reçoit
d'abord le plus fort D de chaque cellule, puis est divisé par le seuil de son organisme). Une
cellule sans demande en cours, ordinaire ou d'un tissu passif de rang moindre, entre dans la cuirasse (q ≥ 1), sinon la
gaine (q > 1 : une arête passe le seuil), sinon, ordinaire seulement, le grenier (q ≥ 1 et un gisement à 6 cellules au
plus, Chebyshev), si Q = 0,65·moyenne + 0,35·min des q bornés à 1 de ses voisines vivantes de l'organisme vaut au moins
0,2 (décision 11 ; seuil de la décision 73 b du J3, 0,5 avant elle : un front adossé à un corps épais a Q de 0,22 à
0,26 ; sans voisine, Q = 0). Elle revient à l'ordinaire par sa condition propre : cuirasse, sansContact ≥ 300 ;
gaine, plus aucune arête au seuil ; grenier, usage hors absorption > useH (0,1). Les demandes sont servies au passage par `changerTypes`
quand elles peuvent l'être (grenier, gaine et retours gratuits ; la cuirasse attend 1 P par unité au chantier, et son
retour rend 1 P par unité à la réserve). Une demande de cuirasse, de gaine ou de grenier dont l'indicateur q est passé sous
1 est retirée au passage (décision 73 c du J3 : contact perdu, usage repassé ; le P versé reste au chantier, et la
cellule sans demande est évaluée au même passage) ; une demande de vocation (un organe) ne l'est jamais. Une cellule organe, blindée ou kyste n'entre jamais. Le grenier double sa
capacité de réserve Rc (`capaciteReserve` ; le facteur du Lobe gras s'y multiplie). La paroi 2 de la cuirasse appartient à
la partie 2.

**Épaississement, satisfaction, chantiers.** Après tous les nutriments, cellule par cellule :

- satisfaction `sat` = min(1, min des s des nutriments qui entretiennent le tissu) (1 s'il n'y en a aucun) ;
- si m < cible : Δm = (cible − m)·dt / `tauTissu`·s_max, s_max étant la plus grande satisfaction parmi les nutriments du
  tissu (`composition` > 0), puis Δm ≤ chantier / `composition` pour chacun d'eux (loi du minimum) ; si Δm > 0, m += Δm
  et chaque chantier perd `composition`·Δm, qui devient du tissu (`cumul.construit`) ;
- chantier devenu inutile : ce qui dépasse besoin = `composition`·((cible − m)⁺ + `mNeuve` si `front` ≠ 0) retourne au
  stock mobile.

Chaque fois que la capacité C d'une cellule change, ici comme dans les étapes suivantes, φ est multiplié par l'ancienne
capacité sur la nouvelle : le stock mobile de la cellule ne change pas (le prototype fait de même).

### 3.4 Les veines (`veines.js`)

Pour chaque arête de l'organisme, de i vers j, de conductance g = D / ℓ, avec les concentrations de fin de transport
(`phiFin`) :

- flux de chaque nutriment : q = g·(φ[i] − φ[j]) ;
- flux net lissé : `Qm` += (dt / `tauFluxNet`)·(q − `Qm`) ;
- débit : Q = Σ_k `poidsFlux`·|q| ;
- usage : i et j reçoivent chacune ½·Σ_k `poidsFlux`·|`Qm`| ;
- gaine : sup[i] = le plus fort usage du tic précédent parmi les voisines reliées à i par une arête (de même pour j) ;
- conductance visée : u = Q / `Qh`, cible = `Dmin` + `Dmax`·u^μ / (1 + u^μ), μ = `mu` (un multiple de 1/8 : u^μ est un
  produit de 1, u, u² ou u³ et de u^(1/2), u^(1/4), u^(1/8), des racines carrées successives) ;
- D monte vers la cible en `tauMonte` : D += (dt / `tauMonte`)·(cible − D) si cible > D ; il descend en `tauDescend`,
  d'autant plus lentement que l'empreinte e est forte : D += (dt / `tauDescend`)·(cible − D) / (1 + `kEmpreinte`·e)
  sinon ;
- empreinte : x = D / (D + `Dempreinte`) (avec le nouveau D), e += (dt / `tauMarquage`)·(x − e) si x > e,
  e += (dt / `tauOubli`)·(x − e) sinon : une veine doit servir longtemps pour être marquée, et l'oubli est plus lent
  encore ;
- volume : `vol`[i] et `vol`[j] reçoivent chacun √D·ℓ / 2 ; dmx et imx : la plus grosse conductance et la plus forte
  empreinte des arêtes de chaque cellule (lues par le tissu).

Puis la concentration de chaque cellule dont le volume a changé suit sa capacité. Une arête neuve vaut `D0` : à la
naissance d'une cellule, ses arêtes vers les cellules de son organisme par un pas ouvert reçoivent `D0`. À la mort
d'une cellule, ses 8 arêtes reviennent à 0. Entre deux organismes ou par un pas fermé, il n'y a pas d'arête : rien n'y
passe et sa veine reste à 0.

### 3.5 Le tissu (`tissu.js`)

Pour chaque cellule :

- usage effectif s = max(`usage`, `kGaine`·(sup − `qGaine`)) − `usage0` ; cible t = s / (`usageDemi` + s) si s > 0,
  sinon 0. L'usage est celui du tic : appétits, absorption et prélèvement du cœur (transport), flux net (veines) ;
- protection par une grosse veine : avec v = dmx − `Dprotege`, si v > 0, t = max(t, `pVeine`·v / (`DprotegeDemi` + v)) ;
- protection par l'empreinte (si `pEmpreinte` > 0) : t = max(t, `pEmpreinte`·imx) ;
- la cellule d'un cœur repu (d'au moins un nutriment, § 3.9 ; vivant, sur une cellule de son organisme) : t = max(t,
  `pEmpreinte`), la cible d'une empreinte pleine. Un cœur repu n'affame jamais sa propre cellule (arbitrage 2 du
  directeur sur la correction 2 du lot A) : son puits éteint (hK = 0) ne coupe que le prélèvement vers le trésor ; sans
  ce plancher, l'usage de sa cellule (le prélèvement), puis ses veines et leur empreinte s'éteignaient, et la cellule
  fondait jusqu'à la mort (partie de référence, graine 1, plafond 15 S : m 0,08 au tic 6 500, cœur perdu au tic 6 692) ;
- nourriture : si t < `mNourrie` et que la cellule porte un gisement non vide, t = `mNourrie` ;
- `cible` = t (elle sert à l'épaississement du tic suivant, § 3.3) ;
- cellule rendue (`rendue` > 0, § 3.13) : `cible` = 0, ni résorption ni épaississement ; à la place, la fonte (`fonteRendre`,
  appelée par `ajusterTissu` avant le versement du brûlé) ; l'autodigestion reste ;
- résorption : si t < m, Δm = (m − t)·dt / `tauTissu` ; m −= Δm ; pour chaque nutriment, `recyclage`·`composition`·Δm
  va à la réserve de la cellule (`cumul.recycle`), le reste brûle (`cumul.pertes`) ;
- autodigestion (la famine) : Δm = `kFaim`·dt·(1 − `sat` / `sFaim`)⁺·m ; m −= Δm ; pour chaque nutriment,
  `composition`·Δm brûle (`cumul.faim`) si ce nutriment entretient le tissu et que sa satisfaction s < `sFaim` ; sinon
  il va à la réserve de la cellule.

### 3.6 La croissance (`croissance.js`)

En deux phases, chacune sur l'état du début de l'étape (cahier du jalon 1, § 7.4, tâche 6) ; une cellule qui naît pendant
l'étape attend le tic suivant.

Phase 1, les demandes (organismes dans l'ordre de `ordre(monde)`, cellules dans celui de `org.liste`, sans effet sur le
résultat) : chaque cellule i où `front` = 1 et dont chaque chantier contient le prix d'une cellule neuve
(chantier ≥ `composition`·`mNeuve` pour chaque nutriment du tissu) demande la voisine j de direction `bdir`, avec la
valeur v_i = min_k chantier_k / `composition`_k (nutriments du tissu). Si j n'est plus libre (un mur, ou une cellule de
n'importe quel organisme) ou si le pas vers j s'est fermé depuis la note (une cellule d'un autre organisme à un coin),
`front` = 0 et rien d'autre.

Phase 2, les naissances :

- chaque cellule demandée va à la demande de plus grande valeur ; à égalité exacte entre deux demandes ou plus, du même
  organisme ou de deux organismes, elle reste vide (deux pointes du même organisme : une seule naissance, payée par le
  plus gros chantier au sens de v) ;
- une naissance en diagonale dont une cellule de coin est gagnée au même tic par un autre organisme n'a pas lieu : le
  pas se fermerait (précision du portage, que le cahier ne tranche pas ; pour un pas droit, les « coins » sont la mère
  et la cellule demandée) ;
- les naissances se font par indice croissant de la cellule neuve j : m = cible = `mNeuve`, `dir` = `bdir` de la mère,
  cap (`capX`, `capY`) = celui de la mère et `ecart` = ecart_mère + cap × u (u le pas de la mère vers j, § 3.2), `ne` = tic (première note au tic + 4, § 3.2), `front` = 2, ses arêtes vers les cellules de son organisme par un pas
  ouvert valent `D0` ; pour chaque nutriment, le prix `composition`·`mNeuve` devient son tissu (`cumul.construit`), le
  reste du chantier de la mère passe au chantier de j et celui de la mère est vidé ; la mère et j se partagent le stock
  mobile de la mère à concentration égale : φ = C_mère·φ_mère / (C_mère + `capacite`·`mNeuve`) ; puis la révélation
  autour de j (§ 3.8, crochet de naissance) ;
- une pointe qui a demandé et n'a pas sa cellule (prise par une autre demande, égalité, coin) prend `front` = 0, jusqu'à
  sa note suivante.

Ni la naissance ni l'épaississement (§ 3.3) ne vident un chantier au-delà de ce qu'il contient : aucun chantier n'est
jamais négatif, et le corps ne construit d'un nutriment que ce qu'il en a de libre, plus ce que son tissu lui rend
(`cumul.recycle`), plus ce qu'il extrait. `tests/minimum.test.mjs` le vérifie à chaque tic à deux nutriments : sans
second nutriment nulle part, aucune naissance et jamais plus de tissu qu'au départ ; sans gisement du second, le corps
pousse de son stock de départ puis s'arrête ; le second retiré du sol, la construction ne dépasse plus le stock du corps.

### 3.7 Les morts (`croissance.js`, `corps.js`)

En deux phases (cahier du jalon 1, § 7.4, tâche 6). Relevé (`morts`) : sur l'état du début de l'étape, pour chaque
organisme par numéro croissant, de la fin de `org.liste` au début, les cellules dont m ≤ `mMort`, marquées
(`monde.travail.mourante`). Enterrement (`enterrer`) : d'abord le refuge des cœurs (§ 3.9, `refugierCoeurs`), puis
les cellules relevées meurent, dans cet ordre (`mourir`), puis leurs marques s'effacent. Pour une cellule de biomasse m qui a nb voisines vivantes de son organisme par un pas ouvert (une voisine
marquée, qui meurt au même tic, n'est pas vivante : elle ne reçoit rien), et pour chaque nutriment :

- total = r·`composition`·m + C·φ + réserve + chantier, avec r = `recyclage` si nb > 0 et r = 1 si nb = 0 ;
- si nb > 0, chaque voisine vivante reçoit total / nb dans sa réserve (la dernière reçoit ce qui reste, pour que la somme soit
  exacte) ; (1 − `recyclage`)·`composition`·m brûle (`cumul.pertes`), `recyclage`·`composition`·m est compté comme
  rendu (`cumul.recycle`) ;
- si nb = 0, tout va au sol de la cellule, comme détritus : réserve du sol += total, richesse portée au moins à
  `richesseDetritus` (`cumul.detritus` ; `tests/regles.test.mjs`).

La cellule est retirée (ses champs vivants et ses 8 arêtes reviennent à leur valeur par défaut), laisse du mucus
(mucus = 1) et `org.etat.mortes` augmente ; si un cœur y battait encore (sans refuge), il est tué (§ 3.9). Ce que laisse chaque cellule ne
dépend que de l'état du début de l'étape (aucune ne reçoit rien d'une autre qui meurt au même tic) : l'ordre des morts
ne change aucune matière. Une coupe (§ 4) tue par `mourirAuSol` : toute la matière de la cellule (tissu, stock mobile,
réserve, chantier) va au sol comme détritus, richesse portée au moins à `richesseDetritus`, et la plaie laisse du mucus
(mucus = 1 : cahier du jalon 1, § 7.4, tâche 6, « une cellule isolée, coupée ou tuée met tout au sol : richesse ≥ 1,
mucus 1 » ; avant le lot 0b, la plaie ne laissait pas de mucus). Les détritus
n'ont pas de numéro de gisement : ils nourrissent le tissu posé dessus (absorption), mais ne comptent pas comme
gisement pour les pointes ni pour `mNourrie`.

### 3.8 Le sol (`sol.js`)

`poserGisement(monde, { k, x, y, rayon, quantite, richesse = 1,5, odorat = 6 })` : chaque cellule du disque de rayon
`rayon` autour de (x, y), dans la maille et sauf les murs, reçoit `quantite` de réserve du nutriment k, une richesse au
moins égale à `richesse`, et le numéro du gisement (une cellule déjà prise par un gisement passe au nouveau). Seule la
matière posée est comptée : avant le premier tic, elle fait partie du total initial ; après, elle est comptée dans
`monde.apporte[k]`. Fiche : `monde.etat.gisements[numero]` = { numero, k, x, y, rayon, richesse, odorat, initial
(matière posée), reste, atteint, atteintPar (le premier organisme posé dessus), epuise }. Un gisement qui ne pose rien
(tout son disque dans les murs) est épuisé dès sa pose, sans odeur ni `gisementEpuise`. Arguments invalides (k qui
n'est pas un nutriment, x, y ou `rayon` non entiers, `rayon` négatif, `quantite`, `richesse` ou `odorat` négatifs ou
non finis) : RangeError, et rien n'est posé.

Odeur : pour chaque gisement non épuisé dont l'odorat est positif, o = min(1, 1 − (distance au centre − rayon) /
odorat) sur le carré de demi-côté rayon + ⌊odorat⌋ ; `odeur` est le maximum de o sur les gisements, 0 ailleurs.

Une fois par seconde :

- `mucus` : mucus ·= `effacementMucus`, partout ;
- `gisements` : le reste de chaque gisement est recompté (la réserve de son nutriment sur les cellules de son disque qui
  portent encore son numéro) ; la première fois qu'une cellule d'un organisme est posée dessus, `gisementAtteint` est
  publié, avec le plus petit identifiant des organismes présents ; la première fois que le reste est nul (ou négatif),
  `gisementEpuise` ; puis l'odeur est refaite avec les seuls gisements non épuisés.

**Pénombre** (cahier du jalon 1, § 4.4 ; `tests/penombre.test.mjs`). Chaque organisme o a un champ déclaré `revele`
(Uint8, une valeur par cellule) : revele[o][i] devient 1, pour toujours, quand une cellule de o naît à distance ≤ 60 de
i (`RAYON_REVELATION`, 12 cellules). La distance est celle des appels : pas de 5·f (droit) ou 7·f (diagonale), f le
facteur de longueur de l'arête ; seuls les murs arrêtent la recherche (une cellule étrangère ne cache rien), un pas en
diagonale est fermé par un mur de coin. `revelerAutour(monde, org, i)`, au crochet de naissance (toute naissance : semis,
croissance), fait cette recherche bornée depuis la cellule née : algorithme de Dial sur des distances entières à b = 0,
Dijkstra à tas indexé sinon (additions et comparaisons seules, départage par indice) ; ses tableaux de travail sont
remis à zéro cellule touchée par cellule touchée, sans allocation. Les cellules de départ révèlent donc leur entourage
au chargement.

Un gisement est révélé à o dès qu'une de ses cellules l'est : son bit (id − 1) s'allume dans
`monde.etat.gisementsReveles[numero]` (état déclaré) et `gisementRevele` { gisement, org } est publié, une seule fois par
gisement et par organisme. Un gisement posé plus tard sur des cellules déjà révélées est révélé à sa pose.
`gisementRevele(monde, numero, org)` le lit.

**Tache floue.** `tache(monde, numero, sortie)`, fonction pure de l'état déclaré (la même après restauration), remplit
et rend `sortie` = { cx, cy, rayon, classe } : un disque de rayon r + 6, centré sur le centre du gisement décalé du
vecteur entier (dx² + dy² ≤ 36 ; ces 113 vecteurs rangés par (dy, dx) croissant) de rang hache(numero − 1, graine)
mod 113 (numero − 1 : le numéro du gisement dans le lieu ; le monde numérote à partir de 1) ; classe de la matière de
départ (`initial`) : 0 petite (< 200), 1 moyenne (< 1 000), 2 riche. Elle contient toujours le gisement (|décalage| ≤ 6).

### 3.9 Les cœurs et le trésor (`coeur.js`)

Chaque organisme porte ses cœurs, quatre au plus, dans `org.etat.coeurs` (cahier du jalon 1, § 7.3, tâche 2).
`coeurs[0]` est le cœur de départ, que pose `placerCoeur(monde, org, i)` (il naît là s'il n'existe pas, son premier
battement au premier tic multiple de `periodePouls` à partir de maintenant ; une erreur si la cellule n'est pas à
l'organisme : un cœur n'est jamais posé sur un mur ni sur un autre organisme). La cellule d'un cœur a `tissu` = 1. Un
cœur : `cellule` ; `tresor[k]`, un compte de matière ; `phase` (0 au J1) ; `prochain`, le tic de son prochain battement,
et `rang`, ses battements depuis sa naissance (§ 3.1) ; `repu[k]` ; `faim`, ses pouls de faim d'affilée ; `provisoire`
(1 : né sur un corps délié) ; `cible`, la cellule que vise sa migration de faim (−1 hors d'un épisode) ; `deplacement`
{ x, y, actif }, la cible d'un `deplacerCoeur` (commande fermée au J1 : jamais actif). `celluleCoeur(org, c = 0)` rend la
cellule du cœur c, −1 s'il n'existe pas. Le cœur que lisent les structures est `coeurs[0]` ; le Fragment, lui, se lit sur
tous les cœurs de `coeurs[]` : une composante du corps qui en porte un n'est pas un Fragment.

- **Prélèvement** : le puits h·(φ' − `phiCoeur`) du transport sur la cellule de chaque cœur (§ 3.3), chaque nutriment pour
  lui-même. La quantité q que prend le cœur c (`crediterTresor(monde, org, k, c)`, q lue dans monde.travail.credit[0])
  remplit d'abord son trésor jusqu'à son plafond : trésor += min(q, (plafond − trésor)⁺). Le reste va aux réserves de son Lobe gras (`verserAuLobe`) au
  prorata de la place libre (Rc − réserve)⁺ de chaque cellule, et, au-delà de la place libre totale, au prorata de Rc.
  Rien ne brûle au cœur : `cumul.gaspille` reste nul. `cumul.coeur` += q ; pour l'organisme, `prelevement` = Σ q / dt sur
  ses cœurs et `revenu` += (`prelevement` − `revenu`)·dt / `tauRevenu`, à chaque tic.
- **Plafond** (`plafondCoeur(monde, org, k, c = 0)`) : il vient de l'acte du lieu, `monde.etat.acte`. Il vaut
  [15, 0, 0] à l'acte I (15 S depuis la chronique recalée, arbitrage 2 du directeur sur la correction du lot A ; décision 58
  du jalon 3 : la ligne `PLAFONDS[1]` de la table est le seul plafond de l'acte I, le paramètre `plafondActeI` est retiré,
  et le repli « puits éteint » à 120 avec lui ; J1-27, qui se juge à 60, pose `PLAFONDS[1][0]` = 60 le temps de sa partie), [120, 60, 0] à l'acte II et
  [200, 80, 45] à l'acte III et après ; [40, 20, 15] pour un cœur provisoire, à tout acte ; 0 pour un quatrième nutriment.
  Hors d'un lieu (acte 0 : les scènes du corps, ses essais et ses outils), le trésor n'a pas de plafond et les cœurs n'ont
  pas de Lobe gras. Décision 46 (jalon 2) : tant qu'une carte attend son expression (`etatJ2.expressionEnAttente`), le
  plafond du cœur de départ (rang 0) pour le nutriment du prix (`prixExpression`) monte au prix s'il le dépasse (40 S à
  l'acte I) ; il revient à la valeur de l'acte quand le prix est brûlé.
- **Lobe gras** (`lobeGras(monde, c, sortie)`, à chaque tic, dans le transport, pour chaque cœur) : les cellules du corps
  du cœur à distance ≤ 15 de sa cellule c, au plus 29. Le corps est la composante connexe de c par les pas ouverts entre
  cellules de l'organisme (la règle de `composerCorps`), prise sur l'état présent par un parcours depuis c (le champ
  `corps` n'est recalculé qu'au tic de reste 9) : une cellule de l'organisme d'un autre corps, délié ou non, n'entre
  jamais dans le Lobe, même à portée. La distance est celle du chanfrein, pas droits 5 et diagonaux 7, sans le facteur de
  longueur des arêtes ; un mur ou une cellule d'un autre organisme bloque, et ferme une diagonale dont elle est une
  cellule de coin ; une cellule vide, ou de l'organisme dans un autre corps, ne sert que de passage. Une cellule à portée
  de deux cœurs va au premier de `coeurs[]`. La réserve d'une cellule
  du Lobe a une capacité doublée, Rc = 2·`capaciteReserve`·m, qui entre dans ψ comme dans kr (§ 3.3). Une cellule qui sort
  du Lobe garde sa réserve, que l'échange ordinaire rend ensuite.
- **Repu** (`evaluerRepu(monde, org)`, après les transferts du transport, pour chaque cœur) : `repu[k]` passe à 1 si
  trésor_k ≥ plafond_k et si Σ réserve_k de son Lobe ≥ 0,95·Σ Rc de son Lobe, ce qu'annonce `coeurRepu` ; il repasse à 0
  dès que trésor_k < 0,9·plafond_k. Le cœur repu d'un nutriment ne le prélève plus : son puits est éteint tant que repu
  vaut 1 et que son trésor est à 0,9 du plafond ou plus, si bien qu'une dépense qui le fait passer sous ce seuil rallume
  le puits au tic suivant. Le puits éteint ne coupe que le prélèvement vers le trésor : la cellule d'un cœur repu garde
  au moins la cible d'une empreinte pleine (`pEmpreinte`, § 3.5).
- **Cœur en détresse** (arbitrage 1 du directeur sur la correction 3 du lot A, 07/12, 16 h 10, révisé par l'arbitrage 2
  sur la correction 4, 07/12, 17 h 35 ; `COEUR_DETRESSE` = 15 et `COEUR_SORTIE` = 20, coeur.js). La détresse est un état
  déclaré du cœur (`detresse`, `arme`), avec une hystérésis. La taille t de son corps (les cellules vivantes de
  l'organisme qui portent l'étiquette `corps` de sa cellule, du dernier calcul des corps) est comptée à chaque tic par le
  transport ; une cellule née depuis ce calcul a le corps 0, et un cœur posé dessus garde son état jusqu'au calcul
  suivant. Le cœur s'arme dès t ≥ 20 (la graine de 13 cellules de la scène de référence n'est donc pas en détresse au
  départ) ; armé, il entre en détresse quand t < 15, et en sort quand t ≥ 20. En détresse, il n'est jamais repu
  (`evaluerRepu` lit la détresse posée par le transport du même tic ; le plancher d'empreinte de sa cellule, § 3.5, ne
  s'applique donc pas) et son puits vers le trésor est coupé ; il n'a pas de dégel (celui de la correction 4, h·`phiCoeur`
  par seconde rendu à sa cellule, vidait le trésor en oscillant ; il est retiré). Cellule qui meurt : la partie est perdue
  comme avant. Sans cette règle, la boîte de J1-08 (référence sans joueur) finissait aux graines 2 à 5 avec un
  organisme d'une ou deux cellules, le cœur repu, 15 S gelés et la cellule tenue à m = 0,60 par le plancher : ni perdue,
  ni gagnée (docs/v2/j1/lot-a.md, § 15.2).
- **Interrupteurs des replis** (cahier du jalon 1, § 2.4 ; éteints par défaut, sauf `retenueLobe`) : `retenueLobe` (§ 3.3 ; 1 par défaut, en jeu comme dans les essais : J1-27 manque sans lui, arbitrage 5
  du directeur sur le lot 0a), `rendreTresor` et `pasFaim` (ci-dessous). Avec `rendreTresor` = 1, un cœur dont la faim vaut 3 ou
  plus (migration de faim, ci-dessous) rend à chaque tic, dans l'étape des cœurs, au stock mobile de sa cellule c une part
  de son trésor de chaque nutriment : q = min(trésor_k, (`phiCoeur`_k − φ_k(c))⁺·g·dt·C/(C + g·dt)), g = `prelevement`_k,
  C = `capacite`_k·m + `capaciteVeine`_k·vol, et φ_k(c) += q/C. C'est au plus g·(`phiCoeur` − φ)⁺·dt, la borne du cahier :
  la quantité du pas implicite de la cellule seule, qui ne porte jamais φ au-dessus de `phiCoeur` (le pas explicite, quatre
  fois la place sous `phiCoeur` aux valeurs par défaut, la dépasserait et le cœur reprendrait au tic suivant ce qu'il vient
  de rendre).
- **Dépense** : `depenser(monde, org, k, quantite, c = 0)` débite le trésor du cœur c de `quantite`, qui brûle
  (`cumul.depense`), et rend true ; si ce cœur n'existe pas, si son trésor ne suffit pas, si k n'est pas un nutriment ou si
  `quantite` n'est pas un nombre fini positif ou nul, elle rend false sans rien débiter.
- **Corps et délié** (`composerCorps`, au tic de reste 9 modulo 10, pour tous les organismes, après les morts) : les corps
  sont les composantes connexes des arêtes de chaque organisme (cellules reliées par des pas ouverts), numérotés de 1 à n
  dans l'ordre des organismes puis de leurs listes (champ `corps`). Un corps sans cœur est délié : ses cellules sans
  `tDelie` prennent `tDelie` = tic, et `delie` { corps, cellules } (cellules : la taille du corps) est publié quand il en a
  de nouvelles ; un corps qui a un cœur remet `tDelie` à −1. Un corps délié a ses pointes gelées (`delieGele` = 1, la règle du jeu ; 0 dans la seule scène de l'exploration sans cible, § 3.3, pointes servies) et pas de puits (§ 3.3),
  et il n'absorbe pas (§ 3.3, ligne absorption) : il vit de ce qu'il contient, ses cellules maigrissent et meurent par les
  règles existantes ; le cœur provisoire d'un délié qui a son droit lui rend l'absorption. **Droit au cœur provisoire**
  (arbitrage 3 du directeur sur la correction 2 du lot A) : il se lit à la naissance du délié (toutes les cellules du
  corps nouvellement déliées, 30 au moins au calcul où il devient délié) et se garde tant que le corps délié qui porte ces
  cellules en a au moins 15 (champ `droitProvisoire`, écrit à chaque calcul pour toutes les cellules ; un corps qui a un
  cœur le remet à 0). Un délié n'absorbe pas et maigrit : sans cette règle, un délié né à 31 cellules passait sous 30
  avant ses 180 tics et ne recevait jamais de cœur (référence, graine 2, coupe au tic 4 200).
  **Le statut délié est calculé une fois par seconde** (au tic de reste 9, avec les corps) : entre une séparation (coupe,
  mort) et le calcul suivant, un morceau sans cœur garde `tDelie` = −1 et absorbe encore, jusqu'à 9 tics. Accepté par le
  directeur (arbitrage 7 sur la correction 2 du lot A) : dans la scène de tests/delie.test.mjs coupée au tic 11, le
  morceau du gisement B en prend 0,66 S (99,0151 → 98,3598) avant d'être délié au tic 19.
  **Tenir un gisement** (arbitrage 1 b du directeur sur la correction du lot A ; `gisementTenu(monde, org, numero, lab)`,
  fonction de lecture hors du tic) : au moins une cellule vivante de l'organisme, dans un corps qui porte un cœur (de
  départ ou provisoire ; `lab` > 0 : ce corps seulement), est sur le gisement, d'après les corps du dernier calcul. Le
  drapeau `atteint` d'un gisement (§ 3.8) reste pour la révélation et l'événement `gisementAtteint`, jamais pour tenir ;
  J1-08 compte les gisements tenus (`cibleJ108`, tools/morceaux.mjs) ; la règle du lieu (flocon tenu : 8 cellules reliées
  à un cœur non provisoire, cahier § 4.6) en est un cas plus strict.
  (Le compte de ses pertes, cumulDelie, vient avec le bilan à quatre termes : tâche 5 du lot 0a.)
- **Migration de faim** (`migrerCoeurs`, à chaque tic, après les corps) : à la fin de chaque pouls (tic de reste
  `periodePouls` − 1), la faim de chaque cœur augmente de 1 si le surplus de sucre de sa cellule, φ − `phiCoeur` (sucre),
  est sous `faimCoeur`, et revient à 0 sinon. Aux tics de reste `pasFaim` − 1 modulo `pasFaim` (59 ; 29 et 59 au repli
  « cœur relié », `pasFaim` = 30), un cœur dont la faim atteint 3, dans un organisme qui absorbe (baryPoids > 0), fait un
  pas gratuit vers sa cible : la cellule de son corps la plus proche du barycentre lissé de l'absorption (baryX /
  baryPoids, baryY / baryPoids, § 3.3), par dx² + dy², la plus petite en indice en cas d'égalité. Le pas suit un plus
  court chemin dans son corps (pas ouverts entre ses cellules, pas droits 5 et diagonaux 7 multipliés chacun par le
  facteur de longueur de son arête ; à distance égale, la voisine de plus petit indice). Il ne bouge pas si une cellule
  d'un autre organisme est à 6 cellules au plus (dx² + dy² ≤ 36), ni pendant un `deplacerCoeur` actif (ses pas ordonnés sont alors gratuits, ci-dessous). Annonces :
  `coeurAffame` { coeur, cible } au premier pas d'un épisode (la faim revenue sous 3 le finit : `cible` = −1),
  `coeurDeplace` { coeur, vers, cause : 'faim' } à chaque pas. Elle remplace le cœur affamé du prototype (`coeurMobile`,
  retiré) : un cœur ne bouge plus d'une case par seconde, mais d'un pas par pouls au plus, après trois pouls de faim.
  Rejugée à Premier contact, où le cœur se déplace aussi sur ordre depuis la tâche S1-2a2, par la règle de 155 (c) : elle y reste, le
  Scripté perd la graine 2 sans elle (`docs/v2/s1/releves/s2a2-coeur-fixe.jsonl`).
  **En place** (`coeurFixe`, une donnée de lieu, 0 ou 1, décision 155 c du J3 : 1 à l'Éveil, au Détour et à La lampe, posée à
  l'état du lieu par `lieux/charger.js` ; absente, la marche d'avant, pour les rivales, Premier contact (le Scripté y perdrait
  une victoire), Le dédale, Carmin, les scènes d'essai et
  une partie sauvée avant elle) : le cœur affamé du joueur ne fait aucun pas. Sa faim se compte comme avant ; `coeurAffame`
  se publie au pouls où elle atteint 3, avec `cible` = −1 (aucune marche). Le refuge et le relais d'un cœur mort ne changent
  pas. Mesure : `tools/sondes/coeur-fixe-s1.mjs`, `docs/v2/s1/releves/155-coeur-fixe.jsonl`.
  Une marche ne se date dans la trame (champ 48) que si elle aura lieu : `coeurIrait` relit les conditions de la migration, sauf
  la faim et l'heure (décision 157 e). Un cœur déjà sur sa cible n'a donc plus de date.
- **Déplacer le cœur** (`avancerDeplacements`, au tic de reste 9 modulo 10, avant la migration de faim ; J3-83 ; commande `deplacerCoeur`, § 4) : un pas
  par seconde vers la cible, par un plus court chemin de son corps, `PRIX_PAS_COEUR` = 2 S par pas pris, brûlés de son trésor ; sous 2 S le pas attend.
  L'ordre finit quand la cible est atteinte, quitte le corps ou s'en trouve coupée.
  **Le dernier pas** (décision 261 a du J3, lot T3-5 ; `butDuCoeur`, `dehorsDuCorps`) : envoyé hors de son corps, le cœur du joueur va à la cellule de ce corps la plus proche de l'endroit demandé par le sol (décision 230), et
  n'attend que s'il y est. Là où l'objectif est de sortir le premier cœur d'un disque (`sortie`, Le dédale), ce cœur envoyé dehors prend avant tout une cellule de son corps déjà dehors, la plus proche de lui par ce corps,
  puis d'indice le plus petit : elle peut être aussi loin que lui de l'endroit demandé, ou un pas plus loin, et il attendait là, à un pas de la sortie. Ailleurs, et pour un autre cœur, rien ne change.
  **Affamé, il va où on lui dit, gratuitement** (décision 164 g du J3, tâche S1-2a3 ; `pasGratuit`) : pour le joueur, là où la marche de faim est
  ouverte (pas de `coeurFixe`), tant que ce cœur a faim (3 pouls, la condition même de la marche), ses pas ordonnés ne coûtent rien, trésor vide ou
  non, et vont au rythme de cette marche : un pas aux tics de reste `pasFaim` − 1. Dès qu'il n'a plus faim, le prix et le pas par seconde reviennent.
  La faim qui dit le prix est lue sur la cellule qu'il quitte, comme la migration la compterait à ce tic s'il y restait : le pouls qui l'y rassasie rend le
  pas payant, celui où elle atteint 3 le rend gratuit. La migration, juste après, la compte sur la cellule où il arrive : le pas qui mène au sucre est
  donc gratuit et finit la faim ; celui qui quitte le sucre est payé.
  **Affamé et pressé, il court** (décision 165 e du J3 ; `rythmePas`, `coeurPresse`) : tant qu'une rivale presse ce cœur, ses pas gratuits vont d'un par
  seconde, comme les pas payés. « Pressé » se lit dans l'état : sa ligne de merci, comptée dès le premier pas de contact où une rivale le presse, libérée au
  premier sans pression (§ 3.14) ; ou le sort qu'une rivale annonce au joueur. Pressé sans faim, il paie ; sans ordre, rien ne change.
  Un pas gratuit qui arrive laisse l'ordre actif jusqu'au passage suivant : la marche n'ajoute pas un second pas au même tic. « Une rivale à 6 cellules »
  et « un organisme qui n'absorbe rien » retiennent la marche autonome, non les pas ordonnés : ce sont des conditions du choix du cœur, pas de sa faim.
  L'aperçu (`fantome.js`, champ 45) lit les mêmes fonctions : 0 S tant qu'il a faim, et les tics par pas. Mesures : `tools/sondes/coeur-affame-s1.mjs`,
  `tools/sondes/coeur-presse-s1.mjs`.
- **Cœur provisoire et fonte** (`coeursProvisoires`, au tic de reste 9 modulo 10, après les corps et la migration).
  Fontes d'abord, du plus grand rang au plus petit : un cœur provisoire dont le corps est celui d'un autre cœur fond dans
  le premier cœur non provisoire de ce corps (rang dans `coeurs[]`), sinon dans le provisoire de plus petit rang (entre
  deux provisoires, celui de plus grand rang fond) : sa cellule redevient tissu ; son trésor passe à l'autre cœur jusqu'au
  plafond de celui-ci, l'excédent va au Lobe gras de l'autre cœur, et ce qui n'y trouve pas place brûle (`cumul.tropPlein`, la ligne L6 du bilan du pouls, et non `cumul.pertes`, L4, celle du tissu) ;
  il quitte `coeurs[]` (les suivants avancent d'un rang) ; `coeurFondu` { coeur, recoit } (rangs d'avant son départ).
  Puis naissances : un corps délié depuis 180 tics au moins (tic − le plus petit `tDelie` du corps ≥ 180), qui a son
  droit au cœur provisoire (ci-dessus), dont une porte un gisement non épuisé, reçoit un cœur provisoire sur sa cellule de plus grand `vol` (la plus
  petite en indice en cas d'égalité) : trésor 0, plafond [40, 20, 15], le prochain battement et la phase de `coeurs[0]`
  (sans cœur de départ : le prochain multiple de `periodePouls`), aucun jeton ; son corps n'est plus délié ;
  `coeurProvisoire` { coeur, cellule }. Jamais de cinquième cœur.
- **Refuge du cœur** (`refugierCoeurs`, au début de l'enterrement, § 3.7 ; arbitrage 2 du directeur sur le lot 0b, règle
  nouvelle : la révision 3 tuait le cœur avec sa cellule) : un cœur dont la cellule meurt de maigreur (relevée, m ≤
  `mMort`) n'est pas tué ; il passe sur la voisine de son corps (8 voisines, même organisme, pas ouvert) vivante après
  l'enterrement (pas relevée), qui ne porte pas déjà un cœur, du plus grand m (m ne change pas pendant l'enterrement),
  départage par indice. Organismes par numéro croissant, cœurs par rang croissant dans `coeurs[]`. Le trésor suit le cœur ;
  la matière ne change pas ; sa vocation passe à la nouvelle cellule. `coeurDeplace` { coeur, vers, cause : 'refuge' }.
  Sans telle voisine, il meurt avec sa cellule (cœur tué, ci-dessous). Une cellule coupée, tuée ou isolée tue toujours son
  cœur. Mesuré sur la scène à deux organismes (600 s, graines 1 à 12) : avant la règle, 6 cœurs perdus (graines 1, 2, 6,
  9, 11, 12, de 27 à 105 s) et un contact de 0 à 41 cellules ; après, aucun cœur perdu, 10 refuges, un contact de 16 à 41.
- **Cœur tué** (`tuerCoeur`, au moment où meurt la cellule d'un cœur : mort naturelle sans refuge ou coupe, hors de
  Traiter, qui n'existe pas au J1) : son trésor tombe au sol de sa cellule (`deposerTresor`) : réserve du sol += trésor, richesse
  portée à 2 au moins pour chaque nutriment dont il avait du trésor ; c'est compté parmi les pertes de l'organisme vers le
  sol (`cumul.detritus`), jamais comme apporté, et la matière reste exacte. Le reste d'une Poussée en cours de ce cœur
  (`poussee.reste`, compté parmi les trésors) tombe de même au sol de sa cellule, avec le trésor (jalon 2 ; décision 56,
  adoptée). Il quitte `coeurs[]` (les suivants avancent
  d'un rang : au J1, aucun relais ne remplace `coeurs[0]`) ; `coeurPerdu` { coeur, cellule }. Son corps devient délié
  s'il n'y reste aucun cœur, au calcul des corps suivant. Un cœur mort ne renaît jamais : sans cœur, l'organisme n'a ni
  battement ni prélèvement, et ses pointes sont gelées.
- **Morceaux** (`morceauCoeurs`, appelée par `composerCorps` après l'étiquetage des corps, avant le statut délié ;
  arbitrage 1 du directeur sur le rapport de correction du corps, `coeurMorceau` = 1 par défaut) : quand un corps se
  sépare **sans coupe du joueur ni de rivale** depuis le calcul des corps précédent (morts de maigreur, fonte, refuge :
  `org.etat.ticCoupe`, le tic de la dernière coupe qui a ôté des cellules, posé par `couperSegment`, est ≤ tic − 10), le
  cœur passe dans le morceau le plus grand en cellules. Les morceaux d'un cœur sont les corps de ce calcul qui contiennent
  des cellules de son corps du calcul précédent ; départage par biomasse, puis par plus petite cellule ; si ce morceau
  n'est pas le sien et ne porte pas déjà un cœur, le cœur y passe, sur sa cellule au plus grand volume de veines
  (départage par indice), et son ancien morceau devient délié (tDelie = tic, `delie`). Cœurs par rang croissant. Le
  trésor suit le cœur, la matière ne change pas, la vocation passe à la nouvelle cellule ; `coeurDeplace` { coeur, de,
  vers, cause : 'morceau' } (cause 4 de la trame, que le lot A ajoute). **Une coupe garde la règle écrite** : le cœur
  reste dans son morceau, même petit (couper reste un geste qui coûte). `coeurMorceau` = 0 rend la règle écrite à toute
  séparation. Avant le premier calcul des corps, il n'y a pas de corps précédent, donc pas de séparation. Mesuré sur la
  partie de référence avec son joueur (b = 0, 600 s, sans coupe ; `tests/morceau.test.mjs`) : secondes où le corps du
  cœur a moins de la moitié des cellules, 24,5 % sur la graine 1 avec la règle écrite (le cœur restait dans un morceau de
  40 cellules sur 327 au tic 2 709), 0 % sur les graines 1 à 5 avec la règle. L'ancienne règle des outils
  (`rassemblerCoeurs`, `RAPPORT_MORCEAU` : le cœur de départ dont le morceau a moins de la moitié des cellules passe dans
  un morceau 1,5 fois plus grand) n'est plus une étape du tic : elle ne joue qu'appelée, par les essais qui la vérifient.
  Calculé pour chaque cœur à chaque calcul des corps, sans branche, et `morceauAvant` (la comparaison de deux morceaux,
  qui somme leurs biomasses) essayé à chaque tic par la migration de faim : la première séparation ne désoptimise rien
  (§ 11).

### 3.10 Les intentions (`intention.js`)

Les cibles d'un organisme sont ses épingles (`org.etat.intentions`, de la plus ancienne à la plus récente, chacune
{ n, x, y, type, t0 } : son numéro, qui croît à partir de 1, sa cible, son type, 1 gisement ou 2 étendue, et son tic de
pose) et sa cible de scène (`org.etat.visee`, commande `viser`, −1 : aucune). L'attrait de la cellule i est
`attrait`[i] = (`porteeIntention` − d(i) / 5)⁺, où d(i) est la distance de chanfrein 5-7 de i à la cible la plus proche
(un pas droit vaut 5, un pas en diagonale 7, chacun multiplié par le facteur de longueur de son arête si
`bruitLongueur` > 0), en contournant les murs par des pas ouverts ; les cellules des organismes ne l'arrêtent pas ;
au-delà de la portée, l'attrait est nul. Sans cible, il est nul partout. (Choix : l'attrait n'est recalculé que quand
les cibles changent, et un autre organisme bouge ; s'il arrêtait l'attrait, son ombre y resterait après son départ.
L'obstacle est tenu là où il agit : une pointe ne pousse ni dans une cellule d'un autre organisme ni par une diagonale
qu'il ferme, § 3.2 et § 3.6 ; `tests/organismes.test.mjs`.)

**Jetons** (cahier du jalon 1, § 7.4, tâche 4 ; `tests/jetons.test.mjs`). `org.etat.jetons` : deux jetons à l'acte I
(`JETONS_ACTE_I` ; un de plus par relais dès le J3, six au plus ; un cœur provisoire n'en donne aucun), chacun
{ etat, fin, x, y, type } : etat 0 libre, 1 pris, 2 immobilisé (réservé à la Poussée du J2 : jamais au J1), 3 verrouillé
jusqu'au tic `fin` (−1 hors d'un verrou) ; x, y, type : la cible d'un remplacement en attente (−1, −1, 0 sans cible).
Les jetons sont interchangeables : une épingle posée prend le premier jeton libre ; une épingle retirée libère ou
verrouille le premier jeton pris (il y a toujours autant de jetons pris que d'épingles). `intentionsMax` n'existe plus.

- Un Appel prend un jeton libre (refus « aucun jeton » sinon). Si la cible est déjà occupée par l'organisme, l'Appel est
  atteint aussitôt : `intentionAtteinte`, aucune épingle, et le jeton reste libre au même tic.
- Lever une épingle (`rappeler`) la retire et verrouille son jeton 60 tics (`VERROU_JETON` : fin = tic + 60) ; tout
  lever verrouille ainsi chaque jeton pris et annule les cibles en attente (leurs jetons restent verrouillés jusqu'à leur
  fin).
- Remplacer retire l'épingle et verrouille son jeton 60 tics en gardant la cible (x, y, et le type tiré de la cible :
  1 si la cellule est dans un gisement révélé à l'organisme, 2 sinon).
- Étape `jetons`, à chaque tic, avant les commandes (§ 2) : un verrou qui finit (fin ≤ tic) pose l'épingle en attente
  (t0 = fin ; atteinte vérifiée à la pose) et le jeton est pris ; sans cible, le jeton redevient libre. Un jeton libéré au
  tic fin sert donc à une commande de ce tic. Organismes par numéro croissant, jetons dans leur ordre.

L'attrait est recalculé quand les cibles changent (`appeler`, `remplacer`, `rappeler`,
`viser`, pose d'une épingle à la fin d'un verrou, épingle atteinte), jamais à chaque tic. Une fois par seconde
(`intentions`), les épingles dont la cible est occupée par une cellule de l'organisme sont retirées, publient
`intentionAtteinte` et rendent leur jeton libre au même tic.

**Le service relatif** (sprint S1, docs/v2/s1/SPEC.md § 2.1 à § 2.5 ; lot S1-1a ; `tests/appels-s1.test.mjs`). Un lieu qui
donne `service` : « relatif » (Éveil, Le détour, Premier contact, La lampe) change quatre règles pour tous ses organismes ;
absent ou « max », tout ce qui précède vaut tel quel, au bit près.
- *Plusieurs points poussent ensemble.* `attrait`[i] = max_p (`porteeIntention` − (d_p(i) − dmin_p) / 5 + B·[p d'abord])⁺ sur
  les épingles qui attirent (types 1 et 2), où d_p est la distance géodésique à la cible de p (chanfrein 5-7, murs compris,
  bornée à 2 × `porteeIntention`) et dmin_p sa plus petite valeur sur les cellules de l'organisme : le bord le plus proche
  de chaque épingle porte la même note. d_p est calculé une fois à la pose (`monde.travail.epingles`, dérivé, refait après
  une restauration) ; dmin_p et le maximum, quand les épingles changent et une fois par seconde (`intentions`). À note
  égale, la première épingle garde la cellule ; `epingleDe` (champ d'organisme) dit laquelle donne l'attrait, et le
  transport compte les pointes servies de chacune (`serviesEpingles`, 6 cases de 10 tics, lues par le champ 50 de la trame).
- *D'abord* (commande `prioriser`, notion `priorite`) : l'épingle prend B notes de plus, la fenêtre de service du tic
  (`largeur0` + `largeur1`·φ̄, φ̄ = `phiMoy`) plus `MARGE_DABORD` = 1 note, relue à chaque recalcul : elle passe toujours au-dessus de la
  largeur du front (3 notes fixes, la forme d'avant, passaient dessous à Premier contact). Une seule à la fois (`epingleDabord`, 0 aucune) ; posé deux fois, il s'ôte ; il tombe avec l'épingle.
- *Atteinte à la prise* (`tenue.js`) : une épingle Prendre (type 1) sur un gisement est atteinte quand l'organisme y tient
  min(8 ; cellules du gisement) cellules reliées à un cœur non provisoire. Le relevé (`tenuesEpingles`) est fait à l'étape
  `objectifs` (tics ≡ 0 mod 10) et lu à l'étape `intentions` (≡ 9). Une épingle Explorer reste atteinte à la première
  cellule. La règle du lieu (`regle.js`) garde sa lecture : au moins 8, sans min.
- *Usure* (donnée `usure`, des tics ; 300 aux quatre lieux) : à l'étape `intentions`, une épingle qui n'a battu ni sa plus
  petite dmin_p (`meilleureDist`) ni son plus grand nombre de cellules tenues (`meilleuresTenues`) ajoute 10 à `sansProgres`,
  sinon le remet à 0 ; à `usure`, elle est retirée, son jeton redevient libre sans verrou, et `epingleUsee` est publié. Le
  compteur attend pendant une Poussée vers elle, et pendant qu'une autre épingle porte « d'abord » (décision 154 g du J3 : le
  joueur a choisi l'ordre ; le compteur de l'épingle prioritaire, lui, avance) ; le soin ne s'use pas.
- *Usure d'une Morsure* (donnée `usureMorsure`, des tics, un multiple de 60, sous `service` « relatif » ; 300 à Premier contact
  et à La lampe ; décision 154 e du J3) : relevée à la fin d'un pouls, à l'étape des couloirs. Un progrès est une cellule visée
  morte au contact, ou une distance du corps à la cible plus petite que toutes les précédentes. Sans progrès depuis
  `usureMorsure` tics, l'épingle tombe, son jeton redevient libre sans verrou au même tic, et `morsureUsee` est publié. Le
  compteur attend tant qu'une autre épingle porte « d'abord » (décision 154 g), à l'étape `jetons`, tic par tic : ce que dit
  l'écran ne bouge pas, et une Morsure dont le compteur était déjà plein tient jusqu'à ce que « d'abord » s'ôte. Une
  partie sauvée avant cette donnée se relit sans elle : ses Morsures ne s'usent pas.
- *Part déliée* (décision 155 f du J3) : sous `pousseChoisie`, une cellule du joueur dans un morceau délié (`tDelie` ≥ 0 : sans cœur,
  ses pointes gelées) ne vaut pas son corps. La portée d'un Appel (`aPortee`) et dmin_p se relèvent sur les cellules reliées ; une
  épingle dont la cible est dans cette part se pose, attire le bord du corps relié et n'est atteinte que quand il occupe la cible
  (la part recousue redevient reliée au calcul des corps suivant). Avant, elle était atteinte ou refusée à la pose.
- *Déjà là* (décision 154 f du J3) : sous `pousseChoisie`, un Appel ou un remplacement du joueur dont l'épingle serait atteinte
  à la pose (`dejaTenue`) est refusé « déjà là » (35), avant « aucun jeton » ; rien n'est posé ni retiré, aucun jeton ne bouge.
  Un flocon tenu en partie reste appelable. Une sauvegarde d'avant garde la pose suivie de `intentionAtteinte` au même tic.

**Tenir** (sprint S1, § 2.6 et § 2.7, décision 151 a et c ; lot S1-1b ; `tenir.js`, `tests/tenir-s1.test.mjs`). `appeler` et
`remplacer` portent un champ `ordre` : absent ou « defaut », la règle d'avant, au bit près ; « tenir » (notion `tenir`,
ouverte à Premier contact et gardée à La lampe) pose une épingle de type 6. Sa cible est une cellule de l'organisme, ou un
gisement révélé et non vide où il a une cellule ; sinon « ordre invalide » (34). L'ordre des refus : organisme, notion
fermée, puis l'ordre et la cible.
- *Sur le corps* : dans Z, le disque euclidien de rayon 6 (`RAYON_TENIR`, borne comprise) autour de l'épingle, murs ignorés,
  τDown des veines des cellules de l'organisme est multiplié par 4 (`FACTEUR_TENIR`) : elles maigrissent 4 fois moins vite
  (`masquerTenir`, posé en `masqueDescente` par le chargeur là où la notion est ouverte). L'épingle n'attire pas les pointes.
- *Sur un gisement non vide* (`attireTenir`) : elle attire comme Prendre et garde son attrait une fois le gisement tenu ;
  Z n'agit pas. Le gisement épuisé, l'attrait s'éteint et Z s'allume.
- Elle n'est ni atteinte ni usée : le joueur la lève, ou la remplace. `remplacer` sans champ `ordre` garde Tenir ; lever ou
  remplacer coûte le verrou de 60 tics. Une Tenir sans attrait ne reçoit pas de Poussée.

**Le champ `ordre`** (sprint S1, § 2.6 ; tâche S1-2a1 ; `tests/route-s1.test.mjs`). Un Appel porte l'un des ordres d'`ORDRES`
(commandes.js), ou aucun (« defaut » : le type tiré de la cible, comme avant) :
- « prendre » : une épingle de type 1, sur un gisement révélé seulement (sinon « ordre invalide », 34) ; atteinte à la prise ;
- « explorer » : une épingle de type 2 partout, un gisement compris ; atteinte à la première cellule ;
- « tenir » (ci-dessus), « route » et « relier » (ci-dessous). Un `typeAppel` contraire à l'ordre est refusé 34.

La donnée `ordres` d'un lieu est la liste de ceux qu'il ouvre (`monde.ordres` ; vérifiée au chargement : des noms d'`ORDRES`, une
fois chacun, et « tenir », « route » et « relier » là seulement où leur notion est ouverte). Elle est donnée à l'Éveil (prendre,
explorer), au Détour (et route, relier), à Premier contact et à La lampe (et tenir, route, relier), au Dédale (prendre, explorer, route,
relier). Sans elle (Carmin, scènes), « prendre » et « explorer » sont ouverts, « tenir », « route » et « relier » selon leur notion. Un ordre fermé
par la donnée est refusé 34 ; « tenir » sans sa notion garde « notion fermée ». C'est une donnée de la partie, comme
`monde.notions` : ni sauvegardée, ni dans l'empreinte. `remplacer` porte les mêmes ordres, sauf « route » et « relier » (34) ; sans
champ, il garde Tenir et tire le type de la cible pour les autres : une Route ou un Relier remplacés deviennent un Appel.

**La Route** (sprint S1, § 2.8, décision 158 c ; tâche S1-2a1 ; `route.js`, `intention.js`, `tests/route-s1.test.mjs`).
`{ type: 'appeler', org, ordre: 'route', jalons: [[x, y], …] }`, 2 à 4 jalons, pose une épingle de type 4 (`TYPE_ROUTE`), un numéro et
un jeton jusqu'à la fin : { n, x, y, type, t0, `jalon`, `jalons` }, où (x, y) est le jalon courant, `jalon` son rang (1 à 4) et
`jalons` la liste à plat [x0, y0, x1, y1, …], l'origine (x0, y0) en tête : la cellule du corps la plus proche du premier jalon.
- *Portée.* Le premier jalon se juge du corps, chacun des autres du précédent : à moins de `porteeIntention` (60) cellules de
  chemin, murs contournés, sinon « jalon hors de portée » (33). Un jalon hors de la maille ou dans un mur : 34. Le premier refusé
  arrête la commande ; l'événement `refus` porte son `rang` (1 à 4, 0 pour une liste mal formée) ; rien ne change.
  La distance de ces jugements et du chemin est en pas nominaux (5 et 7), sans le bruit de longueur de la maille : c'est ce que
  l'écran peut refaire de la trame seule (`src/interface/route.js`, `apercuRoute`).
- *Un seul jalon attire, et aucun autre bord ne part.* Le champ de distance du jalon courant n'existe que dans son couloir, les cellules
  à `RAYON_ROUTE` = 6 au plus du chemin de l'origine jusqu'à lui (Choix, mesuré : docs/v2/s1/lot-s1-2a1.md) ; hors de lui, la
  Route n'attire rien. Dans le couloir, la règle d'une épingle qui attire, sous « relatif » comme sous « max ». Les étapes
  passées restent au couloir : un bras qui a reculé repousse le long de la Route.
- *Passage.* À l'étape `intentions`, une fois par seconde, un jalon occupé par une cellule de l'organisme passe au suivant au
  même tic, sans événement, et les compteurs de l'usure repartent pour le nouveau ; des jalons déjà occupés se sautent, à la pose
  comme en route. Le dernier finit en Prendre (min(8 ; cellules) tenues, sous « relatif ») s'il est sur un gisement révélé à cet
  instant, en Explorer sinon : `intentionAtteinte`, le jeton redevient libre.
- *Lever* (`rappeler`) lève toute la Route et verrouille son jeton 60 tics, à tout jalon. *Usure* : `usure` tics sans progrès vers le
  jalon courant font tomber toute la Route (`epingleUsee`), son jeton libre. Une Route tenue en entier est refusée « déjà là »
  (35) sous `pousseChoisie`, atteinte à la pose ailleurs. « D'abord » vaut pour la Route, d'un jalon à l'autre.

**Relier deux bras** (sprint S1, décision 158 d ; tâche S1-2a2 ; `relier.js`, `intention.js`, `tests/relier-s1.test.mjs`).
`{ type: 'appeler', org, ordre: 'relier', x, y, x2, y2 }`, deux cellules du corps, pose une épingle de type 7 (`TYPE_RELIER`), un numéro et
un jeton jusqu'à [Lever] : { n, x, y, type, t0, x2, y2, `chemin`, `tenu` }, où `chemin` est la liste des cellules du passage, les deux bouts compris,
et `tenu` 0 tant qu'il se pousse, 1 une fois ouvert (décision 164 f du J3, tâche S1-2a3 ; avant, la jonction rendait l'épingle et le jeton).
- *Le passage.* Le plus court chemin libre entre les deux bras, en pas nominaux (5 et 7), sans le bruit de longueur de la maille : ni mur,
  ni cellule d'un organisme ; un pas en biais est fermé par un coin de mur ou d'un autre organisme ; à chaque pas, la voisine d'indice le
  plus petit. Il est jugé sur la maille vraie, pénombre comprise.
- *Un bout* est la cellule choisie et les cellules du corps à `RAYON_BOUT` = 3 cellules d'elle au plus, dans le corps ; au cœur d'un amas,
  jusqu'à son bord et une cellule de plus. À longueur égale, le passage part de la cellule la plus proche de celle qui est choisie.
- *Refus*, avec leur cause (`CAUSES_RELIER`) et les cellules du passage dans l'événement ; rien ne change. « Ordre invalide » (34) : 1 `bras`,
  pas deux cellules du corps ou deux bouts qui se touchent ; 5 `detache`, deux parts détachées du cœur, où rien ne pousse ; 2 `mur`, aucun
  passage ; 4 `pres`, le chemin par le corps n'est pas plus long que `DETOUR_MIN` = 1 fois le passage (2 fois avant 164 f). « Passage trop long » (33) : 3 `loin`, plus de
  `RELIER_MAX` = 20 cellules libres. Puis « aucun jeton ».
- *Deux têtes attirent, elles seules* : la première cellule libre du passage depuis chaque bout, avec la note d'un Appel à sa cible, refaite à
  chaque tic à l'étape `jetons`. « D'abord » leur donne la fenêtre de service et sa marge.
  L'étape ne lit les épingles que des organismes qui ont un Relier : leur compte (`travail.posesRelier`) est refait de l'état après une
  restauration et après une copie (`compterRelier`), si bien qu'une partie reprise pendant un Relier est la même au bit près.
- *Une Poussée vers un Relier* presse ses deux bouts : une pointe compte sa distance au plus proche des deux. Le cœur qui paie est le plus proche
  du premier bout.
- *La jonction.* Une fois par seconde, toutes les cellules du passage au corps : le passage est ouvert, `relie` (`tenu` = 1), et **il tient tant qu'on le
  tient** (164 f) : l'épingle et son jeton restent. Les veines de ses cellules descendent `FACTEUR_TENIR` = 4 fois moins vite (`masquerTenir`, posé là où
  Tenir ou Relier est ouvert) ; une cellule qui meurt attire de nouveau et se repousse, un bout mort compris tant que son bras est à 3 cellules ; il ne
  s'use plus. C'est le passage qui tient, pas la boucle : le flux prend le plus court, l'ancien bras peut mourir.
- *Coupé.* Si un autre organisme prend une cellule du passage, ou si un bout meurt pendant la poussée, le passage se refait de ce qui est déjà poussé
  (un bout mort se reprend à 3 cellules au plus) ; `tenu` revient à 0 jusqu'à la jonction neuve, qui publie `relie` de nouveau. Deux pousses qui se
  touchent déjà par le corps : le passage devient ce chemin du corps. Sans passage, ou à plus de 20 cellules, l'ordre tombe : `relierTombe` et sa
  cause, jeton libre.
- *Lever* verrouille le jeton 60 tics ; le passage redevient une veine comme une autre. *Usure*, en poussée seulement : `usure` tics sans une cellule de
  plus au passage font tomber l'ordre (`epingleUsee`) ; un passage refait remet son compteur à 0. Une plaie de coupe (360 tics) devant les deux têtes
  arrête ce compteur (lot T2b-1b, point 4 ; `plaieDevant`, `relier.js`) : posé sur la croix d'une coupe, l'ordre s'usait à 300 tics, avant qu'elle se referme.
- Mesuré, passage encore ouvert 90 s après la jonction : 45 fois sur 49 (`docs/v2/s1/lot-s1-2a3.md` § 3).
- *L'aperçu.* `apercuRelier(vue, a, b)` et `cheminRelier(vue, r)` (`src/interface/relier.js`) refont la règle et le passage de la trame seule.

**L'Appel posé sur une odeur** (décision 161 k du J3, tâche S1-2c3 ; `odeur.js`). Un flocon caché se voit par sa tache floue (§ 3.8). Au tic où il se
révèle au joueur, après les naissances, chaque épingle Explorer (type 2) du joueur dont la cible est dans cette tache devient Prendre (type 1) sur la
cellule du flocon la plus proche d'elle (la plus petite distance à vol d'oiseau ; à égalité, le plus petit indice) : même numéro, même jeton ;
« d'abord » lui reste ; ses compteurs (cellules tenues, meilleure distance, usure) repartent comme à la pose ; `odeurSuivie` le dit. Dans un lieu qui donne `pousseChoisie` seulement (un journal d'avant se rejoue au bit près). Une cible en
attente de la fin d'un verrou suit de même (`epingle` = 0). Plusieurs flocons au même tic : le plus proche ; un flocon qu'une autre épingle du joueur
prend déjà ne compte pas. Rien ne change pour une épingle posée après la révélation, hors d'une tache, pour Tenir ou une rivale, ni pour
un gisement `sansTache`. **La fin d'une Route** (type 4) suit de même (lot T2b-1b, point 3, décision 192 c ; `finirSurFlocon`, `intention.js`) : son
dernier jalon devient la cellule du flocon, même numéro, même jeton ; elle y va tout de suite si elle en était à son dernier jalon, sinon quand elle y
arrive, et le tient comme un Appel « Prendre ». Elle reste où le joueur l'a posée si cette cellule est à une portée ou plus du jalon d'avant,
ou si elle finit déjà sur un flocon révélé avant ce tic. Elle va au flocon même si une autre épingle du joueur le prend déjà (décision 199 f) : deux
Routes jusqu'à la même odeur, par deux chemins, le tiennent toutes les deux. Un flocon que personne ne prend passe avant ; et si tous sont pris, elle
garde une odeur encore cachée qui couvre sa fin. Une fin de Route ne compte pas, elle, contre un Appel : il suit comme avant. Aucun état de plus : `travail.suivis` est vide entre deux tics. **Jamais sous une lampe qui brûle** (décision 188 a, tâche
S1-2h ; `sousLampe`, `observateur.js`) : une cellule du flocon dans le disque d'une lampe annoncée ou allumée ne se vise pas ; sans autre cellule,
l'épingle reste Explorer là où le joueur l'a posée, et `odeurSuivie` ne se publie pas.

La donnée `jetonsJoueur` (2 à 6) remplace le nombre de jetons de départ de l'acte pour le joueur, sous l'un ou l'autre
service : 2 à Éveil, 3 au Détour, à Premier contact et à La lampe.

`appeler` refuse une cible qui n'attirerait aucune cellule de l'organisme (« hors de portée ») : même calcul que
l'attrait, pour cette seule cible (`aPortee`), et la plus proche des cellules de l'organisme est à `porteeIntention` ou
plus. Le joueur l'apprend tout de suite, au lieu d'une intention qui garde une place sans rien tirer
(`tests/commandes.test.mjs`). Une intention déjà posée reste si le corps s'en éloigne ensuite ou si un réglage raccourcit
la portée : elle n'attire alors plus rien, jusqu'à ce que le corps revienne à portée. (Le joueur scripté à intentions
des scènes n'appelle jamais hors de portée : graines 1 à 5, 600 s, scènes à deux organismes et à deux nutriments, sa
cible la plus lointaine est à 31,6 du corps en distance géodésique ; la commande de scène `viser` n'a pas ce refus,
comme la cible du joueur scripté du prototype.)

### 3.11 Les bilans (`bilan.js`)

`org.etat.cumul` cumule, par nutriment et depuis le début de la partie : `extrait` (du sol), `extraitGisement` (la part
de `extrait` prise sur une cellule de gisement), `entretien`, `pompe`, `faim`, `pertes` (part brûlée du tissu résorbé ou
mort), `perissable`, `recycle` (rendu à la réserve), `construit` (épaississement et cellules neuves), `coeur` (prélevé),
`gaspille` (toujours nul : rien ne brûle au cœur, § 3.9), `tropPlein` (le trésor d'un cœur fondu qui ne trouve place ni
dans l'autre cœur ni dans son Lobe gras), `detritus` (laissé au sol), `depense`, et `pertesDelie` : les pertes des
cellules d'un corps délié (entretien, pompe, périssable, résorption, famine, morts), comptées aussi à leur cause.

**Le bilan du pouls** (cahier du jalon 1, § 5.1 et § 7.3, tâche 5 ; `bilanPouls`, à chaque tic, écrit à la fin de chaque
pouls, tic ≡ 59 mod `periodePouls`). Par nutriment k, `bilan.cumul[8k + l]` porte la ligne Ll depuis le départ, tirée des
cumuls ci-dessus : L0 = `extraitGisement`, L1 = `extrait` − `extraitGisement` (détritus repris : absorption sur une
cellule sans gisement), L2 = `entretien`, L3 = `pompe`, L4 = `pertes`, L5 = `faim` + `perissable`, L6 = `tropPlein` +
`gaspille`, L7 = `detritus`. Les quatre termes : Revenu = L0 + L1, Entretien = −(L2 + L3), Pertes = −(L4 + … + L7),
Échanges = −`depense` (aucune ligne ; nul dans Éveil). La variation de la matière de l'organisme (stocks, réserves,
chantiers, tissu, trésors) est la somme exacte des quatre termes. À chaque fin de pouls : terme affiché = rnd(terme) −
rnd(`cumulPouls`[terme]), rnd(x) = signe(x)·⌊|x| + 0,5⌋, puis `cumulPouls`[terme] ← terme ; `surplus` = somme des quatre
termes affichés (`termes[4k + t]`), donc l'addition affichée est toujours juste ; `lignes[8k + l]` : les lignes du pouls,
non arrondies ; `echanges` : les échanges exacts du pouls ; `affiche` : la somme des surplus affichés depuis le départ ;
`arrondi` = `affiche` − (`matiere` − `matiere0`), où `matiere0` est la matière de l'organisme avant son premier tic
(déduite au premier bilan, `depart`), dans [−2 ; 2] ; `cumulDelie` (les pertes des corps déliés) et `delie` (celles du
pouls, à la même règle d'arrondi). `ecart` : la somme, depuis le départ, des R de l'identité du transport (§ 3.3), plus
Ma quand Ma < 0. `ticPouls` : le tic du dernier pouls écrit.

**Matière de l'organisme** (`matiereOrganisme`, à chaque tic, organismes par identifiant) : `bilan.matiere[k]` = stock
mobile ((`capacite`·m + `capaciteVeine`·vol)·`facteurC`·φ) + réserves + chantiers + tissu (`composition` × biomasse) + trésors de
ses cœurs ; le bilan du pouls la lit pour `arrondi`. D'une seconde à la suivante, elle suit les cumuls :

matière(t) − matière(t − 1 s) = Δ`extrait` − Δ(`entretien` + `pompe` + `faim` + `pertes` + `perissable` + `gaspille` +
`tropPlein`) − Δ`depense` − Δ`detritus`

Les bilans à 1 Hz (le compte rendu de chaque seconde : différences des cumuls, stocks, `cellules`, `biomasse`, `nees`,
`mortes`, et les cumuls « vus » `vu`) sont retirés du jeu (cahier du jalon 1, § 7.3, tâche 5, et arbitrage 10 du § 7.4) :
les outils et les essais lisent les cumuls et recomptent les stocks depuis l'état.

Puis chaque organisme qui n'a plus aucune cellule publie `organismeMort`, une seule fois.

### 3.12 Le contact (`contact.js`, jalon 2)

Cahier du jalon 2, § 3.10.1. Les règles du contact jouent dans un lieu ou une scène du J2 (`monde.etat.acte` ≥ 1) qui a
au moins deux organismes ; à l'acte 0, un monde du J1 à deux organismes garde son tic au bit près (**Choix**, comme le
Lobe gras). Constantes (`CONTACT`) : γ = 0,25 /s, γM = 2 /s, φM = 0,3, r0 = 1 S/s par unité de biomasse, kC = 0,1 (celles du cahier ; en jeu, `REGLAGE_CONTACT`, décision 71, ci-dessous).

- **Demande** (chaque tic, point d'appel `demandeContact` du transport, système de S seulement) : une cellule vivante i
  qui a une voisine d'une autre souche (`etatJ2.souche` ; 8 voisines, une diagonale dont une cellule de coin est un mur
  est fermée) et dont φ_S au début du tic dépasse φM reçoit γ_i (γM si elle est dans un couloir de Morsure de son
  organisme qui vise l'organisme de cette voisine, bit de son **numéro** dans `org.couloir` ; ou si son organisme mord
  partout : option `morsure` de la scène contact, `etatJ2.morsure` = 1) : diag += γ_i, rhs += γ_i·φM. La cible d'une
  Morsure est un numéro d'organisme (cahier du jalon 2, § 3.4 ; décision 56 : « qui vise cette souche » du § 3.10.1 se
  lit « qui vise cet organisme ») : couloir, γM, chute de l'épingle et compte du fait 6 (`evolution.morsure`, le S que le
  joueur prend en mordant, phase 2) lisent tous le numéro, jamais la souche ; un essai le garde pour un organisme 2 de
  souche 3 (tests/contact.test.mjs).
  Le transport lit γ_i dans `travail.gC` (indice local). Comme les autres termes bornés, le puits est retiré pour le tic
  (`retenir`, marque 8) si la solution passe sous φM : il rendrait alors γ·(φM − φ*) que la consommation ne compte pas.
- **Consommation** : κ_i = γ_i·max(0 ; φ*_i − φM), multipliée par theta comme les autres sorties, brûlée (ligne L2,
  Entretien ; à part dans `etatJ2.contact.brule`) et ajoutée au livre de la cellule (`org.livre[i]`). Le terme
  γ_i·(φ* − φM) entre dans l'identité du transport.
- **Forces** (étape 11, tic ≡ 1), phase 1 sur l'état figé : F_i = livre_i/(10·dt) ; k_i, nombre de voisines d'une autre
  souche ; f_ij = F_i/k_i ; N_j = Σ_i f_ij − F_j ; R_j = r0·m_j·paroi·(0,5 + s_j) (s_j : satisfaction en S du transport du
  tic ; paroi : `etatJ2.paroi`), divisée par 2 si l'organisme de j est en diastole (âge du battement de `coeurs[0]` ≥ la
  moitié de la période ; sans cœur, jamais) ; Δm_j = min(m_j ; kC·max(0 ; N_j − R_j)/paroi_j^e), e =
  `REGLAGE_CONTACT.paroiPerte` (décision 71 : 2 en jeu, voir « Forme et point adoptés » ci-dessous ; la forme du cahier
  est e = 0). En jeu, F_i porte le facteur `mordant` (2) et r0, kC sont ceux de `REGLAGE_CONTACT` (0,1 et 0,667).
- **Transferts**, phase 2 : pour chaque nutriment, Q_jk = (Δm_j/m_j)·(tissu + stock mobile + réserve) de j, toutes les
  parts calculées avant d'en appliquer une ; le chantier reste (**Choix**). Le tissu perd Δm_j, le stock mobile la part
  Δm/m (la concentration suit la capacité), la réserve aussi. La moitié de Q_jk va au sol de la case j (point d'appel
  `solDe`, nature 2, « combat » ; neutre : détritus ordinaires), l'autre moitié aux réserves des attaquantes au prorata
  de f_ij (la dernière, dans l'ordre des directions, prend le reste : la somme est exacte).
- **Morts** : les cellules mordues tombées à mMort ou dessous meurent (deux phases : `travail.mourante`), sans refuge ;
  un cœur sur une cellule tuée meurt avec elle (`tuerCoeur`, au crochet du décès). Puis `livre` ← 0 partout.
- **Bilan** : le reçu (`etatJ2.contact.recu`) est un Échange positif ; le cédé (`etatJ2.contact.cede`) compte Q entier ;
  la moitié au sol (`etatJ2.contact.sol`) est une Perte (ajoutée à la ligne L7 par `bilanPouls`) ; Échanges = reçu −
  (cédé − sol) − dépense. D'une seconde à l'autre, la matière de l'organisme suit les cumuls plus reçu − cédé.
- **Affichage** : champ 21 (`contactN`) = min(254 ; ceil(paroi_j^e·m_j/(6·kC·(N_j − R_j)))) si N_j > R_j (décision 71 :
  l'affichage suit la perte ; e et kC ceux du jeu), 255 pour une cellule au
  contact qui ne perd pas, 0 ailleurs (remis à 0 à chaque pas) ; R_j et N_j du dernier pas dans `travail.contactTenue` et
  `travail.contactPression` (champ 34 de la trame ; non déclarés).
- **Naissance disputée** (point d'appel `arbitrageNaissance`) : la croissance tient la plus forte demande de chaque
  organisme pour chaque cellule (`travail.valeurOrg`) ; la cellule va au gagnant de la règle du J1, sauf si la plus forte
  demande d'un autre organisme en est à 1e-12 ou moins : à personne, et les chantiers restent.
- **Souche touchée** : à chaque pas, deux organismes dont des cellules sont voisines (autres souches) sont au contact ;
  `pasContactSuite[o2 − 1]` compte les pas de suite (0 sinon) ; à 6, `etatJ2.touchees` reçoit le bit de la souche de o2.
  Au premier contact d'une paire, `contactNoue { org, autre }` (org < autre) est publié, une fois (`etatJ2.noues`).
- **Réglage** (`REGLAGE_CONTACT`) : r0, kC, mordant et paroiPerte en jeu, ceux du point adopté par la décision 71 (r0 0,1,
  kC 0,667, mordant 2, paroiPerte 2) ; `CONTACT` garde le cahier (r0 1, kC 0,1).
  `force` (décision 43, grille ; 0 en jeu, la règle du cahier) : bit 1, le livre reçoit la demande γ_i·(φ_avant − φM)·dt
  (φ du début du tic) au lieu de κ_i·dt, le brûlé ne change pas ; bit 2, f_ij = F_i sans division par k_i (transferts au
  même prorata). Aucune n'est adoptée (rapport du lot 0a, second passage) ; `tools/percee.mjs --force`. `mordant`
  (décision 68 ; 1 en jeu, la règle du cahier) : le facteur de F_i = livre_i/(10·dt) × mordant du § 3.10.1 du cahier ;
  `tools/percee.mjs --mordant`. La perte ne dépend que de kC·mordant (gain de la pression) et de kC·r0 (gain de la
  tenue) : Δm_j = min(m_j ; max(0 ; kC·mordant·N⁰_j − kC·r0·R⁰_j)), N⁰ et R⁰ étant la pression et la tenue à mordant et
  r0 égaux à 1 ; deux points de grille qui ont ces deux produits égaux rendent la même partie.
- **Échelle de la perte** (décision 55 du cahier du jalon 2 ; grille du 08/12 au rapport du lot 0a, `tools/percee.mjs
  --grille`). **Forme retenue : celle du cahier, inchangée** : Δm_j = min(m_j ; kC·max(0 ; N_j − R_j)), R_j =
  r0·m_j·paroi·(0,5 + s_j), r0 = 1, kC = 0,1. **Raison** : aucun point de la grille ne tient ensemble J2-01 a à f et J2-02
  a ; r0 de 1 à 0 et kC de 0,1 à 1e9 (la perte la plus forte que la forme permette : la cellule meurt au premier pas où
  N_j dépasse R_j), avec ou sans la variante sans division par k, donnent au plus 1 percée sur 20 et 7 cellules perdues
  pour 10 à J2-01 c. Ce n'est donc pas l'échelle de la perte qui manque : dans la scène contact, l'attaquante ne pousse
  plus une fois son Appel atteint (une épingle de Morsure n'attire pas les pointes), le front perd le contact quand la
  cellule mordue meurt, et la veine imposée de J2-01 c et d n'est jamais au contact (les corps se touchent en x = 30 ou
  31, la veine commence en x = 35). Une autre échelle ne changerait que la vitesse à laquelle meurent les 2 à 4
  cellules du front ; le cahier garde donc la sienne, et la grille revient au directeur.
- **Grille rejouée sur la scène de la décision 63** (09/12 ; rapport du lot 0a, section du 09/12 ; même commande, mêmes 49
  points, l'Appel de l'attaquante au-delà du front). **Forme retenue : toujours celle du cahier, constantes inchangées**
  (r0 = 1, kC = 0,1, force 0). **Raison** : aucun point ne tient. J2-02 a : 16 à 18 percées sur 20 dans chaque batterie
  (2 graines sans contact en 1 200 tics), moyennes de 5,66 à 7,59 pouls, et la paroi 1,5 ne change rien (rapport de 0,92
  à 1,12 ; à r0 = 0 la tenue est nulle et les deux batteries sont identiques) ; J2-01 c : 0 à 6 cellules perdues pour 10 ;
  J2-01 d : la veine imposée n'est jamais au contact (0 tic, à chaque point). Mesuré : la percée ne passe pas par la
  morsure. L'attaquante contourne la barre de la défenseuse par le sol libre (la cellule qui franchit x0 + 5 est hors des
  lignes de la barre dans 15 percées sur 18, au point du cahier), et la défenseuse perd sa matière d'elle-même (dans un
  couloir de murs, sonde hors dépôt : 50 à 93 cellules perdues entre le premier contact et la percée, dont 0 à 2 au
  contact). L'échelle de la perte ne joue donc pas sur ces trois critères ; la grille revient au directeur.
- **Grille rejouée sur la scène de la décision 68, puis étendue** (09/12 ; rapport du lot 0a, section « Décision 68 » ;
  `tools/percee.mjs --grille --grille-d55` puis `--grille-d68`, `--essais` ; les 133 lignes dans
  `docs/v2/j2/grille-d68.jsonl`). Montage : couloir de murs, Appel de l'attaquante au-delà du front, Appel de la
  défenseuse renouvelé au-delà de son front, veine de J2-01 c et d tenue jusqu'au front (options `couloir` et
  `veineFront`). **Forme retenue : toujours celle du cahier, constantes inchangées** (r0 = 1, kC = 0,1, force 0,
  mordant 1). **Raison** : aucun des 133 points (les 49 de la décision 55, puis r0 de 1 à 0,1, kC de 0,1 à 3, mordant 2,
  5 et 10) ne tient J2-01 a à f et J2-02 a ensemble ; le critère qui manque partout est le rapport des percées à paroi
  1,5 et à parois égales, de 0,85 à 1,21 pour 1,5 exigé. Au meilleur point (r0 = 0,1, kC = 0,667, mordant 2), la percée
  passe par la morsure (20 percées sur 20, 1 à 37 cellules de la défenseuse tuées au contact par graine, 19 en moyenne,
  et la cellule qui franchit était à la défenseuse dans 16 cas sur 20), mais la pression y
  dépasse de loin la tenue (N moyen 0,065, R moyen 0,037 sur les cellules de la défenseuse au contact, graines 1 à 5), si
  bien que la paroi, qui ne multiplie que R, ne change presque rien ; au point du cahier, la tenue l'emporte (N 0,038, R
  0,335 ; 4 % des cellules au contact perdent) et la percée ne se fait que dans 8 graines sur 20, par le recul de la
  défenseuse (1 cellule tuée au contact par percée). La grille revient au directeur.
- **Forme et point adoptés** (décision 71 du cahier du jalon 2, § 0.13, 09/12 ; rapport du lot 0a, section « Quatrième
  stabilisation » ; `tools/percee.mjs --grille --grille-d71` puis `--grille-d71-paroi2`, `--essais` ; les 54 lignes dans
  `docs/v2/j2/grille-d71.jsonl`). **Forme adoptée** : Δm_j = min(m_j ; kC·max(0 ; N_j − R_j)/paroi_j²), la tenue restant
  R_j = r0·m_j·paroi_j·(0,5 + s_j) ; affichage ceil(paroi_j²·m_j/(6·kC·(N_j − R_j))). **Constantes adoptées**
  (`REGLAGE_CONTACT`) : r0 = 0,1, kC = 0,667, mordant 2, force 0, paroiPerte 2 ; `CONTACT` garde celles du cahier.
  **Raison.** La grille de la décision 68 a montré que la paroi ne multipliait que la tenue R : là où la morsure perce,
  N dépasse de loin R et la paroi ne compte plus. La décision 71 fait donc diviser la perte par la paroi (la Chitineuse
  résiste même mordue), sur la grille r0 ∈ {0,1 ; 0,2 ; 0,5} × kC ∈ {0,5 ; 0,667 ; 1} × mordant ∈ {1 ; 2 ; 4}. Sous la
  division par paroi, aucun des 27 points ne tient le rapport 1,5 de J2-02 a (0,80 à 1,22) ; sous la division par
  paroi², aucun non plus (0,82 à 1,46). La décision adopte alors le meilleur point quand même : le seul des 54 où J2-01 a
  à f passent tous (c : 15 cellules ; d : 0 cellule, 230 tics au contact) et où J2-02 a perce les 20 graines à parois
  égales, en 7,38 pouls de moyenne ; c'est aussi le point 24 de la décision 68 (distance 0 au départage). À paroi 1,5,
  14 graines sur 20 percent, en 7,82 pouls (rapport 1,06 pour 1,5, écart −0,44) ; les 6 autres ne percent pas en
  1 200 tics. J2-02 a (rapport) entre à la dette nommée avec cet écart, à rejuger au lot L avec la Chitineuse jouée en
  lieu. La perte ne dépend que de kC·mordant/paroi^e (gain de la pression) et de kC·r0/paroi^(e−1) (gain de la tenue).
- **Scène contact** : l'organisme 2 est Azur (souche 2 ; 3 — ses poids sont ceux de Carmin depuis le lot R1 du J3 ; elle
  n'est pas une rivale et ne prend donc aucune règle de Carmin du lot R2, § 3.23 — en miroir ou par l'option `souche2`) ; la
  scène retire l'étape des rivales (seuls les Appels du tic 0 jouent) ; l'option `tenirVeine` tient la veine imposée à D
  à chaque tic (étape `veineTenue` après les veines, état déclaré `monde.etat.veineTenue`, 0 sinon). L'option `attaque`
  (1 ou 2 ; décision 63 du cahier du jalon 2, montage déclaré des scènes de J2-01 c, J2-01 d et J2-02 a) fait viser à
  l'Appel du tic 0 de l'attaquante `CIBLES_ATTAQUE[attaque]`, au-delà du front, au milieu de la barre de la défenseuse :
  (45, 10) pour l'organisme 1, (14, 10) pour le 2 ; l'autre garde l'Appel du cahier ; pas en miroir ; aucun état neuf
  (l'épingle est déjà déclarée). La Morsure de ces scènes est l'option `morsure` (toutes les cellules mordent), sans
  épingle : il n'y a pas d'épingle de Morsure à placer. `tools/percee.mjs` (`OPTIONS_MESURE`) joue ses mesures sur ce
  montage. L'option `couloir` (décision 68 ; avec `attaque`, pas en miroir) mure les lignes y ≤ 7 et y ≥ 13
  (`MURS_COULOIR`, posés avant les gisements) et ajoute en fin de tic l'étape `defenseTenue` : la défenseuse
  (3 − attaque) qui n'a plus d'épingle reçoit un Appel sur la cellule de y = 10 juste au-delà de son front, vers
  l'attaquante (**Choix** de lecture de « tient le sien sur sa propre barre, renouvelé s'il est atteint » : un Appel sur
  une de ses propres cellules est atteint à la pose et n'attire rien). L'option `veineFront` (avec `tenirVeine`) tient la
  veine sur la ligne y = 10 du corps 2 de x = 53 jusqu'à son front (étape `veineTenue` et `veineTenueFin` en fin de tic,
  pour l'arête d'une cellule née après l'étape des veines). Aucun état neuf : murs, épingles et `veineTenue` sont déjà
  déclarés ; une partie reprise d'un instantané rejoue la défense et la veine au front dans une scène créée avec les mêmes
  options. `tools/percee.mjs` joue J2-02 a, J2-01 c et J2-01 d sur ce montage, et J2-01 d compte la veine de la colonne
  du premier contact (le front du corps 2 sur y = 10) à x = 54.
- **Relevé des épisodes de Morsure** (J2-02 b, tâche 10 ; hors du tic, pour l'arène). Les événements du monde ne disent
  ni la pose ni le retrait d'une épingle, ni les cellules d'un couloir. `creerSuiviEpisodes(monde)` alloue un suivi (une
  copie de `proprio`, les épingles de Morsure ouvertes) ; `suivreEpisodes(suivi, monde)`, appelé après chaque tic, range
  dans `suivi.evenements` : `morsurePosee { org, epingle, cible }` (au tic t0 de l'épingle), `morsureLevee { org, epingle }`
  (l'épingle a quitté `org.etat.intentions`, ou l'organisme n'a plus de cellule) et `couloirChange { org, cible,
  cellules }` (au moins une cellule du couloir de org vers cible, bit `cible` de `org.couloir`, a changé de propriétaire à
  ce tic : prise, mort ou naissance, de l'une ou l'autre ; une fois par couple (org, cible)) ; `cloreSuivi(suivi, monde)`
  range `finReleve` au dernier tic joué. Le suivi n'écrit rien dans la partie et n'alloue que pour ranger un événement.
  `releverEpisodes(evenements)` → `{ episodes, figes }` : chaque épisode `{ org, epingle, cible, debut, fin, changements,
  calmeMax, fige, coupe }` va de la pose au retrait (ou à `finReleve`, sinon au dernier tic lu : `coupe`) ; deux épingles
  de même cible partagent le couloir ; il est figé si `calmeMax`, le plus long écart en tics entre la pose, les
  changements et la fin, dépasse `CALME_FIGE` = 600 (plus de 10 pouls ; 600 juste ne fige pas). Les autres types
  d'événements sont ignorés. `figes` : les épisodes figés eux-mêmes, dans l'ordre des poses.

### 3.13 Rendre (`rendre.js`, jalon 2, lot 0a tâche 6)

Cahier du jalon 2, § 3.10.5. Commande `{ type: 'rendre', org, structure }` (notion `rendre` ouverte, organisme valide), ou, depuis le lot T2b-1b
(décision 191 c), `{ type: 'rendre', org, x, y }` : la **branche morte** de la cellule touchée ou, sans elle, son **bras vivant** (décision 257), à la place
d'une structure et de sa branche aval.

- **Structure** : son identifiant (`'VD1'`, celui de `lireStructures`) ou son numéro, s'il n'est porté que par une seule
  structure visible de org (le numéro est propre à chaque type) ; sinon refus 16 (« structure inconnue »). Une cellule de
  cœur dans son empreinte : refus 3. Une branche déjà rendue tout entière : refus 16. Un refus laisse l'état intact.
- **À rang égal** (lot T3-2, `retenir`) : une cellule qui touche encore plus bas qu'elle attend sa voisine de même rang qui n'a plus d'appui, un coin pris par une rivale ayant fermé leur
  diagonale. Mortes au même tic, la seconde n'avait plus personne à qui léguer son sucre.
- **Une part coupée du cœur** ne lui rend rien : son sucre tombe au sol, et l'aperçu ne le compte pas (lot T3-2, `apercuRendre`).
- **L'arrière seul** (lot T3-2, décision 242 b) : `{ type: 'rendre', org, structure, x, y }` dit aussi la cellule touchée. À plus de `RAYON_COEUR` = 2 pas d'un
  cœur, elle a un côté : les cellules qui la rejoignent sans repasser si près de lui (`coteDuCoeur`, branche.js). Si la structure passe aussi de l'autre côté, ou porte le cœur, seule sa
  part de ce côté fait l'empreinte ; une racine à 2 pas ou moins du cœur n'est pas un autre côté, et part avec le bras. Sans `x, y`, ou avec une cellule qui n'est pas de la structure : la structure entière, comme avant. Les rivales, l'expert et les automates n'envoient pas `x, y`.
- **Branche aval** : l'empreinte de la structure, plus les cellules de org reliées à un cœur avec l'empreinte et qui ne
  le sont plus sans elle (parcours depuis les cœurs sur les arêtes de `composerCorps` ; tableaux de travail
  `monde.travail.rendre`, transitoires, refaits à chaque commande).
- **Branche morte** (`branche.js` ; `src/interface/branche.js` la refait de la trame seule, tests/branche-t2b1b.test.mjs les compare) : le bras de la cellule
  touchée qui ne mène à rien. Servent : une cellule sur un flocon révélé où il reste à manger, un cœur, la cellule du corps relié la plus proche, en
  chemin (murs contournés, `distances.js` sans facteurs de longueur), de la cible de chaque épingle (le jalon courant d'une Route) et de la prochaine cellule de sa Poussée en
  cours, le passage d'un Relier et ses deux bouts. De la cellule touchée, on remonte au cœur pas à pas ; à chaque
  pas, le corps se coupe là (la cellule et ses huit voisines). Tant que ni la coupe ni ce qu'elle détache ne servent, ce qui se détache est la branche, avec
  les cellules de la coupe qui ne touchent plus à rien de relié ; on s'arrête au premier pas qui sert, et la plus grande branche trouvée est rendue. Une
  boucle ne se détache pas ; il faut `BRANCHE_MIN` = 5 cellules. Sans elle : le bras vivant.
- **Bras vivant** (décision 257 du J3, lot T2b-20 ; `brancheVive`, branche.js) : quand la cellule touchée n'est sur aucune branche morte, ce qui tient au corps par
  elle, du côté opposé au cœur : les cellules à p pas du cœur ou plus (p : ceux de la cellule touchée, `pasDuCoeur`) qui la rejoignent sans passer plus près. Ce qui
  reste garde donc son chemin vers le cœur. Au bout d'un bras, l'endroit recule vers le cœur jusqu'à tenir `BRANCHE_MIN` cellules, sans en prendre plus de
  `BOUT_MAX` = 10. Tous les bords de la coupe, à p pas, doivent se rejoindre sans passer par le bras, à `TROU_BRAS` = 4 pas plus près du cœur au plus : sinon
  c'est une boucle, ou un bras entre deux cœurs. Boucle, moignon, cellule à `RAYON_COEUR` = 2 pas ou moins, bras déjà rendu tout entier : refus 18
  (« cible invalide ») ; l'écran dit lequel. Forme d'avant : refus 18 pour tout bras vivant. Les rivales et l'expert ne l'emploient pas.
- **Effet** : `rendue` = le rang de la cellule, ses pas depuis la fourche, de 1 à 255 (`pasDuCoeur`, branche.js ; lot T3-2 : aussi pour une structure, 1 partout avant), `cible` = 0, `front` = 0 sur la branche ; publie `retracte { org, identite, cellules }`
  (code 30, identite : le numéro de la structure, 0 pour une branche morte ou un bras vivant). Aucune pointe n'y naît, et aucune Poussée n'en part : son chemin se cherche du corps qui
  reste (chemin-poussee.js) ; quand elle seule bouche ce chemin, refus 41 (« bras qui se rétracte »).
- **Fonte**, à chaque tic dans `tissu` : dm = m·dt / τM (τM = `RENDRE.tauM` = 6 s) ; pour chaque nutriment,
  `RENDRE.recyclage` (0,8)·`composition`·dm va à la réserve (`cumul.recycle`), le reste brûle (`cumul.pertes`, et
  `pertesDelie` si la cellule est déliée) ; la concentration du stock est conservée en matière comme à la résorption.
  Le calcul parcourt toutes les cellules sans branche (dm = 0 hors d'une branche rendue), pour qu'un premier Rétracter
  tardif ne désoptimise pas le tic.
- **Mort** : sous `mMort`, la cellule meurt (§ 3.7) ; sa matière est léguée avec le recyclage 0,8 au lieu de
  `recyclage` (`leguer`, corps.js). Une cellule rendue seule de son organisme rend tout au sol, comme au J1.
  Un bras part par le bout (`retenir`, croissance.js) : sous `mMort`, une cellule rendue attend que ses voisines rendues de rang plus haut soient
  parties. Rien ne se délie, et ses réserves passent de proche en proche au corps.
- **Aperçu** : `apercuRendre(monde, o, structure, sortie)` (`structure` : aussi `{ x, y }` ou `{ structure, x, y }`) écrit [cellules de la branche, M = Σ composition[0]·m,
  0,8·(1 − e^−3)·M, `recyclage`·(1 − e^−3)·M] (part rendue en 180 tics par Rétracter, puis par la résorption) ; false et
  une sortie nulle quand rendre refuserait. La page le lit hors de la trame (cahier du jalon 2, § 0.10, décision 57,
  proposition B) : `apercuRetracter(P, structure, sortie)` et `grandeursRetracter(P, structure)` → `{ r80, r60 }` (null
  quand rendre refuserait), dans `jeu/partie.js`, pour l'organisme 1 ; la trame ne change pas, la partie non plus
  (tests/apercu-retracter.test.mjs).
- **Paramètres** : `RENDRE` (parametres.js) = { tauM: 6, recyclage: 0.8 }, gelés, hors des paramètres d'organisme.

### 3.14 La merci et Traiter (`traiter.js`, jalon 2, lot 0a tâche 7)

Cahier du jalon 2, § 3.10.6 et § 3.10.7.

- **Merci** (`evaluerMercis`, appelée par `etapeContacts` au tic ≡ 1, après la tenue et avant les transferts, sur l'état
  figé de la phase 1) : pour chaque cœur (rang h) d'un organisme q et chaque attaquante o d'une autre souche, s'il existe
  une voisine j de la cellule du cœur (8 voisines, pas ouvert, cellule de q) où N_j(o) = Σ_{i de o} f_ij − F_j > R_j
  (f_ij = F_i/k_i, ou F_i sous le repli `force & 2` du contact), le compte de la paire monte de 1 ; sinon la ligne de
  comptage est libérée. À 6, la merci court 180 tics : `fin` = tic + 180, `coeurAMerci { coeur, org, attaquant }`.
- **Cœur provisoire** (décision 175 du J3) : le cœur que reçoit un corps délié (§ 3.9) ne compte ni sous la pression ni au siège tant que
  son organisme a un cœur vivant qui n'est pas provisoire (`coeurCompte`) ; un compte commencé libère alors sa ligne. Seul, il compte. Un
  relais compte toujours. Avant, presser un bout de 30 cellules livrait l'organisme entier, puisque Dévorer prend tous les corps
  (docs/v2/s1/lot-171.md). La même fonction dit quels cœurs lisent les vivres d'une rivale (§ 3.30, § 3.31) et le champ 51 de la trame.
- **Sans cœur** (décision 176 du J3) : sous l'objectif rivale, la rivale visée est vaincue quand elle n'a plus aucun cœur vivant, provisoire
  compris (`sansCoeur`, lieux/objectifs.js), comme le joueur perd avec son dernier cœur ; et toujours si elle est dévorée, épargnée ou sans
  cellule. Avant, ses cellules déliées fondaient jusqu'à la fin du temps, et la partie se perdait.
- **Un cœur se rend** (décision 260 d du J3, lot T2b-23, `seRend`) : au pas où la perte de contact du joueur (`T.cDm`, § 3.12) amènerait la
  cellule d'un cœur de rivale à mMort ou moins, ce cœur ne meurt pas : son compte passe à 6, et la merci s'ouvre tout de suite. Il faut que ce
  cœur soit pressé à ce pas, qu'il compte, et que le joueur puisse choisir (`choixOuvert` : la notion `traiter`, et Dévorer ouvert, ou Épargner
  ouvert et cette souche pas déjà épargnée). Tant qu'il est à la merci du joueur, dès ce pas, la cellule de ce cœur ne perd rien au contact
  (`garder`), et le champ 21 n'annonce pas sa mort. Rien d'autre ne le protège. Un cœur du joueur meurt comme avant, et un cœur de rivale pressé
  par une autre rivale aussi. Avant, 16 parties gagnées sur 671 finissaient sans choix, et 5 se perdaient parce qu'Azur vivait ensuite sur un
  autre cœur (docs/v2/s1/lot-t2b-23.md).
- **À 0:00, une merci ouverte retient la fin du lieu** (décision 262 du J3, `choixAttendu`, `objectifAZero` de lieux/objectifs.js, `finDatee` de
  lieux/regle.js) : sous l'objectif rivale, à la fin datée, si la rivale visée est vaincue le lieu est gagné au tic même ; si l'un de ses cœurs est à
  la merci du joueur et qu'il peut choisir, rien ne se décide à ce tic ; sinon le lieu est perdu. Retenu, il est gagné dès la réponse, perdu dès que la
  merci se referme (180 tics après son ouverture, pressée ou non) ou que ce cœur meurt. Une merci ouverte après 0:00 ne retient rien : la partie
  dépasse sa fin de 180 tics au plus. Le joueur qui n'a plus de cellule ou plus de cœur perd toujours. Les autres objectifs finissent à leur tic.
- **Siège** (décision 86 a du cahier) : la brèche de l'objectif rivale coupée (`etatJ2.brecheC` = 1), un pas sans
  pression compte aussi quand o est le joueur, q la souche visée par l'objectif (2 par défaut) et q assiégée (`assiegee` :
  aucune de ses cellules sur une cellule de gisement dont une réserve n'est pas vide). L'estimateur de l'objectif rivale
  (décision 86 b) compte m = 6 quand C vaut 1 et que la souche est assiégée sur les seules cellules révélées au joueur.
- **Siège sans brèche** (sprint S1, § 2.9, décision 151 b ; lot S1-1b) : l'objectif rivale porte `siege`, « breche » (ou
  absent : la règle ci-dessus) ou « sansBreche » (Premier contact) : la brèche n'est plus une condition (`siegeOuvert`), ni
  pour le pas ni pour m. Le contact des corps n'en est pas une non plus : priver Azur de flocons 6 pas de suite suffit.
- **Riposte** (§ 2.10) : la donnée `riposte10` du lieu, un facteur en dixièmes (10 à 100) ; tant que la souche visée est
  assiégée, U de ses candidats Appel vers un gisement non vide où le joueur a une cellule est multipliée, si U > 0. Posée
  par aucun lieu : mesurée sans effet à Premier contact (docs/v2/s1/lot-s1-1b.md).
- **État** : `monde.etatJ2.mercis`, 4 lignes `{ org, coeur, fin, attaquant, compte }` (org 0 : libre ; fin −1 : ligne de
  comptage, non écrite au champ 28 de la trame). Sans ligne libre, une paire nouvelle attend. `tuerCoeur` tient le rang
  des lignes quand un cœur quitte `coeurs[]` (rang −1 pour le cœur tué).
- **Fin** (`finirMercis`, étape `lieu`) : une merci échue (tic ≥ fin) est levée (`merciLeve { coeur, org, attaquant }`) ;
  une ligne dont le cœur est mort ou l'organisme vide est libérée, avec `merciLeve` si la merci était active.
- **Dégager son cœur** (décision 159 c du J3, `degager`) : la merci d'une rivale sur un cœur du joueur ne dure que tant qu'elle le
  presse. Au premier pas de contact sans pression, elle tombe (`merciLeve`), sa ligne est libérée (six nouveaux pas pour une autre),
  et le sort que cette rivale avait annoncé à cet organisme quitte ses télégraphes. La merci du joueur sur une rivale et celle entre
  rivales courent leurs 180 tics. Avant, aucun geste ne sauvait un cœur annoncé dévoré (docs/v2/s1/lot-159.md).
- **traiter** `{ org: o, cible: q, acte }` : un cœur vivant de q à merci de o (sinon 14) ; l'acte ouvert dans
  `etatJ2.lieu.actes` (une liste vide ouvre les deux ; sinon 1) ; Épargner une souche déjà épargnée : 15. Un refus laisse
  l'état intact.
  - *Dévorer* : chaque cellule de q (tous corps) verse composition·m, stock mobile, réserve et chantier au sol de sa case
    (`reserve`), richesse portée à 2 au moins, compté en `cumul.detritus` (L7) ; ses cœurs meurent avec leur cellule
    (crochet `auDeces`, sans refuge), trésors au sol ; `devore { org, par }` ; `organismeMort` à la seconde ; les mercis où
    q paraît sont libérées ; un Dévorer du joueur ajoute 1 à `observateur.devoresAPorter`.
  - *Épargner* : Humeur de q = max(H + 3 ; 3) (cause `epargner`), Morsures de o sur q levées (`leverEpingle` : jeton
    verrouillé 60 tics), `epargnee` = true, `epargne { org, par }`, merci de q par o libérée sans `merciLeve`.
- **Ordre de la merci** : la merci se lit sur l'état figé de la phase 1, avant les transferts et les morts du pas ; une
  voisine du cœur qui meurt à ce pas compte encore. Un essai le garde (tests/traiter.test.mjs, « la merci se lit sur l'état
  figé du pas ») : la mutation « merci après les morts » le fait échouer (décision 56).
- **Marques de l'acte** : un Dévorer ou un Épargner du joueur lève `monde.travail.acteJoueur` (transitoire, rabattu au même
  tic) ; l'étape `observateur` appelle alors `evaluerMarques` (faits 5 et 17) hors d'une fin de pouls.
- **Rivale** : son Dévorer passe par la même commande (`rivales/rivale.js`) ; son Épargner reste dans `rivale.js`.

### 3.15 Les paramètres de chaque cellule (jalon 2, décision 45)

Le point d'appel `parametresCellule(monde, o, i, sortie)` (`evolution/expression.js`) est installé par `installerRegles`.
`modeJeu(monde, org, sortie)` (`appels.js`) dit comment une règle lit le jeu : 0, org.P seul (génome sauvage, rien
d'exprimé, ou point d'appel neutre) ; 1, un jeu pour tout le corps, écrit dans `sortie` (et dans org.P par `appliquerJeu`) ;
2, une onde d'expression en cours (deux jeux, `onde.depart` ≥ 0) : chaque cellule suit le jeu de son côté de l'onde,
relu par `parametresCellule(monde, o, i, sortie)`. Une onde qui couvre tout le corps fait le même tic que le jeu neuf
écrit dans org.P.

- **Expression en attente** (décision 62) : à la fin de pouls où l'onde couvre le corps, il ne reste qu'un jeu (org.P), et
  une expression en attente ne part pas, même avec le prix au trésor ; elle part au plus tôt à la fin de pouls suivante
  (`etapeExpression`, garde `finie` ; essai de `tests/expression.test.mjs`, décision 62).

- **Veines** : en mode 2, μ et Qh de chaque arête sont ceux du jeu de sa cellule d'origine.
- **Pouls** : la période du battement de chaque cœur est celle de la cellule du cœur (mode 2) ; sous l'Arythmie, chaque
  battement lit `periodeArythmie(o, c, rang, graine)` (40 à 80 tics). Le réfractaire de la propagation suit la cellule.
- **Pointes** : l'inertie du cap continu suit la cellule (mode 2).
- **Transport** : la largeur du front (seuil) et le bloc des exploratrices suivent la cellule (un pavage d'une autre
  taille prend des numéros au-delà de ceux du pavage du corps) ; le besoin d'une exploratrice (pointe non dirigée) est
  `coutExploration` fois le prix d'une cellule neuve (Éclaireuse : 2), et son chantier est gardé jusque-là. Le Charognard :
  sur un sol hors gisement (détritus), la richesse lue est `richesseDetritus` fois la richesse ; sur un gisement (flocon),
  l'absorption est multipliée par `floconsFrais`.
- **Croissance** : une exploratrice ne bourgeonne qu'avec `coutExploration` fois le prix ; la neuve reçoit le prix et le
  reste du chantier, le surplus (coût − 1)·prix brûle (`cumul.pertes`, `monde.brule`). Une cellule née d'une exploratrice
  sur un gisement ajoute 1 à `etatJ2.evolution.exploration` (source du fait 9), dans un lieu qui offre le fait 9 seulement.
- **Tissu** : en mode 2, l'autodigestion du sucre ne brûle que si le jeu de la cellule a un entretien (tissu ou veines).
- **Contact** : le S qu'une cellule du joueur reçoit d'une rivale compte à `prise` de la rivale ; s'il vient d'une cellule
  qui mord (option morsure, ou couloir de Morsure vers la mordue), à `evolution.morsure` du joueur (source du fait 6).
- **Coupe étrangère** du joueur sur une rivale : le S de ses cellules ôtées (détritus) compte à sa `prise`.
- **Trame** : les télégraphes des rivales (`etatJ2.telegraphes`, genre ≠ 0, lieu révélé au joueur) suivent leurs épingles
  au champ 24 ; le cran a le genre 9 (`GENRES_INTENTION.cran`, la feuille du champ 25).

### 3.13 Les aperçus des réglages (`apercus.js`, jalon 2)

Cahier du jalon 2, § 3.10.13 ; champ 29 de la trame, colonnes 6 à 23. À la fin de chaque pouls (étape `finDePouls`),
pour l'organisme 1 seulement et seulement quand une notion de réglage (cran, curiosite ou garde) est ouverte (sinon rien
n'est calculé : le tic du J1 reste au bit près), `calculerApercus` écrit dans l'état déclaré
`org.apercus` (Float64Array(28), champ d'organisme du J2) l'entretien des veines et du tissu du pouls écoulé, puis
l'aperçu de chaque valeur de chaque réglage : cran, E_v·L(c′)/L(c) (L : 293, 387, 554) ; Curiosité,
E_t·fu′/fu + (X′ − Xc)·cX·(E_t/n), X le nombre de blocs (16 ou 12 cellules) touchés par le front et cX le rendement des
pointes du pouls ; Garde, le puits Σ gC·max(0, φc − φC′)·60·dt sur les cœurs hors détresse et hors repu. Le total
d'entretien du pouls est la différence du cumul Entretien moins le brûlé du contact ; il est partagé entre veines et
tissu au prorata de leurs termes du dernier tic (**Choix**, au rapport du lot 0b). Les quatre dernières valeurs gardent
les cumuls de la fin du pouls précédent. `monde.travail.apercus` (Float32Array(24)) n'est qu'une copie refaite pour la
trame, et `apresRestauration` / `apresCopie` la refont.

### 3.16 Les colonies de P et la Retenue (`retenue.js`, jalon 3, lot C2)

Cahier du jalon 3, partie 1 § 2.5 et § 5.1 à § 5.4 ; J3-05, J3-06. **La colonie** est un gisement de P qui repousse
(données du lieu `colonie: { capacite, taux1000 }` : K_col, r = taux1000/1000 par pouls ; `poserColonie`). À l'étape du
lieu (étape 3, après les effets datés), N, la réserve de P sur ses cellules de sol, reçoit (r/60)·N·(1 − N/K_col), à
parts égales entre ses cellules, compté dans `apporte[1]` au même tic. Vidée (N < 1e-6), elle devient un lysat stérile
(`etatJ2.sterile`) qui ne repousse plus, le reste de P de ses cellules de sol (sous 1e-6) passe au brûlé au même tic
(décision 78 b du J3 ; la matière reste exacte), et `lysat` est publié une fois. État déclaré : `etatJ2.colonieK`,
`colonieTaux`, `sterile`, une entrée par gisement (0 : il ne repousse pas) ; ils restent dans `etatJ2`, déclarés à l'état
et portés par l'instantané, et le § 5.2 de la partie 1 du cahier du J3 se lit ainsi (décision 78 c du J3). **La Retenue** : champ d'organisme
`retenue` (Uint8 × 32, indexé par le numéro du gisement dans le lieu, défaut 2) ; crans 0 Cueillir (2 P par pouls au plus),
1 Récolter (4), 2 Piller (sans plafond). Au transport, juste avant d'appliquer les transferts, la demande d'absorption de
chaque cellule de l'organisme posée sur une colonie de ce nutriment (le calcul de l'absorption, lampe comprise, au plus la
réserve du sol) est sommée par gisement ; quand elle dépasse le plafond (cran/60 par tic), l'absorption de chaque cellule
est multipliée par plafond/demande (au prorata de la demande ; 1 sinon, et le tic du J2 est inchangé). Sur un gisement qui
ne repousse pas, rien ne change. **La co-extraction** (décision 145 c du J3, lot L3, tâche 5) : la somme des permises sur
une colonie est bornée par r·K/4 par pouls. Les preneurs (organismes qui ont une cellule reliée sur la colonie au début
du tic, `debuterRetenue`, appelé par le transport avant le premier organisme) se rangent par numéro d'organisme ; le
premier garde la permise de son cran, même Piller (J3-05 (3) : un preneur seul tue encore la colonie) ; chaque suivant a
pour plafond min(la permise de son cran, r·K/4 − les permises des crans de ceux qui le précèdent), au moins 0. Le rang ne
dépend pas de l'ordre de service, qui tourne (`tests/co-extraction.test.mjs`). **L'aperçu** : le champ d'organisme `retenueSuivi` (Float64 × 32 × 6) cumule sur le pouls
la demande et la part permise ; en fin de pouls (`calculerApercusRetenue`, étape 19) ils deviennent ceux du dernier pouls,
et l'extraction prévue au cran (la demande du dernier pouls bornée par le plafond) et les pouls avant le lysat à ce rythme
(−1 jamais ; 600 au plus) sont écrits ; la commande `retenue` les récrit pour sa ligne au tic où elle pose le cran
(décision 82 c du J3 : la trame qui suit porte l'aperçu du cran neuf). `apercuRetenue(monde, org, numero, cran)` rend { parPouls, equilibre (N* =
K/2·(1 + √(1 − 4c/(r·K))), −1 sans racine), epuisement, dixPouls (N prévu à 10 pouls, la règle simulée par tic) }.

### 3.17 Les places de l'acte II et l'Horloge interne (`evolution/`, jalon 3, lot E1)

Cahier du jalon 3, partie 3 § 2.1, § 2.2, § 2.4 et § 2.10 ; J3-40. **Le jeu** compte 41 places (`PC_TAILLE`) : les 16 du
J2, puis les 25 du tableau du § 2.2 (paroi, tissuS, mucus, évitements, facteurLampe, vigilanceRonde, gainPhoto,
entretienSombre, oubli, tissuAncien, horloge, habGain, habPerte, quorum, glyphesFusion, masseTolerance, recyclage,
faimDelie, les trois drapeaux de greffe, plafondTresor, poussee, morsure) ; `ALLELES` a 21 entrées (les 11 du J2, acte 1,
et 10 de l'acte II), la première pioche garde les 11 (`LOT_PREMIERE_PIOCHE`) ; `GREFFES` (`greffes.js`) en a 3, portées
par `org.greffes` (Uint8 × 2, champ déclaré j3) et appliquées après les allèles par `jeuGenome(genome, sortie, greffes)` ;
`EXCLUSIONS` et `exclue(org, carte)` lisent la table du § 2.4 dans les deux sens. Un jeu exprimé d'avant E1 (16 places)
est complété au sauvage à la restauration. **Glyphes** (`glyphes.js`) : Paroi, Rythme, Métabolisme et Reproduction, 2 bits
chacun ; le champ 23 de la trame porte Métabolisme (bits 8-9) et Reproduction (bits 10-11), et (lot E3, décision 106 c) les deux cases de greffe en 2 × 4 bits (bits 12-15 et 16-19). **Horloge interne**
(`regles-propres.js`, Mémoire 2) : `chocSubi(monde, o, type, x0, y0, x1, y1)` note les deux derniers chocs de chaque type
(`etatJ2.chocs` ; lampe à la chute de la lampe, octants ou disque, observateur.js ; coupe étrangère, entaille ou coupe,
coupe.js ; sel, vapeur, chasse et jet à venir avec leurs lieux) ; au 2e choc d'un type, `etatJ2.horloge` = {type, t1, t2,
prevu = 2·t2 − t1, manques 0, zone}. À l'étape du lieu, `horlogeInterne` gèle la zone de prevu − 60 à prevu + 59 (pointes
gelées au transport comme celles d'un délié, mC × 0,5 au tissu), choc ou non ; à prevu + 60, un manque (prevu += t2 − t1) ;
à 2 manques, l'horloge s'efface. Sans l'allèle, rien n'est noté, et l'horloge et les chocs notés s'effacent tous deux au
tic suivant (décision 86 h du J3 : un allèle rendu repart de rien). `chocs` et `horloge` sont deux clés à part de
`etatJ2` (pas dans `evolution`, que l'empreinte hache en entier : les journaux du J2 gardent leur empreinte).

### 3.18 Autotomie, Quorum, Trésor gonflé, Arborescence (`evolution/regles-propres.js`, jalon 3, lot E1b)

Cahier du jalon 3, partie 3 § 2.2 et § 2.4 ; J3-40 (3), décision 86 k (une règle à sa livraison). Ces quatre règles
lisent le jeu de la cellule, et non le génome comme l'Horloge : `placeJeu(monde, org, i, p)` rend la place `p` du jeu
sauvage quand `org.P` fait foi (mode 0 de `modeJeu`, appels.js), celle du jeu du corps (mode 1), celle du jeu de la
cellule i pendant une onde d'expression (mode 2), sans allocation. **Autotomie** (Reproduction 3 ; places `recyclage`
0,95 et `faimDelie` 2) : la fonte de Rétracter rend au corps `recyclage` du jeu au lieu de 0,8 (rendre.js, `fonteRendre` ;
l'aperçu `apercuRendre` suit), une cellule rendue qui meurt lègue avec ce recyclage (corps.js, `leguer`), et une cellule
déliée à jeun s'autodigère avec kFaim × `faimDelie` (tissu.js ; la résorption ne change pas). **Quorum** (Conduction 3 ;
place `quorum`) : un corps délié qui a ses 180 tics et son droit reçoit un cœur provisoire sans gisement s'il compte 30
cellules au moins et si le jeu de la cellule où naîtrait le cœur (`plusGrossesVeines`) porte le drapeau ; à la fonte d'un
cœur provisoire dont le jeu de la cellule porte le drapeau, son trésor brûle (`monde.brule`, `cumul.pertes`) au lieu de
passer à l'autre cœur (coeur.js, `fondreCoeur`, `oterCoeur`). **Trésor gonflé** (greffe 2 ; `plafondTresor` 1,5, `poussee`
60) : le plafond de chaque cœur, provisoire compris, est multiplié par `plafondTresor` du jeu de sa cellule
(`plafondCoeur`) ; la Poussée prend jusqu'à `poussee` S au cœur qui paie (poussee.js) ; à chaque pouls de l'organisme (tics ≡
`periodePouls` − 1 : 30 tics sous Tachycarde, 120 sous Bradycarde, décision 88 c du J3, lot C3 ; avant : tics ≡ 59 mod 60 ;
fin de l'étape des cœurs), 2 % du trésor de chaque cœur dont le jeu porte `greffeTresor` brûlent, pour chaque nutriment
(`brulerTresorsGonfles`). **Arborescence** (greffe 1 ; `entretienVeine` × 0,85 par `appliquerJeu`, drapeau
`greffeArbo`) : une pointe n'admet pas une voisine libre j qui touche une cellule k de son corps (champ `corps`, une
cellule née depuis le dernier `composerCorps` comptée) à plus de 20 pas (`ARBO_PAS`) de la pointe dans le corps
(`arboExclue`, pointes.js : recherche en largeur par les pas ouverts entre cellules de l'organisme, arrêtée à 20) ; elle
joue dans les deux règles des pointes (meilleure note, cap continu) et se revérifie à la naissance (croissance.js, phase 1 :
la pointe s'éteint comme devant une voisine prise), la note pouvant dater de trois tics. Rejoindre un autre corps de
l'organisme reste permis. Anastomose, Phototrophe et Symbiose viennent avec la Fusion et la lumière (décision 86 k).

### 3.19 Le départ pré-simulé (`depart.js`, jalon 3, lot C3, J3-11)

Un lieu qui donne `departSimule: { tics, journal }` (tics de 1 à 1 200 ; journal au format de `journal(partie)`, une
liste [{ tic, commande }], aucune commande au tic `tics` ou au-delà : RangeError au chargement) se charge en le jouant :
`chargerLieu` pose la goutte, puis `jouerDepartSimule` pose le génome (exprimé) et les héritages de la partie (l'état
porté, appliqué par `creerPartie` avant le premier tic), et joue `tics` tics, chaque commande du journal soumise pour le
joueur (org 1) au début de son tic, dans l'ordre du journal à tic égal. Le monde chargé est, bit à bit, celui d'une
partie jouée en direct avec le même journal et arrêtée au tic `tics` ; son tic vaut `tics` (le tic 0 de la partie, pour
les rondes du lieu, est le premier tic après le départ : la règle du lieu le lit dans `departSimule.tics`, lot L4). La
règle du lieu (objectifs, observateur) est installée avant le départ et joue pendant lui, comme en direct. La
restauration d'une sauvegarde et la jumelle ne rejouent pas le départ (`chargerLieu(…, { jouerDepart: false })`) :
l'instantané le porte.

### 3.20 L'acquis, l'expression de l'acte II, les greffes et leurs exclusions (`evolution/`, jalon 3, lot E2)

Chaque organisme tient `acquis` (Uint32 × 1, champ déclaré ; `evolution/acquis.js`) : bit 3·l + (a − 1) pour l'allèle a
du locus l, bits 24 à 30 pour les greffes 1 à 7 ; le sauvage est toujours acquis. Une carte choisie à la pioche devient
acquise à l'acte II (à l'acte I, l'acquis ne s'écrit pas : l'écrire change les empreintes des journaux du J2) ; à l'entrée
d'un lieu de l'acte II, l'acquis vaut celui de l'état porté plus le génome, les cases de greffe et la carte en attente
portés (`acquisDuPorte`). `exprimer {org, locus, allele}` ou `{org, greffe, case}` (case 0 ou 1 : `org.greffes`) est
refusé après lieuGagne (12), pour une valeur invalide (5 : une greffe sans carte à l'acte II, une case hors de { 0, 1 },
la greffe déjà portée dans l'autre case), pour une carte non acquise (30) ou exclue (29, `EXCLUSIONS` de
`evolution/greffes.js`, lue dans les deux sens). Une greffe attend sous la forme `{ locus: −1, allele: −1, greffe, case }`
; payée, elle prend sa case et l'onde la porte comme un allèle ; l'ancienne greffe de la case reste acquise. Au pouls de
paiement (trésor au prix, aucune onde), l'exclusion est revérifiée contre le génome porté : si elle tient, rien n'est
payé, l'attente est levée et `refus {commande exprimer, raison « greffe exclue »}` est publié. Une greffe offerte par la
Fusion (`offrirGreffe`) est acquise, marquée gratuite (`greffeOfferte`, bit n − 1 ; sa première expression coûte 0 et ne
monte pas le plafond du cœur) et passe en attente si rien n'attend, dans la première case vide (`caseLibre`) ; exclue, elle
est refusée et publiée. Une greffe choisie à la pioche va aussi à `caseLibre`.

### 3.21 Les sites d'organe, Nourrir d'abord, la Citerne, le Sphincter et la Bouche (`organes/`, jalon 3, lots E4, E4b et E4c)

L'organisme 1 tient `sitesOrgane` (Float64, 32 lignes de 32 colonnes) et `sitesOrganeCellules` (Int32, 32 × 128 : l'empreinte
de chaque site), champs déclarés du J3 (`organes/sites-organe.js`). À chaque fin de pouls, après `etapeExpression`,
`majSitesOrgane` :
- fait naître un site sur chaque piste visible des structures suivie depuis 300 tics (P_T0), d'un type qui a une vocation
  éligible ouverte (Tronc : Citerne ; Delta : Bouche, Jardin, Citerne ; Étoile : relais ; Boucle : Enclos ; Fourche et
  Plexus : relais, Citerne ; Pont, Charnière, Isthme : Sphincter), et publie `siteNe` ; un site non voué suit l'empreinte de
  sa piste et meurt avec elle ;
- règle la maturité d'un site non voué : +1 si le meilleur score de ses vocations éligibles ouvertes est ≥ 0,5, −1 sinon
  (plancher 0 ; jamais de baisse sous Nourrir d'abord) ; mûr à 10 (`siteMur`, une fois) ; ses cartes sont les 2 meilleures
  vocations (3 si un score dépasse 0,9 ; à égalité, le plus petit code) ;
- d'un site voué, compte la part construite (cellules vivantes de l'empreinte au tissu organe, en ‰), l'active à 800 ‰
  (`organeActif`) et l'étiole après 5 pouls de suite sous 0,3 sur le score de sa vocation (`organeEtiole`, définitif).
Les scores sont écrits par la passe des structures de l'organisme 1 (`structures/scores.js`) : ρ_src est la part du flux
entrant du site qui vient des gisements (conception, révision 3, l. 396 ; décision 98 a du J3, lot E4b) : sur chaque
arête d'une cellule vivante de l'empreinte hors gisement (une receveuse) vers une cellule du corps qui n'en est pas une, la
part positive du flux lissé Qm qui entre dans la receveuse, sommée sur les nutriments ; ρ_src = ce qui vient d'une cellule
sur gisement / tout l'entrant (0 sans entrant). part = le plus fort débit
d'une arête d'une cellule vivante de l'empreinte rapporté au débit puisé ; ρ_pont = part sur un Pont, une
Charnière ou un Isthme ; ρ_moy = min(1 ; (degré − 1)/2)·min(1 ; part/0,25) (degré 3 pour une Fourche, les branches d'un
Plexus ou d'une Étoile) ; ρ_jar et ρ_enc valent 0 (lot E4b). `vouer {org, site, carte}` (16) pose la vocation d'un site mûr :
ses cellules demandent le tissu organe (`typeCible`, payé au chantier), et le site est verrouillé 300 tics ; refus 31 « site
pas mûr », 6 « verrou », 5 « invalide ». Nourrir d'abord est `appeler {typeAppel: 'soin'}` sur une cellule du corps : une
épingle de type 3 qui prend un jeton, n'attire pas les pointes et n'est jamais atteinte, jusqu'à `rappeler`. Les tableaux
des effets (`monde.travail.organes`, refaits par `refaireOrganes` après chaque changement, une restauration ou une copie,
et à chaque fin de pouls). Un organe actif n'agit que sur les cellules de tissu organe de son site, celles de son
organisme (décision 98 h du J3) ; l'épingle de soin agit sur toute l'empreinte :
- `plancher` : seulement sous Nourrir d'abord (une épingle de soin sur le site), la biomasse visée est au moins 0,8
  (tissu.js ; décision 98 g du J3 : plus dans un organe actif sans soin) ;
- `citerne` : dans une Citerne active, la perte de P est 0,0085 au lieu de 0,0174 (`perteComposee` de tissu.js, sans
  point d'appel : décision 98 j du J3). La règle vaut dès qu'une cellule de Citerne active existe (`nCiterne > 0`),
  quel que soit l'état de la notion `citerne` ensuite : une Citerne vouée sous la notion ouverte garde son effet si la
  notion se ferme (décision 100 d du J3, lot E4c : le texte suit le code). Sous un antibiotique (point d'appel
  `tauxPerte`), la Citerne s'applique d'abord, puis le point d'appel : 0,0085 × 3 sur une cellule de Citerne (gardé par
  un essai, décision 100 g). L'entretien u0·m·fu y a fu = 1,2. **C × 4** (décision 100 c du J3, lot E4c) : le champ
  déclaré `facteurC` (Uint8, défaut 1, j3, vivant) multiplie la capacité de la cellule, C = (capacite·m +
  capaciteVeine·vol)·facteurC, partout où le contenu mobile C·φ se lit (transport, matière, bilan, mort au sol, legs,
  Citerne mordue, croissance, fusion, observateur, Phage). `refaireOrganes` fait les passages après les effets : une
  cellule qui entre dans une Citerne active prend facteurC 4 et φ_k ← φ_k/4 ; une cellule à 4 qui n'y est plus
  (étiolement, retour à un autre tissu) reprend 1 et φ_k ← 4·φ_k ; le contenu ne change pas (au bit près : 4 est une
  puissance de 2, et × 1 hors Citerne). Une cellule qui meurt laisse au sol son contenu compté à 4·C et revient à 1
  (champ vivant). Après une restauration ou une copie, la liste des cellules à 4 est relue depuis `facteurC`, sans
  passage (`refaireOrganesRepris`) ;
  mordue au contact, à chaque pas de contact où elle perd Δm (lettre du § 31 ; tic ≡ 1), la cellule cède en plus la
  moitié de son stock mobile restant, partagée comme la Morsure (contact.js ; décision 98 f du J3) ;
- `facteurG` : g_e × min(fG_i, fG_j) dans le transport et les veines (décision 98 i : gardé par un essai des veines), fG
  = 0,02 dans un Sphincter actif fermé, 0,8 ouvert, 1 ailleurs ; `fermer` (17) et `ouvrir` (18) basculent un Sphincter
  actif, 60 tics au moins entre deux bascules (« verrou ») ;
- `fu`, `absorption`, `paroi` (lot E4b) : dans une Bouche active, l'entretien u0·m·fu (et uT·m·fu) a fu = 1,3,
  l'absorption du sol est multipliée par 1,5 (transport.js) et la paroi du contact par 0,7 (contact.js : la tenue R) ; la
  notion `bouche` est connue des règles à l'acte II (`NOTIONS_ACTE_II`, commandes.js). Quand un organe cesse (étiolé, ou
  ses cellules revenues à un autre tissu), `refaireOrganes` rend ses cellules à 1 (fu, absorption, paroi, facteurG) : il
  n'agit plus au tic suivant (gardé par deux essais, décision 100 g du J3, m1 de contre-e4b).
Restent après le lot E4c : le Cœur relais, le Jardin et l'Enclos, ρ_jar et ρ_enc (leurs notions relais, jardin, enclos
ne sont pas connues des règles : leurs vocations ne sont jamais offertes ; lot-e4c.md, au directeur).

### 3.22 Les rivales à trois souches et la vigilance (`rivales/`, `observateur.js`, jalon 3, lot R1)

- **Poids** (partie 2 § 2.1, `donnees.js`) : Azur (souche 2, battement 60 tics) 1,0 / 1,2 / 0,6 / 0,8 / 0,8 ; Carmin
  (souche 3, 30 tics) 1,4 / 0,8 / 0,3 / 1,2 / 0,6 ; Lichen (souche 4, 120 tics) 0,8 / 0,6 / 1,4 / 0 / 0,6 (V, E, P, R, F) ;
  toute autre souche, les poids égaux de la souche sauvage. Les données `raid`, `fusion` et `troc` du § 5.1 sont posées
  (lues aux lots R5, R7, R9).
- **Adversaires** (§ 2.5, `adversairesDe(monde, r, sortie)`) : le joueur et toutes les autres rivales vivantes, par numéro
  croissant (un organisme mort, ou vivant sans être ni le joueur ni une rivale, n'en est pas un). Morsure et coupe
  étrangère sont candidates sur chacun (8 Morsures et 32 coupes par adversaire ; 4 et 4 à H ≤ −5 envers le joueur). La
  liste des candidats tient 128 + 40 × (adversaires − 1) lignes (128 au J2 : inchangé).
- **Humeur entre rivales** (§ 2.7) : l'Humeur d'une rivale est celle envers l'organisme 1 ; envers une autre rivale elle
  vaut 0 — la restriction des cibles à H ≤ −5 ne porte que sur le joueur, et le sort d'un cœur d'une rivale à merci a
  g_P = 20. Le sort porte sur la merci du premier adversaire, par numéro croissant, dont elle tient un cœur.
- **Vigilance** (§ 5.1, contrat de la partie 1) : `vigilance(monde, n)` ajoute n à `monde.etatJ2.vigilanceAPorter` (état
  déclaré, 0 au chargement : l'empreinte du J2 ne change pas) ; la fin de ronde du laborantin l'ajoute à ses points avec les
  +4 par Dévorer (`devoresAPorter`, inchangé), puis remet les deux à 0. Une colonie vidée (lysat stérile, `retenue.js`)
  passe +2 par elle.

### 3.23 Carmin (`rivales/carmin.js`, `coeur.js`, jalon 3, lot R2)

- **Qui est Carmin** : la rivale de la souche 3 (`estCarmin` : `etatJ2.souche` = 3 et `etatJ2.rivale`). Le chargeur des
  lieux pose toute rivale par `marquerRivale(org, souche)` ; `sceneDuelMiroir` le fait pour l'organisme 2 avec l'option
  `carmin`. L'organisme de la souche 3 des scènes du J2 (contact en miroir, duelMiroir sans l'option) n'est pas une rivale
  et n'a pas de règle propre (décision 52 du J2) : **Choix** du lot R2, au directeur (lot-r2.md).
- **Trésor sans plafond** (partie 2 § 2.2) : `plafondCoeur` rend Infinity pour tout cœur de Carmin qui n'est pas un relais
  (cœur provisoire), à tous les actes ; un relais garde `PLAFOND_PROVISOIRE`. Son cœur n'est donc jamais repu et rien ne
  passe à son Lobe gras.
- **Pouls de 3 s** : `marquerRivale` pose `P.periodePouls` = 30 (`DONNEES_RIVALES.carmin.periode`) et `P.refractaire` = 15
  (la moitié, comme `appliquerJeu`), avant `placerCoeur`. L'instantané porte `P` et `etatJ2` : un monde restauré garde
  Carmin.
- Le Troc avec Carmin (y ≤ 0, « Troc refusé ») et son absence de Troc proposé suivent du plafond infini ; ils sont écrits
  et éprouvés avec le Troc (lot R6). Le raid est au lot R9.

### 3.24 Le Lichen (`rivales/lichen.js`, `rivale.js`, `sol.js`, jalon 3, lot R3)

- **Qui est le Lichen** : la rivale de la souche 4 (`estLichen` : `etatJ2.souche` = 4 et `etatJ2.rivale`), posée par
  `marquerRivale(org, 4)` (chargeur des lieux, `sceneLichen`). `marquerRivale` lui pose `P.periodePouls` = 120
  (`DONNEES_RIVALES.lichen.periode`) et `P.refractaire` = 60, avant `placerCoeur` (décision 102 f).
- **Lumière** : un champ du sol, `lumiere` (Float32 × N, défaut 0 ; champ de l'acte II, neutre dans l'empreinte et dans
  un état d'avant), posé par le JSON du lieu (`lumiere` : zones `{x0, y0, x1, y1, valeur10}`, lum = valeur10/10 ; le
  chargeur refuse lum hors de [0 ; 1]). Il n'entre pas dans la trame (aucun champ du cahier ne le porte).
- **Sucre de lumière** (partie 2 § 2.3) : à l'étape 3 (règles du lieu), après la repousse des colonies,
  `sucreDeLumiere` donne à chaque cellule du Lichen de biomasse m ≥ 0,5 la quantité 0,0015·m·lum S, dans sa réserve
  (`provision[0]`), et l'ajoute à `monde.apporte[0]` (dehors → réserve, apporté) : la matière reste exacte. Le bilan par
  organisme n'a pas de ligne pour ce sucre.
- **Ne mord jamais** : `calculerCandidats` ne fait aucun candidat Morsure pour le Lichen. **Épargne toujours** :
  `sortDuCoeur` rend Épargner sans calcul (g_V, g_R, g_P à 0) ; si le lieu ferme Épargner, le Lichen n'annonce aucun sort
  (Dévorer ne le remplace pas : **Choix** du lot R3).
- **Garde du gué** : si le lieu pose un gué (`etatJ2.lieu.gue`, du JSON `gue {x, y}`), hors Pacte (`etatJ2.pacte.fin` >
  tic : sous Pacte), à la première décision de chaque pouls du Lichen (tic ≡ 2 mod 120), avec un jeton libre, la notion
  coupe ouverte, aucune coupe déjà télégraphiée et une ligne de télégraphe libre, son choix est une coupe étrangère sur
  la veine du joueur (décision 104 a, lot R34b ; avant, l'arête de D ≥ 0,5·Dmax la plus proche du gué en chanfrein) :
  `veineDuGue` prend l'arête du joueur de plus fort D (D > 0) dont les deux cellules sont à lui, révélées au Lichen et
  dans la **zone du gué**, le carré de demi-côté `RAYON_GUE` = 4 cellules autour du point `gue` (**Choix** du lot R34b),
  **sans seuil absolu**, départagée par l'indice de l'arête ; le segment la traverse en son milieu, perpendiculaire, sur
  3 cellules (bouts non entiers). À la décision, la garde est une **coupe** si D ≥ `SEUIL_COUPE_GUE`·Dmax (0,25·Dmax
  du joueur), une **entaille** sinon : ligne de télégraphe marquée `acte` = `ACTES_GUE.coupe` (1) ou
  `ACTES_GUE.entaille` (2). Elle passe avant le sort et tout candidat, est télégraphiée 60 tics, et s'exécute à
  l'échéance sans l'acceptation d'une coupe de rivale : la coupe ôte la partie du joueur au-delà du segment **sans**
  l'entaille du J2 des arêtes de D ≥ 0,5·Dmax ; l'entaille divise par 2 le D de la seule arête visée (retrouvée du
  segment par `areteDuSegment`) si ses deux cellules sont encore au joueur, qu'elle n'est pas déjà entaillée et que le
  cœur est au-delà du milieu (t* > 0,5), et coupe sinon. Sans jeton libre (ou notion fermée) à l'échéance, elle tombe
  sans rien publier. **Jeton gardé** (décision 104 b) : dans un lieu à gué, le Lichen ne fait un candidat (Appel, etc.)
  que s'il lui reste plus d'un jeton libre une fois ôtés ceux que ses télégraphes en attente (Morsure, Poussée, coupe
  étrangère, la garde comprise) prendront (`reserveDuGue`, `jetonsDisponibles`). Elle passe par
  l'entrée propre `couperDuGue` de `coupe.js`, que la file des commandes n'atteint pas : la commande `couper` (et
  `couperEtranger`) garde toujours l'acceptation, quel que soit l'objet soumis (corrections de contre-r3, M1).
  L'acceptation lit les deux bouts du segment (cahier du jalon 2, § 3.10.3, point 1) ; pour le joueur d'un lieu qui donne
  `pousseChoisie`, elle lit tout le segment, par demi-pas (décision 157 g du J3) : une case à 2 cellules au plus de
  son corps, dans son territoire ou dans un couloir de Morsure suffit, où qu'elle soit sur le trait. Un mur entre les deux bouts ne
  compte pas ; un bout posé sur un mur compte comme avant (la coupe d'une brèche va d'un mur à l'autre). Tout ce que les deux
  bouts permettaient reste permis.
- **Scène** : `sceneLichen({ graine, lumiere, gue, veine, notions })` (64 × 32, acte II, le joueur en barre, le Lichen en
  disque au bout de la barre ; option `veine` : une veine tenue sur la ligne y = 15, x de 30 à 45, montage déclaré).

### 3.25 Le Phage (`rivales/phage.js`, `transport.js`, `regles.js`, jalon 3, lot R4, J3-22)

- **Qui est le Phage** : une règle de lieu sans corps (partie 2 § 2.4 ; § 20 du modèle de la conception), posée par le
  JSON du lieu (`phage: { source: [{x, y} × 3] }`, `installerPhage` au chargement, après les gisements) ou par
  `scenePhage`. État du monde : `etatJ2.phage` `{ source[3] (indices), gisement (celui de la première source), morts
  (du pouls en cours) }` ; champs vivants `iota` (Float64 × N) et `tPhage` (Uint8 × N), défaut 0, neutres dans
  l'empreinte d'un monde sans Phage ; par organisme, `etatJ2.mortPhage[k]`, la ligne « Mort par Phage » (une part des
  Pertes : `cumul.detritus` la compte aussi).
- **Flux** : avec un Phage, le transport cumule pour chaque arête et chaque sens Σ_k max(0 ; F_e,k), F_e,k =
  dt·g_e·(φ*_i − φ*_j) du système résolu (Sphincter compris), dans `monde.travail.fluxSortant` (Float64 × 8N, 8·i + d,
  d la direction de `monde.voisin` ; travail, hors de l'instantané ; décision 105 c), remis à 0 au début de l'étape ;
  σ_i (stock mobile Σ_k (capacite·m + capaciteVeine·vol)·φ) est pris au début du transport (dans f_i et q_e ; décision
  105 d), σ_j,nouveau à sa fin.
- **Propagation** (`propagerPhage`, après le dernier k, avant `perirHorsTissu`) : la source occupée à ι = 1, les
  cellules qui ont absorbé sur son gisement à ι ≥ 0,5 ; O_i, f_i = min(1 ; O_i/σ_i), c_e = σ_i·f_i·F_e/O_i, q_e = ι_i·c_e
  (au plus ι_i·F_e) ; sur une arête **fermée** (min(facteurG_i ; facteurG_j) = 0,02, un Sphincter fermé), q_e × 0,02 ;
  sur toute autre arête, un Sphincter ouvert compris, l'étiquette suit le flux seul (décision 105 a, errata du § 2.4 de
  la partie 2 : « la seule règle propre au Sphincter est l'étiquette réduite sur une arête fermée » ; avant, × 0,8 sur un
  Sphincter ouvert) ; ι_j ← (ι_j·σ_j,reste + Σ q entrants)/max(σ_j,nouveau ; σ_j,reste + Σ c
  entrants) (décision 105 b : la lettre, σ_j,nouveau seul, sort de [0 ; 1]), inchangé si σ_j,nouveau = 0 ; puis ι +=
  0,05·ι(1 − ι)·dt. `LECTURE_PHAGE` (litterale, facteurG) rend les deux lectures de la lettre, pour la mesure.
- **Mort** (étape des morts) : `marquerMortsPhage` avant `enterrer` (tPhage += 1 si ι > 0,5, sinon 0 ; à 30, la
  cellule est marquée, sauf si la maigreur l'a déjà relevée) ; `enterrerPhage` après : `mourirAuSol`, toute la matière
  au sol et à la ligne « Mort par Phage » ; l'événement `mortPhage {cellules}` (code 49) au tic ≡ 59 (mod 60) s'il y en a.
  ι et tPhage d'une cellule morte sont remis à 0 (champs vivants ; décision 105 d, essai J3-22 (mort, repousse)).
- **Trame** : champ 40, round(255·ι) sur les cellules révélées au joueur et tenues, 0 ailleurs (tout à 0 sans Phage).
- **Scène** : `scenePhage({ graine, sphincter })` (48 × 8, acte II, une ligne de 40 cellules du joueur, y = 4, x de 4 à
  43 ; colonie de P infectée sous les cellules 1 à 3, qui sont les trois sources ; un gisement de S de 100 par case sous
  les cellules 38 à 40 (décision 105 f ; avant, 1e7, dit « inépuisable ») ; cœur sur la 40 ; `sphincter` : un site de Sphincter fermé au tic 0 sur la cellule 20).

### 3.26 Le Troc (`troc.js`, jalon 3, lot R6, J3-27, J3-28)

Partie 2 § 3.1 à § 3.3 du cahier du J3 (données : `DONNEES_RIVALES.troc`, tailles {20, 40, 80}, excès 0,8, manque 0,5,
part libre 0,5, ouverture 180 tics, plafond d'Humeur +3 par ronde). Notion `troc`, de l'acte II seulement
(`NOTIONS_ACTE_II`).

- **Valeur** v_k d'un organisme (cœur h) : 0 si trésor_k(h) ≥ 0,8 × plafond_k(h) ; sinon 2 si la satisfaction en k de
  l'organisme est < 0,5 ; 1 sinon. **Satisfaction d'organisme** (décision 116 b pour P ; lot R6 pour tout k) : la moyenne,
  sur ses cellules, de sK[k] du dernier transport (`satisfactionOrganisme`). Rivale : son cœur principal (premier cœur
  qui n'est pas un relais) ; joueur : son cœur le plus proche de la cellule de contact (`coeurPlusProche`).
- **y** (`trocRendu`) : y = max(0 ; min(floor(v(k1)·x / max(1 ; v(k2))) ; floor(trésor_k2 − 0,5 × plafond_k2))), valeurs
  et trésor lus chez la rivale. Cellule de contact : la cellule du joueur de plus petit indice 4-voisine d'une cellule de
  la rivale.
- **Troc du joueur** (`traiter { acte: 'troc' }`, à l'acte II) : refus dans l'ordre « pas de contact » (23),
  « Humeur insuffisante » (24, Humeur de la rivale envers le joueur < 0), « trésor insuffisant » (32, trésor_k1 du joueur
  < x), « y changé » (21, y de la commande ≠ y rendu), « Troc refusé » (22, y < 1, ou un trésor qui déborderait de son
  plafond : la rivale en k1, le joueur en k2).
  Accepté : x de k1 passe du cœur du joueur à celui de la rivale, y de k2 en sens inverse (rien par mt : matière exacte),
  `etatJ2.echange[k]` (ligne Échanges des bilans) des deux ; la rivale gagne floor(net/20) d'Humeur, net = v(k1)·x −
  v(k2)·y (ses valeurs avant l'échange), au plus 3 − donsRonde ; événement `troc` (43), puis l'Humeur (cause 6).
  À l'acte I, l'acte 'troc' suit le chemin du J2 (« invalide »).
- **Troc proposé** (`proposerTroc`, au tic de décision de la rivale, après ses actions, sans prendre leur créneau) : une
  rivale au contact du joueur, à Humeur ≥ 0, sans proposition ouverte, à v(k1) = 0 et v(k2) = 2 (premier couple dans l'ordre k1 puis k2), une fois par ronde au plus, propose x le plus
  grand de {20, 40, 80} sous trésor_k1 − 0,5 × plafond_k1, y par la formule sur les valeurs du joueur ; `etatJ2.trocPropose`
  {k1, x, k2, y, fin = t + 180, ronde, cellule}, événement `trocPropose` (42), ligne d'intention genre 11 au champ 24
  tant que le tic < fin. `accepter { rivale }` (15) : refus « pas de proposition » (25),
  « y changé » (21, y recalculé ≠ y proposé ; un trésor du joueur tombé sous y change y : pas de raison 32, reprise M2
  du § 3.3), « Troc refusé » (22) ; accepté, l'échange ci-dessus. `finDeRondeTroc`
  remet donsRonde à 0 au tic ≡ 1 799 (mod 1 800).
- **Retenue d'Azur** (décision 116 b ; `rivale.js`, `retenueAzur`) : à la première décision de chaque pouls, à l'acte II,
  sans retenue posée par le lieu, Azur (souche 2) veut Piller (2) si sa satisfaction en P < 0,5, sinon Récolter (1), et
  pose ce cran par une commande `retenue` sur la première colonie qui lui est révélée et dont le cran diffère.
- **Trame** : champ 39 (`ecrireRelations`), par rivale : Humeur, Front commun (état, seuil × 1 000, part × 1 000),
  proposition (k1, x, k2, y, fin), v_k (docs/v2/trame.md).

### 3.27 Le Tribut et le Pacte (`troc.js`, `contact.js`, `traiter.js`, `rivales/`, jalon 3, lot R7, J3-29)

Partie 2 § 3.4 et § 3.5 du cahier du J3. Notions `tribut` et `pacte`, de l'acte II seulement (`NOTIONS_ACTE_II`), par
`traiter { acte: 'tribut' | 'pacte' }` (code 11). Données : `PACTE` (troc.js) = seuil +5, durée 9 000 tics, rupture −6.

- **Tribut** (`tribut`, `traiter { acte: 'tribut', cible, k1, x }`, x ∈ {20, 40, 80}) : le joueur donne x de k1 à la
  rivale sans rien recevoir. Refus dans l'ordre « pas de contact » (23), « trésor insuffisant » (32, trésor_k1 du cœur qui
  traite < x), « Troc refusé » (22, le trésor de k1 du cœur principal de la rivale déborderait de son plafond) ; aucune
  condition d'Humeur (Choix du lot). Accepté : x passe du cœur du joueur à celui de la rivale (rien par mt : matière
  exacte), `etatJ2.echange[k1]` des deux ; Humeur + floor(v_k1·x/20), v lu chez la rivale avant le don, au plus
  3 − donsRonde (plafond partagé avec le Troc, § 3.26) ; événement `tribut` (44), puis l'Humeur (cause 7).
- **Pacte** (`pacte`, `traiter { acte: 'pacte', cible }`) : refus dans l'ordre « pas de contact » (23), « pacte en
  cours » (28, un Pacte qui court encore), « Humeur insuffisante » (24, Humeur < +5). Signé : `etatJ2.pacte.fin` = tic +
  9 000 (sous Pacte tant que fin > tic, `sousPacte` de rivales/lichen.js) ; les épingles de Morsure de la rivale sur le
  joueur sont levées ; événement `pacte` (45). `finDePacte` (fin du pouls, acte II) remet fin à −1 quand fin ≤ tic.
- **Sous Pacte**, entre le joueur et cette rivale : `calculerCandidats` (rivale.js) ne garde aucun candidat Morsure ni
  coupe sur le joueur, ni d'Appel de gisement sur un gisement où le joueur a une cellule ; un télégraphe de Morsure ou de
  coupe sur le joueur venu à échéance sous Pacte est refusé « pacte en cours » (28) ; la coupe du gué tombe et la réserve
  du jeton de la garde aussi (décision 110 m4, `reserveDuGue`) ; `contact.js` saute la paire (`etrangere` : aucune
  tension, aucune perte de contact entre les deux) et `traiter.js` n'évalue pas la merci de la paire.
- **Rupture** (`rompreSiPacte`, après une Morsure posée par `mordre` ou une coupe étrangère du joueur sur cette rivale,
  qui ne sont pas refusées) : fin à −1, `pacteRompu.fin` = tic + 9 000 (le seuil du Front commun baisse de 0,10,
  `FRONT_COMMUN.dureePacteRompu`, § 3.22), événement `pacteRompu` (46), Humeur −6 (cause 8), après l'Humeur de la coupe.
- **Trame** : champ 23 bit 5 (sous Pacte), champ 39 colonne 1 (`etatJ2.pacte.fin`, −1 sans Pacte), événements 44 à 46,
  raison 28, causes d'Humeur 7 et 8 (docs/v2/trame.md).

### 3.28 Fusionner (`fusion.js`, `commandes.js`, `regles.js`, jalon 3, lot R8, J3-30)

Partie 2 § 3.6 du cahier du J3. Notion `fusionner`, de l'acte II seulement (`NOTIONS_ACTE_II`), par
`traiter { acte: 'fusionner', cible }` (code 11). Données : `FUSION` (fusion.js) = Humeur +5, 5 pouls de contact ami
(`DONNEES_RIVALES.fusion.contactAmi`), 3 cellules (`…fusion.cellules`), 300 tics sans Morsure, 4 cœurs au plus.

- **Contact ami** (`avancerContactAmi`, étape 19, fin de chaque pouls, à l'acte II) : `etatJ2.contactAmi` de chaque
  rivale vivante + 1 (borné à 255) si au moins 3 cellules du joueur touchent une de ses cellules (4 voisines) et
  qu'aucune Morsure n'a eu lieu entre eux dans le pouls (`etatJ2.derniereMorsure` ≥ tic − 59, noté par `noterMorsure`
  à chaque Morsure posée par `mordre`, dans un sens ou dans l'autre ; ou une épingle de Morsure tenue entre eux) ; 0 sinon.
- **Conditions** (`conditionsFusion(monde, r, sortie)`, sortie[0..4] à 0 ou 1) : Humeur ≥ +5 ; `glyphesCommuns` ≥
  `glyphesFusion` (3, l'Anastomose 2 : jeu du génome du joueur) ; contactAmi ≥ 5, sans Morsure entre eux depuis moins de
  300 tics ni épingle de Morsure tenue ; biomasse du joueur (Σ m) ≥ celle de la rivale ; `monde.etatJ2.fusionFaite` = 0.
- **Refus**, dans l'ordre : « notion fermée » (fusionner), « invalide » (pas le joueur), « fusion déjà faite » (27),
  « cible invalide », « pas de contact » (23), « fusion impossible » (26, une condition manque ; l'état est inchangé).
- **Effets** (`fusionner`) : les cellules de la rivale passent au joueur, révélées, sans changer de matière (la part que
  lisent les paramètres de l'organisme passe à `mtEcart`) ; tout son trésor (cœurs et reste d'une Poussée) s'ajoute au
  cœur du joueur qui traite (`coeurJoueur`, comme au Troc), au-delà du plafond (décision 17) ; son cœur devient un cœur
  du joueur (non provisoire) s'il en a moins de 4, sinon du tissu ; l'allèle de greffe de sa souche est offert sans prix
  (`offrirGreffe`) ; la rivale a n = 0, `etatJ2.fusionnee` = true, sans `organismeMort` ; ses épingles, télégraphes,
  Troc proposé, Pacte et lignes de merci sont levés ; `monde.etatJ2.fusionFaite` = 1 ; événement `fusion` (47) ; la
  ligne Échanges des deux bilans porte la matière passée (+ au joueur, − à la rivale ; somme nulle).
- **Trame** : champ 23 bit 4 (fusionnée ; la ligne de la souche reste écrite), champ 39 colonne 15 (contactAmi),
  événement 47, raisons 26 et 27 (docs/v2/trame.md).

### 3.29 Le raid de Carmin (`rivales/carmin.js`, `rivale.js`, `poussee.js`, jalon 3, lot R9, J3-34)

Partie 2 § 2.8 du cahier du J3. Le raid est un candidat de genre 10 de Carmin (souche 3, rivale), à l'acte II, dans un lieu
qui donne `raids: { desRonde }` (posé par `chargerLieu` dans `monde.etatJ2.lieu.raids`), à la ronde `desRonde` ou après
(ronde de 1 800 tics, `rondeDe`), au plus un par ronde (`etatJ2.dernierRaidRonde`), hors Pacte, notions appel, poussee,
morsure et coupe ouvertes, 3 jetons disponibles.

- **Cible** : parmi les Ponts visibles du joueur (`lireStructures`, `isole ≥ 1`) à portée (60, le plus petit d_r des
  cellules à ≤ 2 d'une cellule du pont), ceux dont le côté isolé (les cellules du joueur que la recherche depuis ses cœurs
  non provisoires n'atteint plus, le pont et ses voisines ôtés) touche au moins un gisement ; le pont visé porte la plus
  grande matière de gisement de ce côté (restes des gisements distincts, 8 au plus), départagé par le numéro de structure.
- **Valeur** : la somme des estimateurs de ses parts (Poussée vers l'épingle, `estimerPousseeRaid` ; Morsure ; deux coupes
  étrangères) ; prix 5 + 50 + 2 × 15 = 85.
- **Calendrier** depuis t_A : Appel d'étendue à ≤ 2 cellules du pont et `raidAnnonce` ; t_A + 180, Poussée de
  min(120 ; trésor S) (`pousser(monde, c, quantiteRaid)`, durée 60 et facteur 3 gardés) ; t_A + 240, l'épingle levée,
  Morsure sur la cellule du joueur la plus proche, coupe 1 ; t_A + 300, coupe 2 ; t_A + 360, Morsure retirée, pertes
  comptées (fenêtre 7 × 7 du masque de t_A + 240) ; t_A + 420, `raidFini { sauve, pertes }` (`pontSauve` : chaque gisement
  servi à t_A reste relié à un cœur non provisoire et le joueur n'a perdu aucun cœur).
- **Pendant le raid** (`enRaid`, de t_A à t_A + 360 compris), la décision de Carmin ne joue que le raid (feuille de genre 10).
- **Retenue de départ** (décision 130 d) : sans cran du lieu, le Lichen est à Récolter (`retenue.fill(1)`), Carmin à Piller.

### 3.30 La faim d'une rivale sous `conduite: 1` (`rivales/rivale.js`, sprint S1, décisions 162 c, 163 f et 164 c)

La donnée `conduite: 1` du lieu (Premier contact seul) donne à une rivale des vivres et une faim ; ailleurs, rien de ce qui suit ne joue.

- **Vivres** (`vivres`) : la réserve, tous nutriments, sous le corps qui porte son cœur vivant le moins nourri. Un lambeau tranché n'y compte pas.
- **Elle a faim** (`affamee`) quand ses vivres sont à `CONDUITE.faim` (200 S) ou moins, **ou** quand une baisse en une fois lui a pris
  `CONDUITE.perte` (100 S) au moins et plus de la moitié de ses vivres (décision 164 c : elle vient d'être coupée), jusqu'à ce qu'elle ait
  regagné `CONDUITE.regain` (100 S) sur son plus bas depuis. Affamée, l'Appel vers un flocon vaut pour elle ce qu'il contient (`affamer`), et
  la trame le dit (champ 51, `VI_FAIM`).
- **État** : `etatJ2.faimCoupe` { `avant`, ses vivres du tic d'avant ; `bas`, son plus bas depuis la coupe ; −1 sans }, noté à chaque tic par
  l'étape des rivales (`suivreCoupes`, `noterVivres`), avant toute décision. Il est sauvé, repris et copié avec le reste de l'état
  (`tests/faim-coupee-164.test.mjs`) ; à −1 partout ailleurs, l'empreinte des autres lieux ne le voit pas.

### 3.31 La conduite d'une rivale pressée (`rivales/rivale.js`, sprint S1, décisions 171, 177 et 179)

Sous la même donnée `conduite: 1`, une rivale répond à un joueur qui tend ses bras puis attend. Les seuils sont dans `CONDUITE`.

- **Servie** (`servie`) : `CONDUITE.sources` flocons (2) ou plus portent chacun plus de `CONDUITE.bouchee` (100 S) sous le corps qui porte son cœur.
- **(a) La hâte** (`pressee`) : le joueur a un Appel (types 1 et 2) à `CONDUITE.cote` cellules (3) ou moins du bord d'un flocon non vide, ce
  flocon est plus près d'un de ses cœurs à elle que de l'endroit d'où le joueur est parti (`lieu.departJoueur`), et elle n'est pas servie.
  Elle ne lit que ce qu'elle a vu : la cellule de l'épingle et le flocon lui sont révélés. L'Appel vers un flocon vaut alors pour elle ce
  qu'il contient, comme affamée (`affamer`). Elle n'a pas faim pour autant : la trame ne lève pas `VI_FAIM`.
- **(c) L'Appel gardé** : servie et sans faim, elle ne pose d'Appel que s'il lui en reste un autre de disponible (`jetonsDisponibles`, 2).
- **D'abord chez elle** (décision 177, `dAbordChezElle`) : tant qu'elle a moins de `CONDUITE.sources` flocons (2) de son côté, mangés (plus de
  `CONDUITE.bouchee` sous le corps qui porte son cœur) ou appelés (vus ou flairés), les candidats « Appel vers un flocon » et « Appel au flair »
  qui ne sont pas de son côté prennent U = 0, à condition qu'il en reste un de son côté avec U > 0. Sinon rien ne change. « De son côté »
  (`deSonCote`) se juge comme à la hâte : plus près d'un de ses cœurs que de `lieu.departJoueur` ; un flocon flairé se juge là où elle le sent, sa
  tache, jamais à sa vraie place. Un flocon compte dès qu'il est appelé : à Premier contact elle en appelle d'abord un à elle, puis souvent celui du
  centre une seconde après. Ses autres genres d'action (Morsure, coupe, défense, organe) ne bougent pas. La hâte (a) s'applique avant.
- **Pas d'Appel sans effet** (décision 179) : l'Appel que 162 (c) propose vers la cellule pleine la plus proche d'un flocon presque vidé sous elle
  n'est pas proposé si elle tient déjà le flocon au sens de l'Appel « Prendre » (`dejaTenue`, `intention.js` : `TENU_MIN` cellules, 8, ou toutes) ;
  il serait atteint au tic où il est posé, et elle le reposerait chaque seconde.
- (b) La reprise, une coupe à elle pour rouvrir son bras fermé en diagonale, a été écrite, mesurée sans effet et retirée (`docs/v2/s1/lot-171.md`).

### 3.32 Ce que les coups du joueur prennent à la rivale visée (`coups.js`, sprint S1, décision 194 d, 167 entière)

Un relevé, pas une règle : rien ne le lit que la trame (champ 54) et la carte de fin ; il est hors de l'empreinte. Sous la donnée `conduite: 1` et
l'objectif rivale seulement, pour le premier organisme de la souche visée.

- **Ce qu'un cœur atteint** (`atteint`) : le S de toutes les réserves, arrondi au-dessus, sous les cellules reliées à lui de proche en proche par les
  pas ouverts de `composerCorps` (§ 3.9), lu sur l'état du tic et non sur les étiquettes des corps, qui ne se refont qu'aux tics ≡ 9.
- **Une coupe du joueur** (`avantCoupe`, `apresCoupe`, appelées par `coupe.js` autour de `couperSegment`) prend à chaque cœur qui compte (`coeurCompte`)
  ce qu'il atteignait juste avant moins ce qu'il atteint juste après. Une entaille compte comme une coupe, et ne prend rien.
- **Une mort sous une Morsure du joueur** (`releverMorsures`, au pas de contact, après le relevé des morts et avant elles) : une cellule qui meurt au
  contact, touchée par une cellule du joueur dans un couloir vers elle (la règle de `noterMorteVisee`, § 3.10). Elle prend ce que ce cœur atteindrait
  encore si les seules cellules mordues avaient vécu, moins ce qu'il atteint ; les autres morts du même pas sont faites dans les deux lectures.
  Le sol se lit tel qu'il était avant les blessures de ce pas (`garderSol`, `contact.js`) : la moitié de la matière d'une cellule blessée tombe au sol
  avant sa mort, et ce S neuf n'était pas à manger ; le compter donnait à une Morsure 2 S qu'elle venait de faire tomber.
- **Le coup se juge** au cœur qu'il laisse le moins nourri, parmi ceux qui perdent ; à égalité, à la plus grande perte.
- **Le relevé** (`org.etatJ2.coups` de la rivale) : `coupes`, `tuees`, `utiles` (les coupes qui ont pris du S) ; le coup le plus fort (genre, tic, S ; le
  premier à égalité) ; le dernier, celui après lequel ce cœur n'atteint plus rien. Le dernier s'efface au premier pas de contact (tic ≡ 1) d'après où
  chacun de ses cœurs qui comptent atteint de nouveau quelque chose, sauf tant qu'elle est à la merci du joueur (`suivreDernier`).
- **Une parade** (décision 260 d, lot T2b-23) : une coupe du joueur qui tue, et après laquelle la cellule qui porte la coupe annoncée par la rivale ne la
  porte plus (`tient` : vivante et, si elle l'était, reliée à un cœur ; la règle de `suivreAnnonces`, sans attendre les étiquettes). Elle compte dans
  `coupes`, `tuees` et `utiles`, et à part dans `parades`, `pareesTuees` et `pareesUtiles` ; son genre est GENRES_COUP.parade. `mordues` compte les
  cellules que la Morsure a tuées.
- **Ta dernière merci** (`noterPas`, à chaque pas compté) : CJ_CEDE, si ce cœur s'est rendu avant ses six pas (§ 3.14) ; CJ_MORD, si une cellule que ta
  Morsure mène le touchait à la moitié des pas au moins. `mordus` garde ces pas, par ligne de merci.
- **La faim du compte de merci** (`noterFaims`, au pas de contact, juste après `evaluerMercis`, § 3.10, sur le même état) : `faims` garde, par ligne de
  merci du joueur sur elle, combien des pas comptés l'ont vue sans rien à manger (`assiegee`), pressée ou non. Il repart de 0 quand un compte
  s'ouvre (`ouvrirCompte`) et s'arrête à la merci. Ni la trame d'avant le pas ni celle d'après ne le disent toujours : une coupe tombe entre les deux, son dernier flocon se vide
  au tic même, sa dernière cellule meurt à ce pas. La trame le porte au champ 47 (`VO_SIEGE`, à partir de `VO_FAIMS`), et la carte de fin en tire
  « 6 s sans flocon », « le cœur pressé » ou les deux.
- **Une sauvegarde d'avant** ce relevé se reprend : `coupes` vaut alors −1, le nombre est inconnu, et la carte ne le dit pas ; les coups d'après se
  mesurent. La faim du compte de merci qui court est inconnue aussi (`coupsInconnus`) : la trame porte 0 jusqu'au compte suivant, et l'écran lit alors
  la faim sur la trame du pas, comme avant.

### 3.33 D'où vient le gain, et ce qui l'ôte (`comptes.js`, sprint S1, décision 194 b)

Un relevé, pas une règle : rien ne le lit que la trame (champ 55) et le panneau Économie ; il est hors de l'empreinte. Dans tout lieu, pour chaque organisme.

- **Le relevé** (`org.etatJ2.comptes`) : les 44 colonnes CG_* du pouls en cours, celles du dernier pouls fini, que la trame porte, puis le cédé et le reçu du
  contact à la dernière fin de pouls. La règle qui prend un S le compte, dans la même quantité que le cumul du bilan (§ 3.11).
- **Ce que donne chaque flocon** (`verserFlocons`, à la fin du transport du S) : ce que les cellules de ce corps en ont tiré, à lui seul ; leur somme est la ligne L0.
- **Ce qui tombe au sol** se range d'après la règle qui tue (`colonneSol`) : la coupe du joueur, celle d'une rivale, ou toute autre mort sans voisine.
- **Ce qui brûle** : au scalpel, sous la lampe, aux pas d'un cœur, dans un morceau coupé de tout cœur, dans une branche rendue, au prix d'une carte. Ce qui
  reste des lignes L4 et L5 est la maigreur du corps relié ; l'écran la déduit.
- **La fin du pouls** (`clorePouls`, au tic où le bilan écrit ses lignes) : le pouls en cours devient le dernier, et repart de 0. Une sauvegarde d'avant ce relevé
  repart des cumuls du moment.

### 3.34 [Hâter] (`hater.js`, sprint S1, décisions 260 b et 266)

Le Trésor du joueur paie du temps : ce qui lui porte un compte à rebours finit plus tôt. La commande est ouverte dans un lieu qui donne `hater`, un prix en centièmes de S par seconde (75 à Premier
contact, absente ailleurs), et au joueur seul : aucune rivale ne hâte.

- **Ce qui se hâte** : un Appel dont le jeton est verrouillé ([Lever], [Remplacer], l'épingle qui se pose) ou bloqué avec une fin (la Lame et la parade 180 tics, une Poussée 60) ; une plaie (360 tics, `coupe.js`) dont
  une cellule touche une des siennes. Le jeton d'une Morsure n'a pas de fin : il se refuse.
- **Le prix** (`trame-format.js`, `jugerHate`, la même lecture pour la règle et l'écran) : `max(1 ; arrondi(hater × tics / 1000))` S, en S entiers comme le Trésor s'écrit. Il est brûlé, au Trésor du premier
  cœur vivant. Comme le prix d'une Poussée (198 c), c'est une dépense, pas une perte : le bilan du pouls n'en porte rien, ni aux Pertes, ni aux Échanges, ni au surplus ; `bilan.matiere0` baisse d'autant,
  et l'arrondi reste celui d'une partie qui n'a jamais eu ce S. Un Trésor qui s'écrit T moins que ce prix paie une part : T S pris, `⌊1000 × T / hater⌋` tics ôtés, et le reste court. Sous 1 S affiché, refus 17. Le champ `s` de la commande, facultatif, est
  un plafond : ce que le bouton disait, jamais dépassé.
- **Ce qu'il fait** : il avance la fin, rien d'autre. Le jeton se libère (ou l'épingle se pose) au début du tic suivant, par la règle de tous les verrous (§ 3.10) ; la plaie ne refuse plus de naissance à son
  tic. Une plaie est celle d'une coupe entière : ses cellules de même fin, dans le cercle de sa ligne (`etatJ2.cicatrices`), avancent ensemble avec lui ; une autre du même tic, ailleurs, n'est pas touchée.

## 4. Les commandes (`commandes.js`)

`soumettre(monde, commande)` : la commande ({ type, org, … }) s'applique au début du prochain tic (étape `commandes`,
§ 2), dans l'ordre de soumission, et elle est gardée dans `monde.journal` avec son tic : la graine et le journal
suffisent à rejouer la partie. La file en garde une copie en données simples : chaque champ propre qui est une chaîne, un booléen ou un nombre
fini est copié, tout autre valeur (objet, tableau, fonction, BigInt, nombre non fini, accesseur qui lève) devient null ; seul le champ
`jalons` d'une Route garde une liste, 8 points [x, y] de nombres finis au plus, copiée (`pointsSimples`, monde.js ; sprint S1) ;
une clé `__proto__` est ignorée ; l'objet soumis peut changer ensuite sans effet. `retirerCommande(monde, commande)`
ôte de la file la dernière commande égale, soumise et pas encore jouée (vrai si elle y était) : un ordre repris avant son tic n'est
ni joué, ni gardé au journal (décision 260 a, 1 du J3). Chaque exécuteur vérifie d'abord que
la notion de la commande est ouverte, puis valide ses arguments ; une commande invalide ne change rien et publie `refus`
{ commande, org, raison, code, epingle } (org = 0 quand l'organisme n'est pas valide ou pas encore lu ; code : celui de
la raison, ci-dessous ; epingle : le champ `epingle` de la commande s'il est entier, sinon 0) : elle ne lève jamais
d'exception (cahier du jalon 1, § 7.4, tâche 10) :

- une commande qui n'est pas un objet entre dans la file comme un objet vide, et une commande dont le type n'est pas
  une chaîne y entre telle quelle (le type est lu sur la copie en données simples, donc sur les propriétés propres et
  énumérables de la commande : un type hérité ou non énumérable n'en est pas un) ; `soumettre` ne lève jamais ;
- une commande d'un type qu'aucune règle ne sait appliquer, ou sans type, est gardée au journal et refusée à son rang
  « commande inconnue » (commande : son type, ou null ; org = 0) ; les autres commandes de la file s'appliquent dans
  l'ordre.

Si un exécuteur lève (une erreur dans une règle), les commandes déjà appliquées et la sienne, gardée au journal,
quittent la file : aucune ne s'applique deux fois.

**Notions.** `monde.notions` (option `notions` de `creerMonde`, et de `sceneReference`) est la liste des notions que le
lieu ou la scène ouvre ; null (par défaut, scènes d'essai et outils) les ouvre toutes. Les notions qu'un lieu du J1
peut ouvrir sont `NOTIONS_J1` (commandes.js) : appel (`appeler`, `remplacer`, `rappeler`), coupe (`couper`), cran et
curiosite (`regler` de ce paramètre), visee (`viser`). garde, phaseRelais et les Appels de type « soin »
ou « route » sont fermés dans tout lieu du J1, même s'il les nomme. deplacerCoeur, notion de l'acte II, s'ouvre à l'acte I là où le lieu la
nomme (Premier contact et La lampe, une aide ; décision 158 e, tâche S1-2a2) ; un monde de l'acte I qui ouvre toutes les notions la garde
fermée (J3-83). Une commande d'une notion fermée est refusée
« notion fermée » (org = 0), avant tout autre refus, et ne change rien.

**Codes des raisons** (`RAISONS`, commandes.js ; cahier du jalon 1, § 3.6) : 1 « notion fermée », 2 « aucun jeton »,
3 « cœur », 4 « commande inconnue », 5 « invalide », « coordonnées invalides », « mur », « paramètre non réglable » et
« valeur invalide », 6 « verrou », 7 « intention inconnue » (l'épingle inconnue du cahier), 8 « organisme inconnu »,
9 « organisme mort », 10 « hors de portée ». Code de la commande dans la trame (`COMMANDES`) : 1 appeler, 2 remplacer,
3 rappeler, 4 couper, 5 regler, 6 deplacerCoeur, 7 toute autre (J1) ; les commandes d'après ont leur code au tableau
ci-dessous et dans docs/v2/trame.md.

Deux refus valent pour toutes les commandes, après celui de la notion : « organisme inconnu » (`org` n'est pas un
entier de 1 au nombre d'organismes) et « organisme mort » (il n'a plus aucune cellule).

| Commande | Effet | Autres refus | Événement |
|---|---|---|---|
| `{ type: 'appeler', org, x, y, typeAppel }` | pose une épingle à la cellule (x, y) avec le premier jeton libre, avec le numéro suivant de l'organisme et le type 1 (`typeAppel` 'gisement') ou 2 ('etendue') ; sans `typeAppel`, le type est tiré de la cible comme pour remplacer ; si une cellule de l'organisme occupe déjà la cible, l'Appel est atteint tout de suite, rien n'est ajouté et le jeton reste libre (§ 3.10) | « coordonnées invalides » (x et y ne sont pas deux entiers de la maille), « mur », « invalide » (`typeAppel` qui n'est ni 'gisement' ni 'etendue', ou 'gisement' hors d'un gisement révélé à l'organisme), « hors de portée » (aucune cellule de l'organisme n'est à moins de `porteeIntention` de la cible, murs contournés : § 3.10), « aucun jeton » | `intentionAtteinte` si la cible est déjà occupée |
| `{ type: 'remplacer', org, epingle, x, y }` | retire l'épingle et verrouille son jeton 60 tics en gardant la cible (x, y), posée à la fin du verrou (§ 3.10) ; l'épingle d'une Morsure se traite comme `rappeler` : son jeton est le jeton immobilisé (cause Morsure), cause remise à 0, verrouillé 60 tics, la cible gardée (décision 145 a du J3) | « intention inconnue » (aucune épingle de ce numéro), puis ceux de la cible d'`appeler` : « coordonnées invalides », « mur », « hors de portée » ; un refus laisse l'épingle et le jeton intacts | — (`intentionAtteinte` à la pose si la cible est occupée) |
| `{ type: 'rappeler', org, epingle }`, `{ type: 'rappeler', org, tout: true }` | lève l'épingle de ce numéro (son jeton est verrouillé 60 tics) ; avec `tout: true`, les lève toutes et annule les cibles en attente | « intention inconnue » | — |
| `{ type: 'couper', org, x0, y0, x1, y1 }` | tue les cellules de l'organisme à une distance au plus `rayonCoupe` du segment ; leur matière va au sol (détritus, richesse au moins `richesseDetritus`) et chacune laisse du mucus 1 (§ 3.7). Jamais un cœur : t* est la plus petite projection sur le segment (bornée à [0, 1]) d'une cellule de cœur à au plus `rayonCoupe` du segment ; s'il y en a une, seules les cellules dont la projection est strictement avant t* sont coupées (la cellule du cœur, de projection t*, ne l'est jamais) et la coupe est partielle | « coordonnées invalides » (les extrémités ne sont pas deux points de la maille : x de 0 à L − 1, y de 0 à H − 1, pas forcément entiers) ; « cœur » quand un cœur l'a arrêtée avant toute cellule (décision 260 a, 5 du J3 ; avant : dès que la coupe était partielle, même quand elle avait coupé en deçà du cœur) | `coupe` (partiel = 1 si un cœur l'a arrêtée, puis le refus « cœur » si elle n'a rien coupé) |
| `{ type: 'regler', org, parametre, valeur }` | un réglage de jeu (`REGLAGES`, parametres.js) : `cran` kc ∈ {1, 2, 4} → `pompe` 0,15·kc, `aspiration` kc, `modulationCoeur` min(1 ; 0,5·kc) ; `curiosite` 0 → `gExploratrice` 0 (et `phiExploratrice` 0,4, `bloc` 16) ; 1 → 0,3, 0,4, 16 ; 2 → 0,6, 0,3, 12 et `entretien` × 1,15 (de l'entretien à la curiosité 1, gardé dans `org.etat.entretien1`) ; `org.etat.cran` ou `org.etat.curiosite` prend la valeur, et le réglage est verrouillé 300 tics (`org.etat.verrous[parametre]` = tic + 300, le premier tic où il se peut de nouveau). Au départ : cran 1, curiosité 1, garde 0 | dans l'ordre : « paramètre non réglable » (pas un réglage de `REGLAGES` ; les anciens champs `nom` et `k` ne sont plus lus), « notion fermée » (sa notion ; `garde` et `phaseRelais` toujours au J1), « valeur invalide » (hors de la table, ou un champ `k`), « verrou » | — |
| `{ type: 'deplacerCoeur', org, coeur, x, y }` | commande du J3 (J3-83) : le cœur de ce rang va d'un pas par seconde par son corps, 2 S par pas pris à son trésor ; sous 2 S le pas attend et l'ordre reste ; affamé, là où sa marche de faim est ouverte, gratuit et au rythme de cette marche (décision 164 g, § 3.9), ou d'un pas par seconde si une rivale le presse (décision 165 e) | « notion fermée » à l'acte I hors de Premier contact et de La lampe (décision 158 e, tâche S1-2a2) | `coeurDeplace` |
| `{ type: 'rendre', org, structure }`, `{ type: 'rendre', org, structure, x, y }` (sa cellule touchée, lot T3-2), ou `{ type: 'rendre', org, x, y }` | J2 (cahier du jalon 2, § 3.4) : rend une branche (rendre.js, § 3.13) ; par sa cellule (lot T2b-1b), une branche morte | « notion fermée » (rendre), « organisme inconnu », « organisme mort », « structure inconnue » (16), « cœur » (3) ; par une cellule, « cible invalide » (18) | — |
| `{ type: 'pousser', org, epingle }` | J2 : la Poussée vers une épingle (poussee.js) ; le cœur qui paie a 1 S au moins, ou, pour le joueur, `tresorMinJoueur` du lieu (sprint S1, § 2.15 : 5 S aux quatre lieux de l'acte I ; les rivales et le raid gardent 1 S), sinon « trésor vide » (17) | « notion fermée » (poussee), « organisme inconnu », « organisme mort » | — |
| `{ type: 'mordre', org, cible, x, y }` | J2 : la Morsure de l'organisme cible (numéro d'organisme, décision 56) en (x, y) | « notion fermée » (morsure), « cible invalide » (soi-même, ou pas un organisme de la maille), « coordonnées invalides » | — |
| `{ type: 'traiter', org, cible, acte }` | J2 : Dévorer ou Épargner l'organisme cible, acte 'devorer' ou 'epargner' (traiter.js, § 3.14) ; J3, acte II : acte 'troc' avec k1, x, k2, y, le Troc (notion troc, § 3.26) ; lot R7 : acte 'tribut' avec k1, x, le Tribut (notion tribut), acte 'pacte', le Pacte (notion pacte, § 3.27) ; lot R8 : acte 'fusionner', Fusionner (notion fusionner, § 3.28) | « notion fermée » (traiter, ou acte fermé dans le lieu), « cible invalide », « invalide » (acte), « pas à merci », « déjà épargnée » ; Troc : « notion fermée » (troc), « invalide », « cible invalide », « pas de contact », « Humeur insuffisante », « trésor insuffisant », « y changé », « Troc refusé » ; Tribut : « notion fermée » (tribut), « invalide », « cible invalide », « pas de contact », « trésor insuffisant », « Troc refusé » ; Pacte : « notion fermée » (pacte), « invalide », « cible invalide », « pas de contact », « pacte en cours », « Humeur insuffisante » ; Fusionner : « notion fermée » (fusionner), « invalide », « fusion déjà faite », « cible invalide », « pas de contact », « fusion impossible » | `troc`, `tribut`, `pacte`, `fusion` |
| `{ type: 'accepter', org, rivale }` | J3 (lot R6, code 15) : accepter le Troc proposé ouvert de la rivale (§ 3.26) | « notion fermée » (troc), « organisme inconnu », « organisme mort », « invalide » (pas le joueur), « cible invalide », « pas de proposition », « y changé », « Troc refusé » | `troc` |
| `{ type: 'exprimer', org, locus, allele }` ou `{ …, greffe, case }` | J2 : demande l'expression d'un allèle (evolution/, souche) ; J3 (lot E2) : ou d'une greffe dans une case, § 3.20 | « notion fermée » (exprimer), « expression en attente », « lieu gagné », « valeur invalide », « allèle non acquis », « greffe exclue » | — |
| `{ type: 'pioche', org, carte }` | J2 : choisit une carte de la pioche (evolution/pioche.js, souche) ; ce n'est pas une notion : elle n'est reçue que pioche ouverte | « pas de pioche » (aucune pioche ouverte), « organisme inconnu », « organisme mort » | — |
| `{ type: 'retenue', org, gisement, cran }` | J3 (code 14) : le cran de la Retenue (0 Cueillir, 1 Récolter, 2 Piller) de l'organisme sur le gisement de ce numéro dans le lieu (§ 3.16) | « notion fermée » (retenue), « organisme inconnu », « organisme mort », « invalide » (pas une colonie, décision 13 du J3), « valeur invalide » (cran) | — |
| `{ type: 'vouer', org, site, carte }` | J3 (lot E4, code 16) : la vocation `carte` (nom : citerne, sphincter…) du site de ce rang (0 à 31), qui doit être mûr et l'offrir parmi ses cartes ; le site passe en construction et se verrouille 300 tics, ses cellules vivantes demandent le tissu organe (§ 3.21) | « notion fermée » (vouer : ouverte dès qu'une vocation l'est), « organisme inconnu », « organisme mort », puis dans l'ordre « invalide » (pas un site occupé, ou carte inconnue), « verrou », « site pas mûr » (31), « invalide » (carte absente des cartes du site : une vocation fermée n'y est jamais) | `voeu` |
| `{ type: 'fermer', org, site }`, `{ type: 'ouvrir', org, site }` | J3 (lot E4, codes 17 et 18) : ferme (facteur 0,02) ou ouvre (0,8) un Sphincter actif (§ 3.21) ; sans effet s'il l'est déjà | « notion fermée » (sphincter), « organisme inconnu », « organisme mort », « invalide » (pas un Sphincter actif), « verrou » (moins de 60 tics depuis la dernière bascule) | `sphincter` |
| champ `ordre` d'`appeler` et de `remplacer` | sprint S1 (lot S1-1b, tâche S1-2a1) : « defaut » ou absent, « prendre », « explorer », « tenir » (§ 3.10) ; pour `appeler` seul, « route » | « notion fermée » (tenir), « ordre invalide » (34 : ordre inconnu ou que le lieu ferme, `typeAppel` contraire à l'ordre, cible qui ne lui convient pas : hors d'un gisement révélé pour prendre ; ni une cellule du corps ni un gisement non vide touché pour tenir) | — |
| `{ type: 'appeler', org, ordre: 'route', jalons }` | sprint S1 (tâche S1-2a1) : une Route par 2 à 4 jalons [[x, y], …] (§ 3.10, la Route) ; `x`, `y` ignorés | « ordre invalide » (34 : ordre fermé, liste mal formée, `typeAppel` présent, jalon hors de la maille ou dans un mur), « jalon hors de portée » (33), « déjà là » (35), « aucun jeton » ; `rang` : celui du jalon refusé | `intentionAtteinte` si elle est tenue en entier (hors de `pousseChoisie`) |
| `{ type: 'appeler', org, ordre: 'relier', x, y, x2, y2 }` | sprint S1 (tâches S1-2a2 et S1-2a3) : Relier deux cellules du corps par le plus court passage libre, et tenir ce passage jusqu'à [Lever] (§ 3.10, Relier) | « ordre invalide » (34, avec sa `cause` : 1, 2, 4 ou 5 ; 0 pour un ordre fermé ou un `typeAppel`), « passage trop long » (33, cause 3), « aucun jeton » ; `cellules` : celles du passage | `relie`, `relierTombe` |
| `{ type: 'prioriser', org, epingle }` | sprint S1 (code 19) : l'épingle de ce numéro passe « d'abord », ou ne l'est plus si elle l'était (§ 3.10, le service relatif) | « notion fermée » (priorite, ou un lieu sous le service « max »), « organisme inconnu », « organisme mort », « intention inconnue » (aussi pour une épingle de soin ou de Morsure) | — |
| `{ type: 'hater', org, jeton, s }`, ou `{ type: 'hater', org, x, y, s }` | sprint S1 (code 20, décision 266) : paie en S pour finir plus tôt le compte à rebours de l'Appel de ce rang, ou celui de la plaie de cette cellule (§ 3.34) ; `s`, facultatif : le prix au plus | « notion fermée » (un lieu sans `hater`, une rivale), « organisme mort », « invalide » (rien à hâter là, `s` qui n'est pas un entier positif), « hors de portée » (une plaie qu'aucune de ses cellules ne touche), « trésor vide » (moins de 1 S affiché) | `hate` |
| `{ type: 'viser', org, x, y }` (commande de scène, `scenes.js`) | la cible unique du joueur scripté du prototype, qui remplace la précédente ; x < 0 : plus de cible ; elle n'est pas retirée quand le corps l'atteint | « notion fermée » (visee), « coordonnées invalides » (ni le mur ni la portée ne sont refusés) | — |

## 5. Les événements

Ils s'ajoutent à `monde.evenements`, que la logique ne vide jamais (l'interface les consomme ; `restaurer` repart d'une
liste vide). Chacun porte `tic` et `type`.

| Type | Champs | Quand |
|---|---|---|
| `gisementAtteint` | numero, k, x, y, org | une fois par gisement : la première seconde où une cellule d'un organisme est posée dessus (org : le plus petit identifiant présent) |
| `gisementEpuise` | numero, k, x, y | une fois par gisement : la première seconde où son reste est nul |
| `hate` | org (1), sorte (0 un verrou, 1 une épingle qui se pose, 2 la Poussée, 3 la Lame ou la parade, 9 une plaie), tics (ôtés), prix (S, comme l'écran l'a dit) | le joueur a hâté un compte à rebours (§ 3.34) |
| `lysat` | gisement (numéro du monde), k | une fois par colonie : vidée (N < 1e-6), elle devient un lysat stérile, son reste au brûlé (§ 3.16) |
| `gisementRevele` | gisement, org | une fois par gisement et par organisme : une cellule du gisement est révélée à l'organisme (naissance à 12 cellules au plus, § 3.8 ; dès le chargement pour les cellules de départ), ou le gisement est posé sur une cellule déjà révélée |
| `intentionAtteinte` | org, epingle, x, y | une cellule de l'organisme occupe la cible de l'épingle (vérifié à l'appel, à la pose d'une épingle en fin de verrou, puis une fois par seconde) ; son jeton est libre au même tic |
| `epingleUsee` | org, epingle, x, y | sprint S1 : une épingle sans progrès depuis `usure` tics est retirée, son jeton libre au même tic, sans verrou (§ 3.10, le service relatif) |
| `morsureUsee` | org, epingle, x, y | sprint S1 (décision 154 e) : une Morsure du joueur sans progrès depuis `usureMorsure` tics tombe, son jeton libre au même tic, sans verrou (§ 3.10) |
| `relie` | org, epingle, x, y, x2, y2, milieu, cellules, tenu = 1 | sprint S1 (décisions 158 d et 164 f) : le passage d'un Relier est au corps en entier, ouvert ; son épingle et son jeton restent et le tiennent jusqu'à [Lever] ; publié de nouveau après un passage refait (§ 3.10) |
| `relierTombe` | org, epingle, x, y, x2, y2, milieu, cellules, cause | sprint S1 (décision 158 d) : le passage d'un Relier s'est refermé, ou ne se refait qu'à plus de 20 cellules (`cellules`) ; cause : CAUSES_RELIER ; l'épingle part, son jeton est libre (§ 3.10) |
| `odeurSuivie` | org (1), epingle, gisement, x, y | sprint S1 (décision 161 k) : l'Appel du joueur posé sur une odeur, ou la fin d'une Route (T2b-1b), suit le flocon révélé ; (x, y) sa nouvelle cible ; epingle 0 : une cible qui attend la fin de son verrou (§ 3.10) |
| `rupture` | org (1), cellule, cause | sprint S1 (§ 2.16, lot S1-1c ; rupture.js) : au tic même, la mort d'une cellule du joueur sépare un morceau vivant de ses cœurs ; cause (CAUSES_RUPTURE) : 1 atrophie, 2 coupe du joueur, 3 coupe d'une rivale, 4 prélèvement, 5 Morsure, 6 mort d'un cœur (aussi au relais, sans séparation), 0 une autre mort. Lue par l'écran seul ; `delie` suit au calcul des corps |
| `coupe` | org, cellules, x0, y0, x1, y1, partiel | après chaque commande `couper` valide (cellules : le nombre de cellules tuées, 0 compris ; partiel : 1 si un cœur a arrêté la coupe, § 4, 0 sinon) |
| `coeurRepu` | org, coeur, k | le cœur devient repu du nutriment k (§ 3.9) ; coeur : son rang dans les cœurs de l'organisme (0 : le cœur de départ) |
| `coeurAffame` | org, coeur, cible | au premier pas d'un épisode de faim du cœur (rang dans coeurs[]) ; cible : la cellule du corps visée (§ 3.9, migration de faim) ; sous `coeurFixe`, au pouls où la faim atteint 3, cible −1 |
| `coeurDeplace` | org, coeur, vers, cause = 'faim' ou 'refuge' ; org, coeur, de, vers, cause = 'morceau' | 'faim' : à chaque pas de la migration de faim (vers : la nouvelle cellule du cœur ; la cellule de départ se lit dans l'état d'avant) ; 'refuge' : le cœur quitte sa cellule qui meurt de maigreur pour sa voisine la plus épaisse (§ 3.9) ; 'morceau' : un corps séparé sans coupe, le cœur passe dans le plus grand morceau (coeurMorceau = 1, § 3.9) |
| `coeurPerdu` | org, coeur, cellule | la cellule du cœur meurt : son trésor tombe au sol, il quitte coeurs[] et ne renaît jamais (§ 3.9) ; coeur : son rang avant sa mort |
| `delie` | org, corps, cellules | un corps (composante connexe, étiquette `corps`) se retrouve sans cœur au calcul des corps (§ 3.9) ; cellules : sa taille |
| `coeurProvisoire` | org, coeur, cellule | un corps délié depuis 180 tics, qui a son droit (né à 30 cellules ou plus, encore 15) et touchant un gisement non vide reçoit un cœur provisoire (§ 3.9) ; coeur : son rang dans coeurs[] |
| `coeurFondu` | org, coeur, recoit | un cœur provisoire dont le corps rejoint celui d'un autre cœur fond dans celui-ci (rangs avant le départ du cœur fondu, § 3.9) |
| `refus` | commande, org, raison, code, epingle ; pour une Route, rang (1 à 4 : le jalon refusé ; 0 sinon) ; pour un Relier, cause et cellules | une commande invalide, d'une notion fermée ou inconnue (§ 4) |
| `siteNe` | org, site, typeStructure | J3 (lot E4) : un site d'organe naît sur une piste suivie depuis 300 tics (typeStructure : indice du type de structure ; § 3.21) |
| `siteMur` | org, site, cartes | le site atteint la maturité 10 (cartes : c1 + 8·c2 + 64·c3, codes des vocations, 0 sans carte) |
| `voeu` | org, site, vocation | après un `vouer` accepté (vocation : son code) |
| `organeActif` | org, site, vocation | la part construite du site voué atteint 80 % |
| `organeEtiole` | org, site, vocation | le score de sa vocation est resté 5 pouls de suite sous 0,3 ; l'organe est étiolé pour de bon |
| `sphincter` | org, site, ferme | après une bascule acceptée (`fermer` : 1, `ouvrir` : 0) |
| `trocPropose` | org, rivale (toutes deux la rivale qui propose), k1, x, k2, y, fin | J3 (lot R6, code 42) : une rivale propose un Troc au joueur (§ 3.26) ; ouvert jusqu'au tic fin − 1 |
| `troc` | org (1), rivale, k1, x, k2, y, humeur | J3 (lot R6, code 43) : un Troc accepté (du joueur ou par `accepter`) ; k1, x : ce que le joueur donne ; humeur : le gain d'Humeur fait |
| `tribut` | org (1), rivale, k1, x, humeur | J3 (lot R7, code 44) : un Tribut du joueur (§ 3.27) ; humeur : le gain d'Humeur fait |
| `pacte` | org (1), rivale, fin | J3 (lot R7, code 45) : un Pacte signé, jusqu'au tic fin − 1 (§ 3.27) |
| `pacteRompu` | org (1), rivale | J3 (lot R7, code 46) : une Morsure ou une coupe du joueur rompt le Pacte (§ 3.27) |
| `fusion` | org (1), rivale, cellules, tresor ([S, P, …] ajouté au cœur du joueur) | J3 (lot R8, code 47) : Fusionner accepté (§ 3.28) ; la rivale sort sans `organismeMort` |
| `organismeMort` | org | une fois : la première seconde où l'organisme n'a plus aucune cellule |
| `debordement` | debordement (`stock`), org, k | la correction du transport trouve un contenu attendu négatif (Ma < 0, § 3.3) : les stocks de l'organisme sont mis à zéro, L2 et l'écart reçoivent Ma |

## 6. Les comptes de matière

Pour chaque nutriment k, `matiere(monde, k)` = Σ des comptes + `monde.brule[k]` − `monde.apporte[k]` ne change jamais
(`tests/matiere.test.mjs` l'exige à 10⁻¹² près en relatif, à chaque tic ; écart mesuré au plus 2,6·10⁻¹⁵). Les comptes :

| Compte | Ce qu'il contient |
|---|---|
| `sol` | la réserve du sol sur toute la maille : gisements et détritus |
| `mobile` | Σ (`capacite`·m + `capaciteVeine`·vol)·`facteurC`·φ sur les cellules des organismes |
| `provisions` | Σ des réserves locales |
| `chantiers` | Σ des chantiers |
| `tissus` | `composition` × Σ des biomasses |
| `tresors` | Σ des trésors des cœurs de tous les organismes (`coeurs[c].tresor`), et le reste des Poussées en cours |
| `sorti` | `monde.etatJ2.sorti[k]`, la matière sortie du monde par le scalpel (cahier du jalon 2, § 3.10.10 et § 3.10.11 ; prélèvement du Détour, observateur.js) : `sortirCellule` (corps.js), comme le prélèvement de l'observateur, y verse toute la matière d'une cellule prélevée (tissu, stock mobile, réserve, chantiers ; une cellule de la zone qui porte un cœur de l'organisme visé n'est pas prélevée, décision 87 a), la compte aux Pertes de l'organisme (`cumul.pertes`, ligne L4 ; `pertesDelie` pour un corps délié) et la retire sans recyclage ni sol ; la matière y entre et n'en ressort pas. Le compte est déclaré une seule fois (corps.js) |

Toute règle déplace la matière en forme de flux : chaque transfert est retiré d'un compte et ajouté à un autre, et un
transfert qui sort d'une réserve, d'un chantier ou du sol est borné par son contenu. Le stock mobile, que le solveur
recalcule, est rendu exact par la correction par corps (§ 3.3), et ses sorties ensemble ne dépassent jamais ce qu'il
contient (§ 3.3) : aucun compte ne reçoit une quantité négative de ce qui brûle, et le brûlé ne décroît jamais (sauf le cas
Ma < 0 de la correction, qu'un état au stock mobile négatif est seul à produire). Un stock n'est jamais « rogné » à zéro : une
concentration à peine négative est lue comme zéro par les règles, et la diffusion la comble.

| Transfert | De → vers | § |
|---|---|---|
| absorption | sol → réserve | 3.3 |
| échange avec la réserve, pompe | stock mobile ↔ réserve | 3.3 |
| épaississement, appétit de pointe, chantier inutile | stock mobile ↔ chantier | 3.3 |
| construction (épaississement, cellule neuve) | chantier → tissu | 3.3, 3.6 |
| résorption (part recyclée), autodigestion (nutriments qui ne manquent pas) | tissu → réserve | 3.5 |
| prélèvement d'un cœur | stock mobile → trésor du cœur ; au-delà de son plafond, → réserves de son Lobe gras (au prorata de la place libre, puis de la capacité : rien ne brûle) | 3.3, 3.9 |
| cœur tué | trésor du cœur → sol de sa cellule (détritus, pertes L7) | 3.9 |
| rendu du trésor (`rendreTresor` = 1) | trésor d'un cœur affamé → stock mobile de sa cellule | 3.9 |
| fonte d'un cœur provisoire | trésor du provisoire → trésor du cœur qui le reçoit, jusqu'à son plafond ; l'excédent → réserves de son Lobe gras, puis brûlé (pertes L6) | 3.9 |
| mort entourée | toute la matière de la morte (moins la part brûlée du tissu) → réserves des voisines | 3.7 |
| mort seule, coupe | toute la matière de la cellule → sol (détritus) | 3.7 |
| partage au bourgeon | stock mobile de la mère → stock mobile de la neuve | 3.6 |

Seuls brûlent (`monde.brule[k]`) : l'entretien du tissu et des veines, la part de la pompe (`coutPompe`), la part non
recyclée du tissu qui se résorbe ou d'une cellule qui meurt entourée, l'autodigestion du nutriment qui manque, le
périssable et ce que `depenser` débite (le trésor ne brûle jamais son trop-plein : il va au Lobe gras, § 3.9). Le corps de départ et les gisements posés avant le
premier tic font partie du total initial ; ce que le lieu ajoute ensuite passe par `monde.apporte[k]`.

## 7. Les paramètres

Valeurs par défaut de `org.P` (`parametres.js`) : à un nutriment, celles de la version finale du prototype
« morphologie ». `parametres(surcharges, K)` les remplace par des surcharges (pour un paramètre par nutriment : un nombre
pour tous les nutriments, ou un tableau de K nombres) ; un nom inconnu ou une valeur invalide lève une exception (c'est
une erreur de programmation, pas une commande). Contraintes : de 1 à 4 nutriments, `mu` multiple de 1/8 entre 0 et 3,
`pasFaim` = 60 ou 30, `departExtrapole`, `coeurMorceau`, `delieGele`, `preconditionneur`, `retenueLobe` et
`rendreTresor` = 0 ou 1, au moins un nutriment
dans la composition du tissu. Paramètres du monde (`creerMonde`) : `dt` (0,1 s), `nutriments` (K, 1 ; un entier de 1 à
4, sinon `RangeError`, comme `parametres`), `graine` (1), `bruitLongueur` (0), `notions` (null : toutes, § 4). La colonne
« Réglage » nomme le réglage de la commande `regler` qui change le paramètre (§ 4) ; les autres ne se règlent pas en partie.

Ce tableau est écrit par `node tools/modele.mjs --ecrire` à partir de `parametres.js` et de `regles.js` ;
`tests/modele.test.mjs` vérifie qu'il est à jour.

<!-- parametres:debut -->
| Paramètre | Valeur | Unité | Effet | Réglage (`regler`) |
|---|---|---|---|---|
| `absorption` | 0,3 | matière/s | absorption par une cellule posée sur un sol riche, réserve vide (diminue quand la réserve approche la richesse du sol) | non |
| `tauRemplissage` | 20 | s | temps de remplissage passif de la réserve quand les veines sont plus riches qu'elle | non |
| `tauRestitution` | 4 | s | temps de restitution de la réserve quand les veines sont plus pauvres qu'elle | non |
| `D0` | 1 | conductance | conductance d'une arête neuve (capillaire) | non |
| `Dmin` | 0,05 | conductance | conductance plancher d'une arête sans flux | non |
| `Dmax` | 3600 | conductance | conductance plafond (au-dessus de Dmin) | non |
| `Qh` | 9 | matière/s | flux de demi-saturation de la veine | non |
| `mu` | 1,25 | - | exposant de renforcement (multiple de 1/8 entre 0 et 3) : au-dessus de 1, les troncs gagnent sur les capillaires | non |
| `tauMonte` | 2 | s | temps de croissance d'une veine | non |
| `tauDescend` | 4 | s | temps de décroissance d'une veine sans empreinte (court : les veines parallèles se résorbent en un tronc) | non |
| `tauMarquage` | 60 | s | temps de marquage : une veine doit servir longtemps pour être marquée | non |
| `tauOubli` | 150 | s | temps d'oubli de l'empreinte | non |
| `kEmpreinte` | 8 | - | une empreinte pleine ralentit la décroissance de la veine d'un facteur 1 + kEmpreinte | non |
| `Dempreinte` | 150 | conductance | conductance de demi-marquage | non |
| `pEmpreinte` | 0,6 | biomasse | l'empreinte protège le tissu : biomasse visée au moins pEmpreinte × empreinte (le tracé d'un ancien tronc survit un temps ; 0 : règle éteinte) | non |
| `mNeuve` | 0,5 | biomasse | biomasse d'une cellule neuve (son prix : composition × mNeuve) | non |
| `tauTissu` | 10 | s | temps d'ajustement du tissu vers sa biomasse visée | non |
| `tauFluxNet` | 6 | s | lissage du flux net : l'usage du tissu est le flux net, pas le va-et-vient du pouls | non |
| `usage0` | 0,05 | matière/s | usage (flux net) en dessous duquel le tissu n'est pas entretenu | non |
| `usageDemi` | 0,1 | matière/s | usage de demi-saturation de la biomasse visée | non |
| `kGaine` | 0,3 | - | gaine : la voisine d'un tronc est entretenue comme si elle portait kGaine × (usage du tronc − qGaine) | non |
| `qGaine` | 0,1 | matière/s | usage d'une voisine au-dessus duquel la gaine joue | non |
| `pVeine` | 0,6 | biomasse | biomasse visée maximale que donne la protection par une grosse veine | non |
| `Dprotege` | 25 | conductance | une veine plus épaisse que Dprotege protège sa cellule même sans flux net | non |
| `DprotegeDemi` | 90 | conductance | excès de conductance de demi-protection | non |
| `mNourrie` | 0,8 | biomasse | le tissu posé sur un gisement est entretenu au moins à ce niveau | non |
| `mMort` | 0,08 | biomasse | seuil de mort d'une cellule | non |
| `recyclage` | 0,6 | - | part de la matière du tissu rendue (à la réserve) quand il se résorbe ou qu'une cellule meurt entourée ; le reste brûle | non |
| `sFaim` | 0,3 | - | satisfaction en dessous de laquelle la cellule se digère | non |
| `kFaim` | 0,02 | 1/s | vitesse d'autodigestion à jeun complet | non |
| `gPointe` | 2 | conductance | appétit d'une pointe dirigée servie | non |
| `phiPointe` | 0,25 | concentration | une pointe dirigée ne puise qu'au-dessus de cette concentration | non |
| `largeur0` | 0,5 | note | largeur de sélection du front des pointes dirigées (à richesse nulle) | non |
| `largeur1` | 2 | note | élargissement du front par unité de concentration moyenne (riche : front large) | non |
| `gExploratrice` | 0,3 | conductance | appétit d'une pointe exploratrice | `curiosite` |
| `phiExploratrice` | 0,4 | concentration | une exploratrice ne puise qu'au-dessus de ce niveau (surplus) | `curiosite` |
| `bloc` | 16 | cellules | une seule exploratrice par bloc de bloc × bloc cellules (inhibition latérale) | `curiosite` |
| `mucusBloquant` | 0,5 | - | une pointe n'entre pas dans le mucus plus frais que ce niveau (sauf attrait, gisement ou odeur) | non |
| `wNourriture` | 3 | note | prime d'une cellule libre posée sur un gisement révélé à l'organisme et non vide | non |
| `wOdeur` | 2 | note | poids de l'odeur des gisements | non |
| `wMucus` | 2 | note | pénalité du mucus (mémoire externe des lieux déjà parcourus) | non |
| `wBruit` | 1 | note | poids du bruit fixe (retiré à chaque époque) | non |
| `wInertie` | 2 | note | prime à la direction de naissance de la cellule : + wInertie dans cette direction, + wInertie / 2 à 45°, − wInertie à 135° et au-delà | non |
| `capContinu` | 0 | - | 1 : cap continu (cahier du jalon 1, § 7.4, tâche 7) : chaque cellule porte un cap entier de norme 256 et un écart entier ; à chaque note, le cap tourne d'un quart vers la direction des meilleures voisines, et la pointe retient, parmi les voisines devant le cap, celle qui garde l'écart au trait le plus petit (la note départage), sans inertie ; 0 : la meilleure note, avec l'inertie | non |
| `wJeune` | 3 | note | prime à la jeunesse dans l'élection de l'exploratrice d'un bloc : le pseudopode qui avance garde le rôle (0 : règle éteinte) | non |
| `ageJeune` | 200 | tics | âge auquel la prime à la jeunesse s'annule | non |
| `epoqueBruit` | 1200 | tics | le bruit d'exploration est retiré toutes les epoqueBruit tics | non |
| `periodePouls` | 60 | tics | tics entre deux battements du cœur | non |
| `refractaire` | 30 | tics | période réfractaire d'une cellule | non |
| `vitesseOnde` | 1 | cellules/tic | couches de cellules franchies par l'onde à chaque tic | non |
| `pompe` | 0,15 | 1/s | systole : part de sa réserve qu'une masse injecte dans les veines par seconde au pic de l'onde (force du pouls : stable = arbres, fort = boucles) | `cran` |
| `aspiration` | 1 | 1/s | diastole : la masse aspire les veines vers sa réserve (conductance par unité de capacité, au creux de l'onde) | `cran` |
| `mPompe0` | 0,4 | biomasse | seules les masses pompent : facteur 0 sous mPompe0 | non |
| `mPompe1` | 0,8 | biomasse | … et 1 au-dessus de mPompe1 | non |
| `coutPompe` | 0,03 | - | part de la matière pompée qui brûle (prix du pouls) | non |
| `modulationCoeur` | 0,5 | - | modulation du prélèvement du cœur par le battement (collecte / relâche) | `cran` |
| `tauBarycentre` | 20 | s | lissage du barycentre de l'absorption de nourriture (cible de la migration de faim) | non |
| `coeurMorceau` | 1 | - | 1 (par défaut : arbitrage 1 du directeur sur le rapport de correction du corps) : un corps qui se sépare sans coupe du joueur ni de rivale depuis le dernier calcul des corps (morts de maigreur, fonte, refuge) garde son cœur dans le morceau le plus grand en cellules (départage par masse, puis par plus petite cellule), sur sa cellule aux plus grosses veines ; l'autre morceau devient délié (annoncé : coeurDeplace, cause « morceau ») ; une coupe garde la règle écrite (le cœur reste dans son morceau, même petit) ; 0 : un cœur vivant ne change jamais de corps (la règle écrite pour toute séparation) | non |
| `delieGele` | 1 | - | 1 (règle du jeu, cahier du jalon 1, § 7.3, tâche 2) : les pointes d'un corps délié (sans cœur, tDelie ≥ 0) sont gelées, il ne pousse pas ; 0 : elles poussent comme les autres (option des essais seulement : l'exploration sans cible d'emergence.test.mjs juge le réseau du prototype, qui n'a pas de délié ; arbitrage 2 du directeur sur la correction 5 du lot A) | non |
| `faimCoeur` | 0,05 | concentration | à chaque fin de pouls, la faim d'un cœur augmente de 1 si le surplus de sucre de sa cellule (phi − phiCoeur) est sous ce seuil, et revient à 0 sinon ; à 3 pouls de faim, il migre vers l'absorption (migration de faim) | non |
| `tauRevenu` | 10 | s | lissage du revenu (prélèvement du cœur par seconde) | non |
| `retenueLobe` | 1 | - | 1 (par défaut : arbitrage 5 du lot 0a, J1-27) : une cellule du Lobe gras ne rend rien de sa réserve tant que le trésor de son cœur est à 0,9 de son plafond ou plus, sauf en famine (satisfaction sous sFaim) (repli « repu ») ; 0 : éteint | non |
| `rendreTresor` | 0 | - | 1 : après 3 pouls de faim, le cœur rend au stock de sa cellule au plus prelevement × (phiCoeur − phi)⁺ par seconde de son trésor (repli « mort avec un trésor ») ; 0 : éteint | non |
| `pasFaim` | 60 | tics | un pas de migration de faim tous les pasFaim tics : 60, un pas par pouls (tic ≡ 59 mod 60) ; 30, deux (tics ≡ 29 et ≡ 59 mod 60 : repli « cœur relié ») | non |
| `porteeIntention` | 60 | cellules | portée de l'attrait d'une intention (décroît avec la distance géodésique) | non |
| `rayonCoupe` | 1,5 | cellules | une coupe détruit les cellules à moins de cette distance du segment | non |
| `tolerance` | 0,001 | - | tolérance du gradient conjugué, rapportée au résidu des concentrations d'avant le pas (ce qui change en un tic) : divisée par 10, les indicateurs bougent de moins de 5 % (tools/convergence.mjs ; à 1e-2, la résorption du cordon avance de 81 à 76 s avec le DIC) | non |
| `iterationsMax` | 200 | - | itérations du gradient conjugué au plus (un garde-fou : le modèle exige un solveur convergé) | non |
| `departExtrapole` | 1 | - | 1 : le gradient conjugué part de phi + la variation de sa solution au tic précédent (moins d'itérations) ; 0 : de phi | non |
| `preconditionneur` | 1 | - | 1 : Cholesky incomplet sans remplissage, sur la diagonale (DIC), cellules dans l'ordre de la maille : 3 à 4 fois moins d'itérations que Jacobi, à critère d'arrêt égal ; 0 : Jacobi (la diagonale) | non |

Par nutriment (un tableau de longueur K ; valeur du sucre, nutriment 0 ; valeur des autres nutriments) :

| Paramètre | Sucre ; autres | Unité | Effet | Réglage (`regler`) |
|---|---|---|---|---|
| `capacite` | 0,2 ; 0,2 | matière/(biomasse·concentration) | stock mobile par unité de biomasse et par unité de concentration | non |
| `capaciteVeine` | 0,05 ; 0,05 | matière/(volume·concentration) | stock mobile par unité de volume de veine (Σ L·√D / 2) : les troncs contiennent du nutriment | non |
| `capaciteReserve` | 1 ; 1 | matière/(biomasse·concentration) | capacité de la réserve locale par unité de biomasse | non |
| `demiSaturation` | 0,2 ; 0,2 | concentration | demi-saturation de la consommation (Michaelis-Menten linéarisé) | non |
| `entretien` | 0,01 ; 0 | matière/(biomasse·s) | entretien du tissu : brûle ce nutriment (0 : le nutriment n'entretient pas) | `curiosite` |
| `entretienVeine` | 0,001 ; 0 | matière/(volume·s) | entretien des veines (× volume de veine) | non |
| `composition` | 1,5 ; 0 | matière/biomasse | matière de ce nutriment dans une unité de biomasse du tissu ordinaire (construire en exige toutes les parts ; J3-02, Divergence D-1 : [1,5 ; 0], le P n'est que dans les organes et la cuirasse, COMPOSITIONS) | non |
| `prelevement` | 8 ; 8 | conductance | appétit du cœur (gCoeur) : il prend prelevement × (1 + modulationCoeur × onde du pouls sur sa cellule) × (phi − phiCoeur) par seconde, chaque nutriment pour lui-même, sauf quand il est repu de ce nutriment ; son trésor se remplit jusqu'au plafond de l'acte, le reste va aux réserves de son Lobe gras | non |
| `phiCoeur` | 0,6 ; 0,6 | concentration | le cœur ne prend que le surplus au-dessus de cette concentration | non |
| `perte` | 0 ; 0,0174 | 1/s | périssable : part du stock mobile, de la réserve, du chantier et du trésor qui périt par seconde, jamais du tissu (J3-01 : 0 pour S, 0,0174 pour P, soit 9,9 % par pouls de 60 tics ; 0 pour M, k = 2 : PERTE_PAR_K) | non |
| `poidsFlux` | 1 ; 1 | - | poids du flux de ce nutriment dans le flux qui fait grossir les veines et dans l'usage du tissu | non |

Options des règles (communes à tous les organismes, `installerRegles(monde, options)`, gardées dans `monde.etat.regles`) :

| Option | Valeur |
|---|---|
| `richesseDetritus` | 1 |
| `effacementMucus` | 0,995 |
<!-- parametres:fin -->

## 8. Les scènes de référence (`scenes.js`)

- `sceneReference({ graine = 7, bruitLongueur = 0, notions = null, grains = GRAINS9 })` : la partie de référence du
  prototype. Boîte ronde de rayon 42 dans une maille de 120 × 90, 9 grains de sucre (`grains`, `GRAINS9` par défaut :
  richesse 1,5, odorat 6 ; `tools/anisotropie.mjs --tourner` y passe les grains tournés autour du départ (60, 45) de
  θ = graine × 137,507 764°, la mesure de J1-06 : arbitrage 1 du directeur sur le lot 0b), corps de départ de 13 cellules (disque de rayon 2,
  m = 1, φ = 1,2, réserve au niveau ψ = 1) avec le cœur au centre, commande de scène `viser`. `creerJoueurPrototype` : toutes
  les 2 s (tic de reste 1 modulo 20), si sa cible est atteinte (une cellule sur le centre du grain), épuisée ou absente,
  le joueur vise le grain non touché le plus proche d'une cellule du corps.
- `sceneDeuxOrganismes` : la même boîte et les mêmes grains, un organisme à l'ouest, l'autre à l'est, chacun avec un
  joueur scripté à intentions (`creerJoueurIntentions` : il appelle le gisement libre le plus proche quand il n'a plus
  d'intention, et la rappelle si le gisement s'épuise ou si un autre organisme en occupe le centre).
- `sceneDeuxNutriments` : maille de 140 × 70, 4 gisements de sucre à l'ouest, 4 du second nutriment à l'est
  (`GISEMENTS2`), corps de départ de 29 cellules sur un gisement de sucre ; le tissu contient les deux nutriments
  (`composition` 1,5 et 0,5), seul le sucre l'entretient ; le joueur scripté va d'abord chercher le nutriment qu'il n'a
  jamais extrait, puis celui qui lui manque le plus.
- `semer(monde, org, cx, cy, r, { phi, m, psi })`, le corps de départ de ces scènes : un disque de rayon r, rogné à la
  maille (ni mur ni cellule déjà prise), cœur au centre ; le centre doit être une cellule libre de la maille, r un
  entier positif ou nul et m un nombre fini positif ou nul, sinon une erreur est levée et rien n'est semé.
- `sceneDisqueNourri({ graine, cellules = 200, phi = 0,8, acte = 1, nutriments = 1, bruitLongueur = 0,15 })` : la scène de J1-27 (cahier du jalon 1, § 2.2) ; elle dépend de la graine par les longueurs des arêtes (0,15 par défaut, arbitrage 6 du directeur sur le lot 0a : J1-27 se juge sur cinq parties distinctes) ; `nutriments` (1 par défaut ; 2 : le disque est aussi nourri en P, même gisement inépuisable, mêmes réserves ; lot C3 du J3, J3-08 point 3 b).
  Maille de 26 × 26 ; les 200 cellules les plus proches du centre (distance au carré, puis indice) forment le corps
  (m = 1, φ = 0,8, réserve au niveau ψ = 0,8), toutes les autres sont des murs ; un gisement de sucre inépuisable
  (10 000, richesse φ) couvre le disque ; le cœur est au centre ; acte I (plafond 60).
- `sceneColonie({ graine, K = 2, cran = 2, delta = 6, N0 = 120, organisme = true })` : la scène de J3-05 et J3-06 (jalon 3, lot C2) : maille de 32 × 16, acte II, un disque de rayon 3 en (8, 8) sur un gisement de S inépuisable, un pont de x = 12 à 19 sur y = 8 et les `delta` cellules d'une colonie de P (K_col 120, taux1000 150, N0 à parts égales) les plus proches du pont ; tout le reste est mur ; la Retenue de l'organisme sur la colonie est `cran`. Le Delta n'est pas demandé aux structures (lot C2, rapport).
  Une partie la joue par `creerPartie({ scene: 'colonie', cran, delta })` (src/jeu/partie.js ; cran 2 et delta 6 par
  défaut ; acte II) : la trame de l'acte II (champs 36 à 38, J3-19) y est écrite.
- `sceneCordon({ deuxGisements })` : l'expérience 1a du prototype, une bande de tissu de 11 × 52 cellules entre un
  gisement inépuisable et le cœur fixe, sans exploratrice ; avec `deuxGisements`, un second gisement sous le cœur.
- `sceneBarre({ graine })` : la scène `barre` de J1-09 (cahier du jalon 1, § 2.2 et § 2.3). Maille de 60 × 20, toute en
  murs sauf une barre de 40 × 5 (x de 10 à 49, y de 8 à 12) que remplit la goutte de 200 cellules (cellules de départ du
  § 4.3 : m = 0,6, φ = 0,5, réserve 0,5·capR·m, ne0 = −(i mod 4)) ; cœur en (12, 10), trésor 0 ; aucun gisement ; la
  notion « coupe » seule ouverte ; acte I. Les coupes passent par le journal : coupe A de (44, 8) à (44, 12), 20 cellules
  sans cœur ; coupe B de (22, 8) à (22, 12), 55 cellules avec le cœur et 130 sans. Le Fragment est la composante du corps
  sans cœur ni relais (`structures/tissus.js`, docs/v2/structures.md, § 5) : après la coupe B, c'est le morceau de 130
  (`tests/fragment.test.mjs`, annoncé au tic 151 sur les graines 1 à 5).

## 9. Écarts au prototype « morphologie »

Le portage garde les règles et les valeurs par défaut de la version finale du prototype. Il s'en écarte ici :

1. **Un schéma qui ne diverge pas.** Le contenu mobile devient C·φ*⁺, puis une seule correction par organisme rend le
   total exact (§ 3.3). Le prototype rend le résidu à chaque cellule (φ + r·dt / C), ce qui amplifie l'erreur d'une
   résolution inachevée d'un facteur de l'ordre de dt·g / C, et compte la matière créée à part (`aRogne`).
2. **Les termes bornés.** Le puits du cœur est retiré du système quand la solution passe sous `phiCoeur`, et un
   chantier ou une réserve qui rendraient plus qu'ils ne contiennent sont remplacés par ce qu'ils peuvent donner, puis le
   système est résolu de nouveau (§ 3.3). Le prototype garde le puits, qui devient une source payée par son compteur du
   cœur (`liv` < 0), et rogne le chantier et la réserve à zéro en comptant la matière créée à part (`aRogne`).
3. **Un solveur convergé.** Arrêt rapporté au résidu des concentrations d'avant le pas, et non à b (dominé par
   C / dt·φ, il laissait une bonne part du changement d'un tic) ; préconditionneur DIC dans l'ordre de la maille au lieu
   de Jacobi. À sa tolérance par défaut, le prototype n'est pas convergé : les comparaisons se font contre lui lancé à
   10⁻⁵.
4. **Les détritus.** Une cellule qui meurt seule ou qui est coupée laisse toute sa matière au sol ; le prototype la perd.
5. **La construction par chantiers**, un par nutriment (loi du minimum) ; un chantier devenu inutile retourne au stock
   mobile (le prototype le garde). À un nutriment, l'épaississement va à la même vitesse.
6. **Le trésor.** Le prélèvement du cœur entre au trésor, plafonné par l'acte du lieu, et le trop-plein va aux
   réserves du Lobe gras, dont la capacité est doublée ; le cœur repu cesse de prélever (§ 3.9, cahier du jalon 1).
   Le prototype le compte à part (`aCoeur`). Le prélèvement n'est jamais négatif.
7. **Le départ extrapolé** ne prend la variation que d'une cellule qui avait une solution au tic précédent ; le
   prototype la calcule sur la solution laissée par l'occupante précédente de la case. Seul le point de départ du
   solveur change.
8. **Plusieurs nutriments** : le barycentre de l'absorption les somme tous ; la faim du cœur lit le sucre ; chaque cœur
   prélève chaque nutriment pour lui-même, avec son plafond (§ 3.9).
9. **Plusieurs organismes** : étapes en ordre tournant ; une cellule d'un autre organisme est un obstacle, et ferme
   comme un mur les diagonales dont elle est un coin (deux corps ne se croisent pas par les coins) ; une cellule
   disputée va au premier servi. Deux corps au contact ne s'échangent jamais de cellule (`tests/organismes.test.mjs`).
10. **Le front du pouls** est relu dans `tFeu` à chaque tic (le prototype garde une liste) : même onde, rien de caché.
11. **L'ordre des sommes** suit l'ordre de la maille et des organismes : au bit près, les deux modèles divergent vite
    (dynamique chaotique) ; la parité se mesure en moyenne, minimum et maximum sur plusieurs graines.
12. **Les murs en diagonale** ferment les pas par les coins ; le prototype laisse passer le transport et la croissance.
13. **Les cœurs du jalon 1** (§ 3.9) : plusieurs cœurs par organisme (`coeurs[]`), chacun avec son battement ; la
    migration de faim remplace le cœur affamé du prototype (`coeurMobile`, retiré) ; un corps sans cœur est délié
    (pointes gelées, aucun appétit du pouls) et peut recevoir un cœur provisoire ; un cœur tué met son trésor au sol et ne
    renaît jamais ; un corps séparé sans coupe garde son cœur dans le plus grand morceau, une coupe le laisse dans son morceau
    (`coeurMorceau` = 1 ; arbitrage 1 du directeur sur le rapport de correction du corps). Le prototype n'a qu'un cœur, ni corps délié ni cœur provisoire.

Non portées : les options d'optimisation de la version finale (`demiVeines`, veines adaptées un tic sur deux ; `f32`,
solveur en simple précision), éteintes dans le prototype : elles changent une règle ou la précision. La pompe, un essai
dans les premières versions du prototype, est portée telle quelle (`pompe` 0,15) ; sa part brûlée est comptée
(`cumul.pompe`).

## 10. Les noms du prototype et ceux du portage

Champs : `alive` → `proprio` (≠ 0) ; `list`, `n` → `org.liste`, `org.n` ; `wall` → `mur` ; `food`, `foodP` →
`reserve[k]`, `richesse[k]` ; `slime` → `mucus` ; `res` → `provision[k]` ; `G` → `chantier[k]` ; `mC` → `cible` ;
`use` → `usage` ; `imp` → `empreinte` ; `Qm` → `Qm[k]` ; `ne0` → `ne` ; `pref` → `org.attrait` ; `phiS`, `dphi` →
`solution[k]`, `variation[k]` ; `coeur` → `org.etat.coeurs[0].cellule` (et `tissu` = 1) ; `bx`, `by`, `bw` → `org.etat.baryX`,
`baryY`, `baryPoids` ; `uP`, `sup`, `dmx`, `imx` → `monde.travail.usageAvant`, `sup`, `dmx`, `imx` ; `phi`, `m`, `vol`,
`sat`, `front`, `score`, `bdir`, `dirige`, `dir`, `tFeu`, `D`, `Q` gardent leur nom. Le bruit et les blocs se calculent
à la demande (`bruitPointe`, `blocDe`).

Compteurs : `aExt` → `cumul.extrait` ; `aBrule` → `cumul.entretien` (et `cumul.pompe`) ; `aPerte` → `cumul.pertes` et
`cumul.faim` ; `aRecycle` → `cumul.recycle` ; `aCoeur` → `cumul.coeur` (et le trésor) ; `livre` →
`etat.prelevement[k]` ; `tips`, `tipsX` → `etat.pointes`, `etat.exploratrices` ; `its` → `etat.iterations` ; `born`,
`dead` → `etat.nees`, `etat.mortes`.

Paramètres : `cap` → `capacite`, `capV` → `capaciteVeine`, `K` → `demiSaturation`, `u0` → `entretien`, `u1` →
`entretienVeine`, `ext` → `absorption`, `tauUp` → `tauMonte`, `tauDown` → `tauDescend`, `tauImp` → `tauMarquage`,
`kImp` → `kEmpreinte`, `Dimp` → `Dempreinte`, `pI` → `pEmpreinte`, `eM` → `composition`, `m0` → `mNeuve`, `tauM` →
`tauTissu`, `tauQ` → `tauFluxNet`, `use0` → `usage0`, `useH` → `usageDemi`, `pV` → `pVeine`, `Dprot` → `Dprotege`,
`DprotH` → `DprotegeDemi`, `mAlim` → `mNourrie`, `recycle` → `recyclage`, `capR` → `capaciteReserve`, `tauRin` →
`tauRemplissage`, `tauRout` → `tauRestitution`, `sLow` → `sFaim`, `gRate` → `gPointe`, `phiG` → `phiPointe`,
`width0`, `width1` → `largeur0`, `largeur1`, `gX` → `gExploratrice`, `phiX` → `phiExploratrice`, `blocX` → `bloc`,
`sBloc` → `mucusBloquant`, `wFood` → `wNourriture`, `wSlime` → `wMucus`, `epoque` → `epoqueBruit`, `periode` →
`periodePouls`, `refract` → `refractaire`, `vOnde` → `vitesseOnde`, `aspire` → `aspiration`, `mP0`, `mP1` → `mPompe0`,
`mPompe1`, `gCoeur` → `prelevement`, `phiC` → `phiCoeur`, `pCoeur` → `modulationCoeur`, `tauBary` → `tauBarycentre`,
`tol` → `tolerance` (critère d'arrêt différent : § 9, 3), `maxIt` → `iterationsMax`, `extrap` → `departExtrapole`. Les
autres gardent leur nom. Absents du prototype : `perte`, `poidsFlux`, `tauRevenu`, `coeurMorceau`, `delieGele`, `pasFaim`,
`intentionsMax`, `porteeIntention`, `rayonCoupe`, `preconditionneur`, les interrupteurs des replis (`retenueLobe`,
`rendreTresor`), les options des règles et `bruitLongueur`.

## 11. Ce que le code garantit en plus des règles

- **Déterminisme** : seulement + − × ÷ et les fonctions de `Math` que permet `architecture.md` ; le hasard vient du bruit
  fixe de `alea.js` ; l'ordre de toute boucle dont le résultat dépend de l'ordre se déduit de l'état sauvegardé
  (`org.liste`, puis les 4 arêtes de chaque cellule ; l'ordre de la maille du transport est refait à chaque tic).
  `tests/determinisme.test.mjs` : mêmes empreintes à chaque seconde, instantané restauré qui continue à l'identique,
  journal rejoué.
- **Indices de la maille** : `ajouter` (et `naitre`, qui l'appelle) refuse un indice qui n'est pas un nombre entier de
  0 à N − 1 (un BigInt, un symbole ou un objet compris : rend false), comme un mur ou une cellule déjà prise
  (`tests/monde.test.mjs`, `tests/etat.test.mjs`) ; `naitre` refuse aussi une biomasse qui n'est pas un nombre fini
  positif ou nul (rend false, rien ne change).
- **Tri déterministe** : `trier(t, cle)` (alea.js) rend les éléments rangés par clé croissante, deux clés égales dans
  l'ordre de leurs indices, une clé NaN après toutes les autres : un ordre total, le même sur tout moteur. Aucune autre
  fonction de src/logique/ ne trie (hors des clés d'objet qu'`empreinte` parcourt dans l'ordre alphabétique) :
  `tests/etat.test.mjs` le cherche dans les sources ; le joueur scripté des intentions passe par `trier`.
- **Rien de caché** : tout ce qui passe d'un tic au suivant est un champ déclaré, `monde.etat`, `org.etat` ou `org.P` ;
  `instantane` le copie en données simples (les champs en listes de nombres : l'instantané passe tel quel par JSON) et
  `restaurer` le remet après l'avoir vérifié en entier (type, longueur et valeurs de chaque champ, listes des organismes
  d'accord avec `proprio` et `pos`, cœurs de chaque organisme sur une cellule de la maille et trésors de K nombres finis
  positifs ou nuls), ou lève une erreur claire sans toucher au monde (les tableaux de travail et la géométrie des arêtes
  se refont). La clé `plafondActeI`, retirée de `org.P` par la décision 58 du jalon 3, est ignorée à la relecture des
  sauvegardes du J1 et du J2 qui la portent encore (tests/plafond.test.mjs : une sauvegarde du J1 et une du J2 rejouent
  600 tics égaux). `tests/determinisme.test.mjs` : un instantané passé par JSON brut continue la partie. Les champs déclarés du
  jalon 1 (cahier, § 7.3, tâche 9) : `coeurs[]` (tous ses champs), les champs `corps`, `tDelie` et `droitProvisoire`, `baryPoids`, `baryX`,
  `baryY`, `bilan` { `cumul`, `cumulDelie`, `cumulPouls`, `ecart`, `arrondi` }, et les interrupteurs des replis dans
  `org.P`. Le harnais `harnaisInstantane` (tests/aides.mjs) : un instantané pris à chacun des 10 tics d'une seconde,
  repris dans un monde neuf, donne 500 tics identiques à la partie continue (empreintes comparées tous les 50 tics ;
  `tests/etat.test.mjs`). Les champs déclarés ajoutés par le lot 0b (cahier, § 7.4, tâche 9, reste) : `org.revele`
  (champ d'organisme), `intentions`, `numeroIntention`, `visee` et `jetons` { etat, fin, x, y, type } dans `org.etat`,
  le tic de naissance ne0 (champ `ne`), le cap et l'écart (champs `capX`, `capY`, `ecart`), `cran`, `curiosite`,
  `garde`, `verrous` { cran, curiosite, garde, phaseRelais } et `entretien1` dans `org.etat`, les débordements des
  capacités des structures (`org.structEtat`, rangs `E_DEBORDE` et `E_DEBORDE_PASSE`), le masque des veines
  (`monde.masqueVeine` : entrée à D ≥ 72, maintien à D ≥ 36 pour Dmax 3 600, soit d = D/Dmax ≥ 0,02 et 0,01 ;
  docs/v2/structures.md, § 2) et le suivi des structures (`org.structPistes`, `org.structCellules`). Le dernier
  squelette n'est pas un champ : la passe d'un organisme se fait d'un seul tenant, à un tic (§ 7.4, tâche 6), et ne
  laisse d'une passe à l'autre que ces champs ; les tableaux de travail des structures se refont (les caches des sites
  et des distances sont marqués à refaire après une restauration). Les tronçons du squelette, gardés en champ
  `org.troncons` pour la trame, sont du lot A. Le harnais aux tics choisis `harnaisPrises` (tests/aides.mjs) prend
  l'instantané après les commandes du tic (la file d'attente en est) : sur la scène `sceneTousLesChamps`, onze
  instantanés dans chacune des deux fenêtres de 60 tics qui précèdent le renouvellement du bruit (1 200 tics) et la fin
  de la ronde (1 800 tics), tous les restes modulo 10, chacun repris pour 200 tics identiques (empreintes tous les 20
  tics). Cette
  scène, à l'acte I, fait changer chaque champ déclaré au moins une fois en 2 000 tics : quatre organismes (le joueur
  au cap continu, un second, un affamé qui meurt, un figé au sucre périssable dont la part déliée reçoit un cœur
  provisoire qui fond ensuite dans un cœur plein), les commandes regler, viser, remplacer, rappeler, couper et la
  dépense d'essai, un gisement épuisé et un gisement posé en cours de partie, des capacités du suivi réduites pour
  que les débordements comptent. Les exclus sont listés dans le test avec leur raison et ne changent jamais en place :
  constantes du monde et du lieu (L, H, K, dt, graine, bruitLongueur, regles, acte, fiche d'un gisement, identité et
  nombre des organismes), paramètres hors de REGLE_PAR, `entretien1`, `alea` (aucune règle ne tire au hasard),
  `reduction` (soupape du transport), `gaspille` (aucune règle n'y verse) et les champs des notions d'après : `garde`,
  `verrous.garde`, `verrous.phaseRelais`, `coeurs[].deplacement`, `coeurs[].phase` (celle des relais) et le nombre de
  jetons.
- **Aucune allocation dans un tic**, sauf les événements publiés et ce que crée une commande (son entrée au journal,
  l'intention qu'elle pose), que personne ne vide dans la logique. Mesure (`node --expose-gc tools/alloc.mjs`) : la
  croissance de l'espace des objets jeunes de V8 pendant le tic seul, qui compte tout objet qu'alloue le code
  JavaScript (nombre mis en boîte, tableau, objet, fermeture, chaîne). Sur 5 000 tics après 2 000 de chauffe, le tic
  alloue les événements, la place que prend leur liste, et quelques centaines d'octets chaque fois que le moteur
  installe le code d'une fonction qu'il vient d'optimiser (relevé tic par tic ; tout tic qui alloue sans publier suit
  l'installation d'un code optimisé). Avant correction : 0,7 Mo (exploration, graine 8) et 1,4 Mo (partie, graine 1).
  Depuis les cœurs du jalon 1 (lot 0a), la partie graine 1 publie 162 événements sur ces 5 000 tics (87 `delie`, 59
  `coeurDeplace`, 7 `gisementEpuise`, 3 `coeurAffame`, 3 `coeurPerdu`, 2 `coeurProvisoire`, 1 `coeurFondu`) et le tic
  seul alloue de 16 760 à 18 408 octets selon les mesures (Node 22 : un objet littéral de 5 ou 6 champs, la forme d'un
  événement, coûte 80 ou 88 octets ; 162 × 88 = 14 256), au-dessus du seuil de 16 Ko de `tests/tic.test.mjs`, qui échoue
  (l'exploration, graine 8, reste sous le seuil : 128 octets pour 3 événements) ; la base du lot (ac0e1e2) allouait
  3 056 octets pour 7 événements. Le seuil, écrit pour quelques événements, est à revoir par le directeur (rapport du
  lot 0a ; son arbitrage 4 le porte à 16 384 + 100 × événements, à poser par le correcteur du corps). À la fin du lot 0b
  (règles de la tâche 6), la partie graine 1 publie 127 événements sur ces 5 000 tics et le tic seul alloue 13 160 octets :
  l'essai passe tel quel (l'exploration, graine 8 : 128 octets pour 3 événements). Le tic avec la passe des structures a
  son propre essai, ses événements comptés (100 octets par événement du corps, 1 Kio par événement des structures : le
  commentaire de l'essai, et le rapport du lot 0b, écart 3). À la correction du corps, l'essai du corps seul compte ses
  événements (arbitrage 4 du directeur sur le lot 0a) : seuil 16 384 + 100 × événements, la part hors des événements
  bornée à 16 Ko comme avant (mesuré avec le refuge du cœur : 14 144 octets pour 127 événements, partie graine 1 ; 240
  pour 4, exploration graine 8). `tests/tic.test.mjs` : aucun ramassage et moins de 16 Ko hors des événements sur 5 000
  tics, sans option qui change le compilateur ; `tests/memoire.test.mjs` : le tas ne grandit pas sur 3 000 tics. Ce qui le permet : V8 met
  en boîte chaque nombre à virgule que manipule le code encore interprété (lecture d'un tableau à virgule, d'un champ à
  virgule, résultat d'un calcul) ; tout le tic est donc fait pour être optimisé tôt et le rester :
  - les étapes d'une fois par seconde ou par pouls qui calculent à virgule (migration de faim, bilans) sont appelées à
    chaque tic, par le même chemin, et n'écrivent leur résultat qu'à leur tic ; celles qui restent d'une fois par seconde
    (`morceaux`, `mucus`, `gisements`, `intentions`) ne manient que des entiers, ou font leur travail à virgule par des
    fonctions courtes appelées des centaines de fois par appel (`effacerBloc`) ;
  - les chemins rares sont essayés à chaque tic sans effet (`leguer` à vide pour les morts, `plusGrossesVeines` et
    `siCoeurMeurt` pour les cœurs, `attraitBloc` sur une case de travail pour le premier calcul d'attrait), et les annonces
    rares (`coeurPerdu`, `coeurAffame`, `coeurDeplace`, `delie`, `coeurRepu`) sont créées 16 fois à vide au début d'une
    partie (`monde.travail.essaiAnnonces`), le temps que le moteur en apprenne la forme ; de même, les ruptures se cherchent 16
    fois à blanc (rupture.js) et le budget du pouls 600 fois (budget.js) au début d'une partie, sans rien publier ni garder ; les tableaux d'un cœur neuf sont
    écrits case à case à sa création, et deux cœurs jetés au chargement de `corps.js` fixent leurs formes ; les distances sans facteur de
    longueur sont calculées en entiers ;
  - les paramètres entiers (`pasFaim`, `coeurMorceau`, `delieGele`, `departExtrapole`, `preconditionneur`, les interrupteurs des
    replis) sont rangés en
    entiers, les champs à virgule de `org.etat` créés avec un nombre à virgule (à la création comme à la restauration),
    les listes d'objets (file, journal, intentions, événements) créées pour des objets : un champ ou une liste qui
    change de représentation change la forme de l'objet, et toutes les fonctions qui le lisent sont désoptimisées.
- **Types stables** : les étapes sont faites de fonctions courtes, écrites sans branche jamais prise (une version
  optimisée qui rencontre un cas jamais vu repasse par l'interpréteur) : la première commande d'une partie passe par
  l'appel commun des étapes, la mort d'un cœur, la migration de faim et le rendu du trésor sont calculés à chaque tic, et
  seule la création de leur annonce est sous condition (un objet littéral jamais créé ne désoptimise rien).
  `node tools/desopt.mjs` le vérifie (`--appel t` : une première commande au tic t), `tests/tic.test.mjs` sur la
  partie, l'exploration et une première commande au tic 3 000 de l'exploration. Seule exception connue : la première
  mort d'une cellule désoptimise une fois l'étape `enterrer` (vers le tic 2 100 de l'exploration, graine 7), une
  fonction courte qui ne manie que des entiers (rien n'est alloué pendant qu'elle est réinterprétée).
