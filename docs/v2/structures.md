# Structures du réseau (v2)

Les structures sont ce que le joueur peut nommer dans le réseau de veines de son organisme : un tronc qui porte le
débit, un delta qui draine un gisement, une boucle, un pont dont la coupe isolerait un gisement, etc. Elles servent au
journal (« nouveau tronc T4 »), aux objectifs (première boucle, réseau qui se décentralise), aux lieux et, plus tard, à
la lentille de solidité de l'interface. La reconnaissance ne change jamais le monde : elle lit les champs du corps et
des veines, garde sa propre mémoire (déclarée, sauvegardée avec le monde) et publie des événements.

Le code est dans `src/logique/structures/` (portage de `detecter.mjs` et `extraire.mjs` du prototype « structures »).
Les textes (noms, descriptions, phrases du journal) sont dans `src/interface/textes/structures.js`.

## 1. La passe

`installerStructures(monde, options)` (appelée par `installerRegles` ; `regles.structures = false` la retire) déclare :

| champ | type | contenu |
|---|---|---|
| `masqueVeine` (champ du monde) | `Uint8Array` | masque brut des veines de la dernière passe (hystérésis) ; 0 à la mort de la cellule |
| `structEtat` (par organisme) | `Float64Array(100)` | compteurs, numéros, records, débordements, tableau de bord, cache des chemins |
| `structPistes` (par organisme) | `Float64Array(maxPistes × 37)` | les pistes (structures suivies, y compris les éteintes : noms réservés, § 5), 37 champs chacune |
| `structCellules` (par organisme) | `Int32Array(cellulesPistes)` | les empreintes des pistes, rangées sans trou |

À la première installation dans un processus, `chauffe.js` fait d'abord tourner la passe sur un petit monde dessiné,
jeté ensuite (réglage `chauffe`, § 10.3) : le moteur JavaScript a compilé la passe avant la première seconde de jeu.

Tout le reste est une mémoire de travail (`monde.travail.structures`, `travail.js`, une classe : une seule forme
d'objet pour tous les mondes) créée une fois, partagée par les organismes, réécrite à chaque passe et jamais lue d'une passe à l'autre (sauf les caches des gisements et des
distances entre gisements, refaits quand les murs ou les gisements changent, et après une restauration : les murs
sont lus par leur empreinte, § 6, aucun compteur n'est à tenir par qui pose ou retire un mur).

La passe de l'organisme o a lieu une fois par seconde, d'un seul tenant, aux tics ≡ 2o − 1 (mod 10) (cahier du jalon 1,
§ 7.4, tâche 6 : étape `structures`, que l'étape `structuresDues` ne fait jouer qu'à ces tics ; `passeStructures` fait
la passe de tous les organismes par numéro croissant, pour les essais et les outils). Pour chaque organisme : `preparer` (seuils à l'échelle de son Dmax, liste de ses cellules **par indice**, cœur, compteurs de
débordement à zéro), l'extraction (9 étapes), l'analyse (4), les détecteurs (12, dans l'ordre du registre `types.js`),
le tableau de bord, le suivi, les records du réseau. Les seuils de conductance (seuilHaut, seuilBas, plexusEpais,
plexusEpaisBas) sont donnés pour Dmax = 400 et multipliés par Dmax / 400 de l'organisme : avec le Dmax du corps
(3 600), le masque brut prend une cellule à D ≥ 72 et la garde tant qu'elle tient D ≥ 36 (d = D/Dmax ≥ 0,02 et 0,01,
cahier du jalon 1, § 7.4, tâche 9 ; `tests/etat.test.mjs`).

## 2. Extraction du graphe des veines (`extraction.js`)

Indices du monde (i = y·L + x) ; la maille est bordée de murs. Arêtes rangées 4·i + (E, S, SE, SO), comme le prototype.

**Sites** (`sites.js`) : un site est un **amas de gisements collés** — deux gisements sont collés quand une cellule de
l'un est voisine (8-connexité) d'une cellule de l'autre, sauf par une diagonale au coin d'un mur (que le corps fermera,
consigne 4) ; un gisement seul est un site. Les sites suivent la carte des gisements (`monde.gisement`), pas la
nourriture : **un gisement épuisé reste un site, et son amas ne change pas** (décision du directeur, cahier du jalon 1,
§ 7.4, restes du contrôle des structures) ; les veines qui n'y portent plus rien maigrissent d'elles-mêmes, et les
structures suivent les veines. Un site n'est donc pas le grain du prototype, composante 8-connexe des cellules
nourricières qui suivait la nourriture : une chaîne G1 – G2 – G3 au milieu épuisé s'y coupait en T1 T2 P1 P2 PA1 (relevé
du contrôle), elle reste ici deux troncs et une boucle, sous les mêmes noms (essai « un gisement épuisé reste un site »,
structures.test.mjs ; il échoue si l'on n'ancre que les cellules encore nourricières). Un site dont plus aucune cellule
ne porte de matière n'est plus ancré dans le graphe (`ancrer` ne prend que les sites vivants). Des gisements collés sont
un seul nœud, même si l'un d'eux n'a pas de veine (défaut 2, relevé par le
contradicteur : avec un nœud par gisement et un lien entre deux gisements ancrés qui se touchent, une chaîne G1 – G2 – G3
dont G2 n'a pas de veine perdait son cycle — tronc, tronc, deux ponts et une charnière au lieu de tronc, tronc, boucle —
et deux disques qui se touchent par un coin donnaient un faux pont et une fausse charnière à côté de la boucle). Les
sites sont numérotés dans l'ordre du plus petit numéro de gisement de leur amas, le numéro montré (« sur le gisement 3 ») et
la clé d'un delta : ils ne changent pas quand un gisement posé en cours de partie colle deux amas. Le centre d'un site
est le barycentre de toutes ses cellules ; il est vivant s'il reste de la matière sur l'une d'elles, touché si l'une est
à l'organisme ; les compteurs de gisements du tableau de bord comptent des sites. L'index est refait quand le nombre de
gisements change, après une restauration, et à la passe qui suit un changement des murs (les amas en dépendent ; le
tableau de bord lit l'empreinte des murs, § 6). Aucune des scènes de référence n'a de gisements collés : leurs résultats
sont identiques avec et sans les amas (empreinte de tous les événements, structures visibles et tableaux de bord de
chaque passe, partie graines 7 à 11, bruit 0,15, obstacle, graphe maillé, croissance).

1. **Balayage** : pour chaque cellule de l'organisme, chacune de ses quatre arêtes de conductance D ≥ seuilBas vers une
   cellule du même organisme donne aux deux cellules la force max(force, D). Débit puisé : somme des |Qm| des arêtes
   qui sortent des gisements vivants touchés (d'une cellule de l'organisme du site vers une cellule hors du site).
2. **Masque brut** (hystérésis temporelle) : une cellule y entre si sa force atteint seuilHaut, y reste tant qu'elle
   atteint seuilBas et qu'elle était dans le masque brut de la passe précédente (`masqueVeine`).
3. **Fermeture 3 × 3** (dilatation puis érosion, jamais sur un mur ni sur une cellule d'un autre organisme, obstacle
   comme un mur : défaut relevé par le contradicteur, deux veines de part et d'autre d'un brin d'un rival se soudaient
   en un cordon qui mettait les cellules du rival dans les empreintes) : soude les brins parallèles d'un même cordon et
   bouche les petits trous.
4. **Ancrage** : tout site vivant touché par le masque devient un nœud plein (m = 2, toutes les cellules de tous ses
   gisements), jamais aminci. **Pelage** : une
   cellule ajoutée par la fermeture hors du tissu de l'organisme n'est gardée que si ses 4 voisines sont dans le masque
   (itéré) : la fermeture ne jette pas de pont à travers le vide.
5. **Sections** : chaque cellule du masque apporte la demi-somme de ses arêtes de veine (conductance, débit, volume
   2·demi-longueur·√D) et de ses arêtes de simple tissu ; une cellule qui n'est pas à l'organisme n'apporte qu'elle-même.
6. **Amincissement** homotope 8-connexe, couche par couche (sous-passes N, S, O, E) ; une cellule supprimée lègue sa
   section à une voisine restée dans le masque. L'ordre des cellules (par indice) fixe le tracé là où deux tracés sont
   possibles. **Diagonales au coin d'un mur** (consigne 4, défaut relevé par le contradicteur : deux veines de part et
   d'autre d'un mur mince en escalier se soudaient en une, avec un faux pont) : une adjacence diagonale entre deux
   cellules du masque ne compte pas quand l'une des deux cellules de coin est un mur, que l'autre n'est pas dans le
   masque (celui d'avant l'amincissement) et que l'arête qui les joint n'est pas une veine (D < seuilBas : fermée, D = 0,
   comme le corps les fermera, ou de simple tissu) ; une veine qui passe au coin (corps actuel, arête diagonale ≥
   seuilBas) garde son adjacence, de sorte que le résultat est juste avec ou sans la fermeture des diagonales par le
   corps. Quand l'autre cellule de coin est dans le masque, les deux cellules se touchent par elle : la diagonale ne
   sépare rien et l'amincissement reste celui d'un masque sans mur (**décision 8 e** du directeur, deux régressions de la
   première version de la coupe, qui coupait aussi ces diagonales : un cadre de veine dont l'intérieur de 4 × 2 a un mur
   dans un coin gardait son coin et passait sa cellule de jonction dans la face, aire 9 et boucle annoncée au lieu de 8 ;
   une cellule de mur au milieu d'un cordon de 3 gardait l'anneau de ses huit voisines au lieu du losange que la fusion
   des nœuds proches efface, et le cordon devenait un cycle, T1 T2 P1 P2 CH1 CH2 au lieu de T1 P1 ; dans un cordon de 4,
   le cycle autour du mur et de la cellule amincie sous lui existait déjà avant la coupe, T1 P1 P2 CH1, et revient à ce
   résultat au lieu de T1 P1 P2 CH1 CH2). Quatre bits par cellule du masque près d'un mur (diagonales centre–coin ;
   celles entre deux voisines ont le centre pour coin, qui est dans le masque, et ne sont jamais coupées), posés une fois
   avant l'amincissement, indexent des tables de voisinage généralisées (65 536 entrées, calculées à la première
   demande) : point simple (le fond passe par la brèche), degré et voisines en adjacence réduite. Les mêmes bits valent
   pour les liens nœud–site et les brèches des faces (§ 3). Effet sur les scènes de référence : partie (graines 7 à 11,
   et 9 avec bruit 0,15), obstacle (graines 7 à 9) et graphe maillé, résultats identiques ; scène de croissance, mêmes
   événements, et le bout d'un tronc décalé d'une cellule près d'un mur à partir du tic 2 590.
7. **Élagage** : une branche pendante de moins de `eperon` cellules et un brin isolé de moins de `brinIsole` cellules
   sont retirés (deux tours). **Ajout du portage** (`reamincir`) : après une coupe, les cellules voisines de l'éperon
   retiré et de sa cellule d'attache qui sont devenues simples sont amincies à leur tour (même règle de legs), pour que
   le squelette reste mince — sans quoi une petite boucle sans aire collée à un site compterait comme un cycle sans
   face. Le cœur et les bouts ne sont jamais retirés.
8. **Proto-nœuds** : un par site ancré, un par cellule de degré ≠ 2 (adjacence réduite : une diagonale ne compte pas si
   l'un des deux 4-voisins qu'elle longe est présent) et le cœur.
9. **Segments** : marche le long des cellules de degré 2 entre deux proto-nœuds ; longueur par cordes (un point d'appui
   toutes les 4 cellules, et aux bouts ; un segment qui touche un site est mesuré jusqu'à son centre) ; liens directs
   entre nœuds voisins et entre un nœud et un site voisin. Deux sites ne se touchent jamais (des gisements qui se
   touchent sont un seul site) : il n'y a pas de lien site–site. Puis **assemblage** : deux nœuds reliés par au plus
   `fusion` cellules sont fusionnés (jamais deux sites), et chaque segment reçoit sa conductance moyenne, sa conductance
   harmonique, son débit, son volume et sa largeur.

Types de nœuds : bout, jonction, gisement, passage (cœur de degré 2), isolé.

### 2.1 Tronçons (`troncons.js`)

Cahier du jalon 1, § 3.5 et § 7.4, tâche 7. Un tronçon est un morceau d'un segment du squelette (les cellules de degré 2
entre deux nœuds, `segCells` de `scDeb[k]` à `scFin[k]`). `couperTroncons(squelette, sortie, { longueurMin, Dmin })`
coupe un segment de L cellules en p = floor(L/8) morceaux égaux, de 8 à 15 cellules (bornes floor(r·L/p), r = 0..p) ;
sous 8 cellules, il reste entier. Elle garde les tronçons d'un segment d'au moins `longueurMin` cellules dont le D moyen
atteint `Dmin` : le D moyen est la moyenne, sur les cellules du tronçon, de leur section (`X5[5q]`, la moitié de la
somme des D des arêtes de veine de la cellule, plus ce que lui ont légué les cellules retirées par l'amincissement ; à
défaut, celle du tissu, `X5[5q + 4]`), comme la conductance moyenne d'un segment (§ 2, assemblage). La sortie
(`creerTroncons(capacite)` : segment, première cellule, fin, D moyen) est réutilisée ; rien n'est alloué ; ce qui ne
tient pas dans la capacité est compté (`deborde`). La découpe est commune à l'outil d'anisotropie (`longueurMin` 8,
`Dmin` 0) et aux tronçons épais de la trame (lot A : `Dmin` 16, un segment de moins de 8 cellules reste entier).

`anisotropie(squelette, troncons)` (hors du tic) rend A4 = |Σ L·(cos 4θ, sin 4θ)|/Σ L et A8 de même avec 8θ, θ la
direction de la corde (dx, dy) d'un tronçon (de sa première à sa dernière cellule) et L son nombre de cellules, par les
angles doubles : cos 2θ = (dx² − dy²)/ℓ², sin 2θ = 2·dx·dy/ℓ², ℓ² = dx² + dy² ; cos 4θ = cos² 2θ − sin² 2θ,
sin 4θ = 2·sin 2θ·cos 2θ ; 8θ de 4θ de même. Le rapport axes/diagonales est la longueur des tronçons plus près d'un axe
que d'une diagonale (cos 4θ > 0) sur celle des autres (cos 4θ < 0) : 1 sans préférence. `tools/anisotropie.mjs` les
mesure à la fin d'une partie (critères J1-06 et J1-06b : `docs/v2/modele.md`, § 3.2).

## 3. Analyse (`analyse.js`)

- **Tarjan** (itératif) : composantes, ponts, points de coupe, et pour chaque coupe le nombre de gisements de part et
  d'autre.
- **Ossature** : le graphe sans les branches pendantes qui ne mènent à aucun gisement ; ses chaînes de nœuds de degré 2
  sont soudées en **liaisons** entre extrémités (gisements, carrefours, cœur). Une liaison est un pont si l'un de ses
  segments l'est ; `isole` compte les gisements qu'isole sa coupe.
- **Faces** : seulement si le graphe a un cycle, remplissage 4-connexe du complément dans la boîte des segments qui sont
  sur un cycle — plus les brèches : là où deux cellules du masque en diagonale ne sont pas adjacentes (coin d'un mur,
  § 2), le fond passe entre elles ; une face est une région close (aire, murs, nourriture, tissu de l'organisme, corps
  des autres organismes — compté à part du vide —, vide enfermés, centre). Le pourtour de la boîte compte comme
  l'extérieur : la boîte contient donc toutes les cellules qui peuvent border une face — les cellules des segments, tout
  le disque d'un gisement, et **toutes les cellules d'un nœud fusionné** (ses proto-nœuds ; la cellule qui les joignait
  est entre elles). Le prototype n'y met que la cellule centrale du nœud : quand un proto-nœud fusionné dépasse la boîte
  des segments, la face qui le longe touche le pourtour et se perd dans l'extérieur. Effet mesuré (graine 13, bruit
  0,15) : un anneau réel de 65 cellules autour de vide (B2) est vu par le portage du tic 5 409 au tic 5 689 et pas par le
  prototype (une face de plus pendant 28 passes) ; sans les cellules des proto-nœuds dans la boîte, le portage le perd
  aussi (faces identiques à 100 % des passes). L'aire d'une face compte les cellules du fond enfermées par le squelette :
  une cellule de veine que l'amincissement a retirée y entre (la cellule de jonction d'un cadre de veine : intérieur de
  3 × 3, aire 10). Au coin d'un mur, l'autre cellule de coin est le coin du cadre, dans le masque : la diagonale n'est pas
  coupée (§ 2) et l'amincissement retire le coin comme sans mur (cadre dont l'intérieur de 4 × 2 a un mur dans un coin :
  aire 8, sous le seuil de 9, pas de boucle, comme le prototype ; décision 8 e). Les brèches sont lues dans les bits de
  coupe posés avant l'amincissement, pas refaites sur le squelette : une diagonale que l'amincissement a prise parce
  que l'autre cellule de coin était dans le masque n'ouvre pas de brèche, et le graphe et les faces voient le même
  squelette (faces = cycles).
- **Corps** : composantes du corps de l'organisme ; deux cellules sont liées si l'arête qui les joint vit (D > 0).

## 4. Les détecteurs

Chaque détecteur dépose des **candidats** : une empreinte (cellules), des attributs (au plus 10), et un drapeau
**fort** (seuil d'entrée atteint) ; un candidat faible (seuil de maintien seulement) ne fait que garder une piste
existante : il n'ouvre pas de piste et ne compte pas pour la confirmation. Ajouter un type : une entrée dans `types.js`,
un détecteur dans `detecteurs.js`.

| type (préfixe) | définition | entrée | maintien | classes | attributs rendus |
|---|---|---|---|---|---|
| tronc (T) | chaîne de segments qui se prolongent : à une jonction hors gisement, les deux segments les plus conducteurs se prolongent si le nœud est de degré 2, ou si le 2e fait au moins `troncProlonge` (0,4) du 1er et le 3e moins de `troncRival` (0,8) du 2e ; part = (débit moyen le long de la chaîne) / débit puisé | longueur ≥ 14 cellules et part ≥ 0,10 | longueur ≥ 10 et part ≥ 0,02 (candidat) ; puis la **part lissée** (poids 0,25 par passe) ≥ 0,04, sauf si le tronc confirmé porte encore la moitié du débit lissé de sa confirmation | tronc, artère (part lissée ≥ 0,30, le reste jusqu'à 0,20) | longueur, flux, part, conductance, conductanceMoy, largeur, segments, de, vers ; partLissee |
| delta (D) | rayons du masque brut qui traversent la couronne ]r + 1,5 ; r + 4,5] d'un gisement vivant, touché et ancré (rayon : composante 8-connexe du masque dans la couronne, présente dans ses deux anneaux) ; apparié par son gisement | ≥ 5 rayons | ≥ 4 rayons | delta, éventail (concentration \|Σ vecteurs unitaires\| / n ≥ 0,6) | gisement, rayons, concentration |
| boucle (B) | face du graphe ; empreinte : les segments de son bord | aire ≥ 9 cellules | aire ≥ 5 | boucle, anneau (≥ 3 cellules de mur enfermées, ou une cellule nourrie d'un gisement, ou aire ≥ 16 au moins à moitié vide, ou aire ≥ 16 au moins à moitié le corps d'un rival) | aire, perimetre, enferme (tissu, obstacle, gisement, vide, rival), murs, nourriture, tissu, vide, x, y, segments, rival (cellules d'un autre organisme enfermées, comptées à part du vide) |
| pont (P) | liaison de l'ossature dont la coupe isole au moins un gisement du reste de sa composante | toujours fort | — | pont | isole, longueur, conductance, flux, de, vers, principal |
| charniere (CH) | voir § 4.1 | toujours fort | — | charniere | groupes, gisement, degre, x, y, principal |
| plexus (PX) | carrefour : jonction d'au moins `plexusBranches` (4) segments épais ; amas : jonctions reliées par des segments d'au plus 6 cellules, dans un rayon de 5 cellules | carrefour : 4 segments de conductance ≥ 16 ; amas : ≥ 4 jonctions | carrefour : conductance ≥ 11 ; amas : ≥ 3 jonctions | carrefour, amas | jonctions, branches, x, y |
| fragment (F) | composante du corps sans cœur ni relais (cahier du jalon 1, § 7.4, tâche 11 : un élément de `coeurs[]`, cœur de départ ou provisoire, met sa composante hors des Fragments ; `tests/fragment.test.mjs`, J1-09) ; un corps qui ne porte aucun cœur (corps délié, mondes dessinés des essais) garde l'ancienne lecture : sa plus grande composante tient lieu de corps | ≥ 5 cellules | ≥ 3 cellules | bouture (porte une cellule nourrie d'un gisement vivant), lambeau | taille, nourri, x, y |
| avancee (AV) | amas de cellules nées depuis moins de `avanceeAge` (3) passes ; cap : direction des plus jeunes | ≥ 6 cellules | ≥ 4 cellules | avancee | taille, rythme, x, y, dx, dy, cap |
| fourche (FO) | jonction de degré 3 hors gisement, trois branches d'au moins 5 cellules, angles deux à deux proches de 120° (direction : la cellule à 5 pas du nœud le long de la branche ; testés par leur cosinus) | cosinus entre −0,766 et −0,174 (140° à 100°) | cosinus entre −0,866 et 0 (150° à 90°) | fourche | x, y, cosMin, cosMax |
| étoile (E) | nœud de l'ossature relié directement (une liaison) à au moins 3 gisements feuilles | toujours fort | — | etoile | branches, gisement, x, y |
| empreinte (EM), nouveau | chaîne de cellules (composante 8-connexe, sans passer en diagonale au coin d'un mur) dont la plus forte empreinte de veine (mémoire de service) atteint 0,5 alors que la plus forte conductance est sous le seuil d'entrée et que la cellule est hors des veines de la passe — ni dans le masque brut (une veine que l'hystérésis garde entre les deux seuils porte encore : un tronc peut y passer), ni dans le squelette (cellule ajoutée par la fermeture) : une veine qui a servi, maigrit et ne porte plus ; une empreinte observée ne partage donc jamais une cellule avec un tronc, un pont ou une boucle observés | ≥ 8 cellules | ≥ 6 cellules | empreinte | longueur, empreinte, conductance, x, y |
| isthme (I), nouveau | après une érosion de 2 cellules (8-connexe ; tout ce qui n'est pas le corps érode, mur compris, et l'érosion ne passe que par le corps : elle ne traverse pas un mur), une composante du corps se scinde en parts : chaque noyau (composante du corps érodé) d'au moins 1 % de la biomasse, avec les cellules les plus proches de lui ; un isthme est une frontière entre deux parts dont la coupe sépare la composante ; empreinte : la bande des cellules érodées de part et d'autre ; largeur : le plus petit des deux côtés de la bande. Une porte de 1 à 4 cellules remplie par le corps est un isthme, comme un couloir de même largeur en plein vide (à 5 cellules, le noyau passe) | plus petite part ≥ 5 % de la biomasse | ≥ 3 % | isthme | part, masse, largeur, x, y |
| declin (VD), jalon 2 | segment de veine (chaîne de cellules du graphe entre deux nœuds) dont la part du débit total (Σ\|Qm\| sur les arêtes de ses cellules, rapportée à la même somme sur toutes les arêtes du corps, tous nutriments) est faible et dont l'empreinte moyenne (moyenne par cellule du max de l'empreinte de veine) a baissé ; les rayons d'un gisement vivant (segment dont un bout touche un gisement vivant) sont exclus ; longueur = cellules du segment + bouts | longueur ≥ `declinLong` (8), part < `declinPart` (0,02), imp < `declinImp` (0,5) | longueur ≥ `declinLongBas` (6), part < `declinPartBas` (0,08), imp < `declinImpBas` (0,8) | declin | longueur, part, imp, x, y |

Les types « lents » (pont, charnière, plexus, fourche, étoile, isthme) attendent `tenue` (8 s) d'observation
avant l'annonce, les autres `dureeMin` (5 s). Les ponts et charnières ont une mémoire latente longue
(`memoireCoupe`, 45 passes : latents de 11 à 55 passes d'absence) : ils cessent d'en être dès qu'une liaison se ferme
ailleurs, puis le redeviennent.

### 4.1 Charnière : la définition retenue

Une charnière est un nœud de l'ossature **qui termine une liaison** (gisement, carrefour, cœur) et dont le
retrait sépare les gisements de sa composante en au moins deux groupes non vides ; le gisement du nœud retiré, s'il en
porte un, ne compte pas. Un nœud de passage de degré 2 n'est pas candidat, même si son retrait coupe aussi : il est déjà
dans un pont. Les essais comparent Tarjan à une force brute qui applique cette définition mot pour mot (retrait de
chaque nœud, composantes recomptées : `forceBrute` dans `tests/aides-structures.mjs`) sur des parties et des graphes
maillés.

## 5. Le suivi d'identité (`suivi.js`)

Une piste est une structure suivie d'une passe à l'autre. Pour chaque type, dans l'ordre du registre :

1. **Appariement** des candidats aux pistes : par clé (delta : son gisement), sinon par recouvrement — les empreintes
   des pistes sont peintes dans une carte, dilatées de 0 à 2 cellules selon le type, puis leurs cellules propres
   par-dessus (ajout du portage : deux troncs parallèles à deux cellules l'un de l'autre, de part et d'autre d'un mur
   mince, se volaient leurs votes et renaissaient à chaque passe) ; chaque candidat compte ses
   cellules sur chaque piste (seules les pistes touchées reçoivent des votes) ; une paire est retenue si ce compte
   atteint `recouvrement` (0,5) de la plus petite des deux empreintes ; les paires sont prises par recouvrement
   décroissant (à égalité : ordre des candidats, puis des pistes).
2. Les candidats **forts** restants ouvrent des pistes.
3. **Bilan** : une piste est **confirmée** (annoncée) après `confirme` (3) observations fortes et la tenue de son type,
   comptée en tics entiers. Si elle recouvre alors à 30 % (`reprise`) une piste latente du même type, elle en reprend
   l'identité et la date de naissance (événement « retour »). **Sursis selon D5** (cahier du jalon 1, § 7.4, lot 0b,
   tâche 13) : absente, une piste confirmée reste **visible** tant que son absence ne dépasse pas `sursis` (10) passes,
   quel que soit son type, sans événement, puis devient **latente** (cachée, elle garde son identité si elle revient)
   pendant `memoire` (15) passes — latente de 11 à 25 passes d'absence ; `memoireCoupe` (45) pour les ponts et
   charnières, de 11 à 55 —, puis elle **finit**, datée de sa dernière observation ; une piste non confirmée absente
   finit tout de suite. **Fin immédiate** (`finImmediate`, 1) : une piste confirmée absente dont une cellule de
   l'empreinte est morte, ou dont une arête entre deux cellules de l'empreinte a été coupée, depuis sa dernière
   observation finit aussitôt, datée de cette observation (structure visible ou latente). Une cellule est morte si elle
   n'est plus à l'organisme ou si elle y est née de nouveau (`monde.ne` après la dernière observation) : le rangement
   compte, pour chaque piste appariée, les cellules de son empreinte qui sont à l'organisme et nées au plus tard à sa
   dernière observation (champ de piste `P_VIVANTES`) ; ce compte ne peut que baisser, et il baisse dès que l'une d'elles
   meurt (une cellule de gisement qui n'était pas au corps, dans l'empreinte d'un delta, n'y compte pas). Une arête est
   coupée si elle s'est fermée : entre deux cellules vivantes de l'organisme, un côté reste ouvert (les murs ne changent
   pas), une diagonale se ferme quand une cellule d'un autre organisme prend l'un de ses coins (`monde.js`,
   `fermerCoins`), née depuis l'observation alors que l'autre coin n'en était pas une. Une veine qui maigrit (conductance
   sous le seuil, jusqu'à 0) ne coupe rien : la structure qu'elle portait est absente et garde son sursis. Pendant une
   passe à détection incomplète (§ 6.3), une structure coupée quitte la liste visible (latente) et sa fin attend la
   passe complète suivante. La fin immédiate ne vaut que pour une structure **absente** (révision 3, tableau des
   décisions : « fin immédiate d'une structure absente coupée ou morte ») : un tronc tranché dont un morceau reste assez
   long pour être un tronc est apparié à ce morceau par recouvrement et continue sous son nom, raccourci (veine de
   40 cellules coupée en son milieu : le tronc garde un morceau de 15 cellules, observé, et le pont, absent, finit à la
   passe suivante ; `tests/structures-suivi.test.mjs` coupe une veine de 15 cellules, dont les deux morceaux sont trop
   courts). Dans la partie de référence (graines 7, 8 et 9, joueur scripté ; au tic 3 000, commande `couper` de 6
   cellules de long, perpendiculaire au plus long tronc visible, en son milieu), le morceau resté du côté du cœur est
   apparié à la passe suivante : le tronc reste visible 22 à 23 passes après la coupe, puis il quitte la liste sans
   événement de fin (graine 7 : observé 10 passes encore sur un morceau de 7 cellules d'empreinte au lieu de 19, puis 10
   passes de sursis ; la fin immédiate n'y joue pas, aucune cellule de l'empreinte du morceau n'étant morte). Avant D5, la révision 3 et le portage gardaient 4 passes de sursis (`sursisCourt`, retiré) pour les types
   autres que tronc, pont et charnière (les types « à éclipses », drapeau retiré du registre), et remettaient la fin
   immédiate au J2 : D5 l'emporte. Le réglage `finImmediate` 0 rend la règle du prototype (`tools/parite-structures.mjs`).
   Un changement de classe demande `classeDelai` (3) passes consécutives.
   **Nom réservé** (ajout du portage) : une structure finie devient une piste **éteinte** — invisible, jamais appariée —
   qui garde son nom, son empreinte et sa dernière observation pendant `memoireNom` (300) passes. Une piste confirmée
   sans reprise qui est la même structure (même type ; même clé pour un delta, sinon au moins `renom` (80 %) des
   cellules de chacune des deux empreintes à une cellule près de l'autre) reprend ce nom : événement « retour », absence
   comptée depuis la dernière observation, vie neuve (sa naissance est la sienne : la fin a déjà publié la durée de la
   précédente). Avec les vivantes, les éteintes n'occupent jamais plus de la moitié de la table des pistes ni de la
   réserve des empreintes : au-delà, la plus longtemps absente est oubliée d'abord (sans débordement compté). Au plus 95
   éteintes vues (scène de croissance, 1 456 cellules ; `node tools/plafonds-structures.mjs`).
4. **Démentis**, après le bilan de tous les types : une structure en sursis n'est jamais affichée sur une structure
   contraire observée — une coupe (pont, charnière) et une boucle (une cellule de segment est sur un cycle ou sur un
   pont, jamais les deux ; un nœud que traverse une boucle peut ne plus rien séparer), un tronc et une empreinte (une
   veine porte, ou ne porte plus). Quand l'une est observée à la passe et que l'autre, en sursis, est sur ses cellules
   (une cellule commune, ou l'empreinte en sursis, dilatée comme pour l'appariement, couvre la moitié de la plus petite
   des deux : squelette décalé d'une cellule, ou charnière, dont l'unique cellule est celle de son nœud), celle en sursis
   devient latente aussitôt. Une cellule d'un nœud tient lieu du nœud entier, des deux côtés (`etendre`) : la cellule du
   nœud d'un gisement (son centre arrondi : l'unique cellule d'une charnière posée sur lui) vaut le disque, que traverse
   une boucle (ses segments commencent à son bord, à plus de deux cellules du centre dès le rayon 2), et un nœud vaut
   aussi les jonctions voisines qu'il a absorbées à l'assemblage (fusion par un segment court), avec les cellules de ces
   segments, chaînées par `assembler` (`ncTete`, `ncSuiv`) : une boucle qui passe par une jonction absorbée passe par le
   nœud, et peut commencer à trois cellules du disque ou plus, hors de la dilatation de 2 de la charnière. Cette cellule
   est couverte (ou commune) dès qu'une cellule du nœud l'est (défaut 11 : sans cela, des charnières en sursis restaient
   affichées sur la boucle observée qui passait par leur gisement, et une boucle en sursis sur la charnière observée de
   son gisement ; le nœud entier : restes du contrôle des structures, cahier du jalon 1, § 7.4). Un pont et
   une boucle ne sont jamais observés sur les mêmes cellules ; une charnière et une boucle observées toutes deux restent
   affichées toutes deux (un nœud peut séparer des gisements et être sur un cycle : boucle qui revient sur la charnière,
   figure en huit) : seule une structure en sursis est démentie. Une structure
   observée mais pas encore annoncée ne dément rien : invisible, elle ne contredit pas l'affichage (une boucle qui ne
   fait que clignoter ne cache pas les ponts qu'elle double). Une structure cachée par un démenti qui revient avant la
   fin de son sursis revient sans événement, comme si elle était restée en sursis. Réglage `dementis` (1 ; 0 : pas de
   démentis, comme le prototype — l'outil de parité le met à 0 avec les réglages du prototype).
5. Les pistes finies sont retirées et les empreintes rangées de nouveau, sans trou, dans l'ordre de création.

**Sursis par type.** La conception écrit « visible tant que l'absence ne dépasse pas 5 passes », mais le critère qui fait
foi est d'au plus 0,2 retour à l'écran par tronc annoncé (décision 8 d du directeur : les retours avant la fin, le
clignotement ; un nom repris après une fin publiée et une absence d'au moins 30 s est une vie neuve, § 10.4). Retours par tronc annoncé (`node tools/stabilite-structures.mjs
--param sursis=N`, cinq graines de la partie, trois de l'obstacle ; partie, obstacle, partie avec `bruitLongueur` 0,15,
obstacle avec 0,15) : sursis 3 (prototype) 0,46, 0,27, 0,49, 0,87 ; **sursis 5 : 0,34, 0,19, 0,26, 0,43** ; **sursis
10 : 0,15, 0,20, 0,14, 0,09**. Seul 10 tient le critère dans les quatre configurations : c'est la valeur gardée pour les
troncs. Les ponts et charnières la gardent aussi (avec 3, leurs retours montent de 0,26 et 0,24 à 0,32 et 0,27 dans la
partie).
Pour les autres types, un sursis long n'ôte aucun retour et montre longtemps ce qui n'est plus observé (part des passes
d'affichage sans observation, sursis 10 : avancées 45,5 % dans la partie et 52,9 % dans l'obstacle, plexus 52,6 %,
empreintes 16,9 %, boucles 14,8 %, deltas 14,2 %, contre 5,5 % pour les troncs). `sursisCourt` valait 4 (retiré par D5,
qui donne à tous les types le sursis de 10 passes : voir le bilan ci-dessus, et § 10.4 pour les mesures après D5), la plus petite
valeur pour laquelle aucun de ces types ne dépasse 0,2 retour par structure annoncée dans les trois configurations
mesurées d'abord (avec 3, deux avancées sur six reviennent dans l'obstacle, 0,33) ; avec 4, les avancées sont affichées
sans être observées 28,2 % du temps dans la partie, 41,8 % dans l'obstacle, 23,9 % avec le bruit, les plexus 30,8 %, les
empreintes 7,7 %, les boucles 5,3 %, les deltas 5,6 % (§ 10.4).

**Démentis : effet mesuré** (`node tools/stabilite-structures.mjs … --param dementis=0` contre le réglage par défaut,
mesure des contradictions du § 10.4 refaite au tour 2 : la charnière et la boucle sont aussi comptées quand la boucle
passe par le gisement de la charnière ; cinq graines de la partie, trois de l'obstacle). Contradictions affichées entre
une coupe et une boucle (passes × paires) : partie 56 → 0 (dont charnière et boucle 47), obstacle 126 → 0 (dont charnière et boucle
57) ; avec `bruitLongueur` 0,15, aucune, avec ou sans démentis. Tronc et empreinte : aucune sans démentis dans les quatre
configurations (l'empreinte est hors des veines de la passe, § 4 ; avant ce changement, obstacle 20 et partie avec bruit
0,15 28). Le prix : quand l'anneau qui ferme le tour du mur est annoncé, les ponts et charnières en sursis qu'il double
s'effacent, et ils reviennent (sans événement) s'il se rouvre — retours dans la liste visible par vie, sans puis avec les
démentis : obstacle, ponts 0,12 → 0,39 et charnières 0,03 → 0,19 ; partie, ponts 0,25 → 0,26 et charnières 0,19 →
0,24 ; inchangés avec le bruit 0,15 ; troncs inchangés partout (partie 0,15, et 0,14 avec le bruit ; obstacle 0,20,
et 0,09 avec le bruit). L'affichage suit la topologie
observée au lieu de montrer deux affirmations contraires.

**Débordement** : une passe où la détection d'un type est incomplète n'annonce rien de neuf pour lui : les pistes
appariées sont mises à jour ; aucune n'est ouverte, confirmée, ne revient ni ne change de classe ; aucun événement de ce
type. Mais une structure annoncée et absente compte son absence : après le sursis, elle **quitte la liste visible**
(latente) ; sa **fin attend une passe complète** (le débordement peut la cacher sans qu'elle ait disparu : elle garde
son identité si elle revient). Une piste non confirmée, invisible, attend telle quelle. Un débordement durable ne gèle
donc plus rien à l'écran. Les types « du graphe » sont suspendus par un débordement des nœuds ou des segments ; ceux
« des gisements » par un gisement ignoré faute de place **sous une cellule de l'organisme ou de son masque des veines**
(ailleurs il ne change rien à ce que l'organisme montre ; il est compté dans tous les cas) ; la boucle par celui des
faces ; un type par celui de ses candidats ou de ses paires. Un segment dont l'autre bout est un proto-nœud resté sans
nœud (capacité des nœuds pleine) est abandonné. La **réserve des empreintes** ne tronque jamais une empreinte : si elle
est trop petite, une piste ancienne vue à la passe garde la plus petite de ses deux empreintes (les anciennes tenaient,
la somme tient encore) et une piste ouverte à la passe qui ne tient pas est abandonnée sans événement. Chaque
débordement est compté dans l'état (cumul et dernière passe, `tableauDeBord().debordements` et `debordementsPasse`) ; un
essai déborde exprès chaque capacité (`tests/structures-suivi.test.mjs`).

## 6. Le tableau de bord (`tableau.js`)

À chaque passe : cellules, débit puisé, nœuds, segments, bouts, jonctions, composantes, cycles (segments − nœuds +
composantes), longueur et volume des veines, gisements vivants, touchés et reliés (dans la composante principale),
fragments (composantes du corps sans cœur ; sans aucun cœur, composantes moins une ; **0 quand le corps est mort**), cœur sur le réseau, maillage α de la
composante principale ((E − V + 1) / (2V − 5)) et de son ossature, fragilité (part de la longueur de l'ossature dans
des ponts qui isolent un gisement) et fragilité des liaisons.

Les **chemins entre gisements** (plus courts chemins de moindre résistance Σ L/D sur l'ossature de la composante
principale, depuis chaque terminal ; arbre couvrant minimal des terminaux sur les distances entre gisements) donnent le
coût, la longueur, le détour, le détour hydraulique, la résistance moyenne et la **dépendance au cœur** (part des paires
de gisements dont le plus court chemin passe par le nœud du cœur). Ils ne sont recalculés que si l'ossature a changé
(signature de sa forme, de ses terminaux, du nœud du cœur et de l'empreinte des murs, ou dérive de sa résistance
totale de plus de `tableauDerive`, 5 %) **et** au plus une passe sur `tableauPeriode` (5) ; l'empreinte des murs (indices
des cellules murées, mélangés : un balayage de la maille) n'est lue que les passes où le calcul est dû, et les
distances entre gisements gardées en cache sont refaites quand elle change, l'index des sites (amas de gisements
collés, § 2) à la passe suivante — un mur posé ou retiré en cours de partie,
par n'importe quel code, compte au plus `tableauPeriode` passes plus tard, et un monde et sa copie restaurée calculent
les mêmes chemins ; entre deux calculs, leurs sommes gardées dans
l'état servent avec les grandeurs courantes (`calculChemins` : tic du dernier calcul). Le parcours depuis un terminal
s'arrête dès que les terminaux suivants et le cœur sont fixés. Terminaux : les gisements de la composante principale,
au plus `maxTerminaux` (128 : le graphe maillé au pas 5 en a 89 ; un calcul des chemins y coûte 1,8 à 2,6 ms, et 8,7 à
9,5 ms pour 341 gisements, d'où la borne). **Au-delà**, les chemins entre une partie des gisements mentiraient sur le
réseau (sur 4 terminaux pris parmi 7, la dépendance au cœur tombait de 0,8 à 0 et déclenchait un faux record) : le
coût, la longueur, les détours, la résistance moyenne, `acm` et la dépendance au cœur restent **indéfinis**, leur cache
est oublié, et le débordement des terminaux est compté ; les mesures linéaires (maillage, fragilité…) restent.
Pendant un débordement du graphe ou des gisements de l'organisme, les mesures portent sur la partie retenue
(`debordementsPasse` le dit).

Une mesure indéfinie vaut −1 dans l'état et `null` dans l'API : moins de deux gisements reliés ; pour la dépendance au
cœur, cœur hors de l'ossature de la composante principale (hors du réseau, ou sur une branche élaguée) — elle ne
déclenche alors aucun événement.

## 7. Les événements

Publiés par `publier(monde, 'structure', …)`. Données : `{ genre, org, id, numero, structure, classe, poids, depuis,
date, duree, valeurs }` ; `depuis` et `date` en tics, `duree` en secondes ou `null`, `valeurs` = attributs de la dernière
observation (et `partLissee` pour un tronc), plus une valeur propre au genre.

| genre | quand | poids | `date` | valeur propre |
|---|---|---|---|---|
| premier | première confirmation d'un type pour l'organisme | 1 | la passe | — |
| naissance | confirmation suivante | poids du type (1 à 3) | la passe | — |
| retour | une piste latente revient, ou une confirmée reprend l'identité d'une latente, ou le nom réservé d'une structure finie (§ 5) | 3 | la passe | `absence` (s, depuis la dernière observation) |
| classe | changement de classe tenu `classeDelai` passes | poids de la classe | la passe | `avant` (classe d'avant) |
| fin | une confirmée finit (après sursis et mémoire) | 3 si elle a vécu moins de `finCourte` (30 s), sinon poids du type | **la dernière observation** | `cause` pour un fragment : `reuni` (au moins la moitié de ses cellules encore à l'organisme) ou `mort` ; `duree` = dernière observation − naissance |
| reseau | record du tableau de bord (`structure`, `id` : null) | 1 | la passe | `valeurs = { mesure, niveau, valeur }` |

Records du réseau, avec hystérésis : gisements reliés (au moins 2, nouveau maximum tenu 3 passes) ; décentralisation
(dépendance au cœur sous 0,70 puis sous 0,55, tenue 5 passes, au moins 4 gisements reliés) ; maillage (α ≥ 0,05, 0,1,
0,2, tenu 5 passes, au moins 8 nœuds dans la composante principale). Une passe où la mesure est indéfinie, ou sous son
minimum de gisements ou de nœuds, **interrompt** la tenue (elle recommence à zéro). Un débordement rend les mesures
partielles, donc suspend leurs records et interrompt leur tenue : celui du graphe (nœuds, segments), les trois ; celui
des gisements que touche l'organisme, les gisements reliés et la dépendance ; celui des terminaux, la dépendance.

## 8. L'API en lecture (`api.js`, exportée par `structures/index.js`)

- `lireStructures(monde, org, sortie)` : remplit `sortie` (objets réutilisés) avec les structures visibles (confirmées,
  y compris en sursis ; pas les latentes), dans l'ordre des types puis de création : `{ id, numero, type, classe, depuis,
  vu, age, manques, fort, partLissee, nCellules, cellules (vue sur les indices de l'empreinte), a (attributs) }` ; rend
  leur nombre, et `sortie.length` vaut ce nombre : rien d'un appel précédent n'y reste (les objets en trop sont mis de
  côté et resservent quand la liste rallonge).
- `tableauDeBord(monde, org, sortie)` : les mesures (`MESURES`), `null` si indéfinies ou avant la première passe, et les
  débordements (cumul, dernière passe).
- `structureSous(monde, org, x, y, rayon, sortie)` : la structure visible dont une cellule est la plus proche de
  (x, y), à distance au plus `rayon` (positif ou nul, éventuellement infini ; égalités : plus petite empreinte, puis
  plus petit numéro), ou `null` ; `sortie` (facultatif) est l'objet rempli et rendu, réutilisable d'un survol à l'autre.
  Rayon négatif, NaN ou absent, coordonnée non finie : `RangeError`.
- `premiereStructure(monde, org, type)` : tic de la première confirmation d'un type, par nom ou par rang entier (−1 si
  jamais) ; nom inconnu, rang non entier ou hors bornes : `RangeError`.
- `installerStructures`, `passeStructures` (§ 1), `TYPES`, `typeDe`, `ENFERME`, `CAPS`, `PARAMETRES`,
  `parametresStructures`, `MESURES`, `DEBORDEMENTS`.

Textes (`src/interface/textes/structures.js`) : `CLASSES` (pour chaque classe : nom, nom avec l'article, genre), `entier`, `decimal`,
`pourcent` (nombres à la française), `decrire(type, classe, attributs, partLissee)`, `decrireStructure(s)`,
`phraseStructure(événement)` (la phrase du journal).

## 9. Capacités

Toutes dans `parametres.js`, dimensionnées d'après `node tools/plafonds-structures.mjs` (plus grand usage vu dans les
parties de référence, la scène avec obstacle, la scène de croissance jusqu'à plus de 7 000 cellules, un disque de
10 000 cellules et les graphes maillés aux pas 8, 6 et 5), avec une marge d'au moins 4 ; chaque débordement est compté
et un essai déborde exprès chacune.

| capacité | valeur | plus grand usage vu |
|---|---|---|
| maxGisements | 512 | 89 (graphe maillé, pas 5) |
| maxNoeuds | 4 096 | 377 |
| maxSegments | 4 096 | 736 |
| maxFaces | 2 048 | 360 |
| maxCandidats | 2 048 | 461 |
| cellulesCandidats | 6 × N | 0,69 × N |
| maxPistes | 1 536 | 373 (et 95 éteintes, scène de croissance) |
| cellulesPistes | 65 536 | 10 712 (disque de 10 000 cellules) |
| maxPaires | 4 096 | 271 |
| maxNoyaux | 64 | 7 (scène de croissance) |
| maxTerminaux | 128 | 89 (graphe maillé, pas 5) ; borne du coût plutôt que marge de 4 : 341 gisements (un à chaque croisement) coûteraient 8,7 à 9,5 ms par calcul des chemins, ils débordent (mesures des chemins indéfinies, § 6) |

## 10. Mesures

Toutes les commandes sont rejouables (`node tools/…`, graine et durée en arguments) et durent moins de deux minutes.
Machine partagée : 4 cœurs, avec des rendus `chrome-headless` (priorité 19) qui en occupent 1 à 3 ; la charge est notée
avec chaque chiffre de coût.

### 10.1 Parité avec le prototype — `node tools/parite-structures.mjs [--details]`

À chaque passe de la partie de référence (graines 7 à 11, 600 s, 3 000 passes), `detecter` du prototype reçoit les
champs du monde porté (adaptateur de noms) et l'on compare les graphes, les structures visibles (nombre par type,
empreintes appariées) et les événements. Par défaut, le portage tourne avec les réglages du prototype là où ils
diffèrent (sursis 3 pour tous les types, pas de démentis, cosinus arrondis, 64 terminaux, tableau recalculé à chaque
passe, pas de nom réservé après la fin) et le prototype reçoit les cellules dans l'ordre des indices.

- Graphe : nœuds et segments identiques à 98,7 % des passes (un nœud et un segment de moins dans 38 et 39 passes),
  faces et composantes à 100 %.
- Structures : pour chacun des dix types, même nombre dans au moins 99,9 % des passes ; toutes les paires appariées sont
  égales à une cellule près, identiques à 99,2 % (troncs), 99,0 % (ponts), 100 % (les autres) ; sans pendant : 3
  présences d'un tronc dans le prototype, 4 d'une fourche, 1 d'un pont et 1 d'une charnière dans
  le portage.
- Événements : 476 de chaque côté, 471 en commun (genre, type, identifiant, poids) ; 9 événements d'empreinte en plus.
- Refaite au tour 2, après les défauts 11, 2 et 3 et la décision 8 e : tous ces chiffres inchangés (l'outil met les
  démentis à 0 avec les réglages du prototype ; aucune partie n'a de gisements collés ni de cadre au coin d'un mur) ;
  `--reglages portage` : 452 contre 476, 238 en commun, comme avant ; `--bruit 0.15` : 432 événements dans le prototype,
  433 dans le portage, 426 en commun.

Chaque écart a sa cause, vérifiée en la retirant :

1. **`reamincir`** (§ 2, étape 7) : sur ces cinq graines, tous les écarts de graphe et d'empreinte, le tronc sans
   pendant et la fourche (annoncée 4 passes plus tôt dans le portage). Sur une copie du portage sans cet ajout,
   graphes, nombres et empreintes sont identiques à 100 % sur les 3 000 passes.
2. **Le temps en secondes du prototype** : il compare `t − t0 ≥ tenue` en décimales (259,9 − 251,9 = 7,999999999999972
   < 8) ; le portage compte en tics entiers. Le pont et la charnière de la graine 11 sont annoncés une passe
   plus tôt dans le portage (tic 2 599 au lieu de 2 609).
3. **L'ordre des cellules** (`--liste corps` : le prototype lit la liste du corps, ordre des naissances) : l'ordre de
   l'amincissement change le tracé du squelette dans 526 passes sur 3 000 (une à quatre cellules), d'où 438 événements
   en commun seulement. Le portage lit toujours les cellules par indice : le résultat ne dépend que de l'état du monde.
4. Un événement « classe » du prototype ne porte pas le type de sa structure ; l'outil le lit dans le préfixe.
5. **La boîte des faces** (§ 3 : elle contient toutes les cellules d'un nœud fusionné, le prototype n'y met que sa
   cellule centrale) : aucun écart sur ces cinq graines, mais un sur la graine 13 avec bruitLongueur 0,15
   (`--graines 13 --bruit 0.15`) : une face de plus pendant 28 passes et une boucle du portage seul (B2, anneau de 65
   cellules autour de vide, 29 passes, tics 5 409 à 5 689), que le prototype annonce 29 s plus tard (tic 5 699). Sans
   `reamincir`, l'écart reste ; avec la boîte du prototype, il disparaît (faces et boucles identiques à 100 % des
   passes). La boîte est gardée : la face est réelle.
6. **Les cellules propres des pistes peintes par-dessus leurs dilatations** (§ 5, défaut 14 : deux structures voisines ne
   se volent plus leurs votes) : graine 9, deux ponts voisins échangent leurs noms (fin de P5 au lieu de P1 au tic
   1 709, retour de P1 au lieu de P5 au tic 1 929), soit 2 événements en commun de moins ; sans cette peinture, 473 en
   commun.

Avec les réglages du portage (`--reglages portage` : 452 événements contre 476, 238 en commun), chaque écart vient d'un
réglage (`--regle` pour l'attribuer) : **sursis 10 et sursisCourt 4** (mesure faite avant D5, qui a retiré `sursisCourt`
et ajouté la fin immédiate, que `--reglages prototype` retire aussi : `finImmediate` 0 ; structures visibles plus longtemps : 9 401
présences de troncs au lieu de 9 090 ; avec le seul nom réservé retiré, 37 retours au lieu de 60 et 302 événements en
commun) ; **nom réservé après la fin** (`memoireNom` 300 : la même structure revenue reprend son nom ; avec les seuls
sursis du prototype, 138 naissances au lieu de 179, 101 retours au lieu de 60, 360 en commun) ; **démentis** : aucun
effet sur ces parties ; sursis, nom réservé et démentis du prototype : 468 en commun ; **tableau de bord recalculé au
plus une passe sur 5, 128 terminaux** : les 3 derniers écarts (de 468 à 471), des records du réseau décalés (graine 10 : 4 passes, graine 11 :
2 passes, graine 7 : 31 passes — la dépendance au cœur gardée en cache baisse 4 passes plus tard, le cœur quitte
l'ossature avant la 5e passe de suite sous 0,55, et le record attend son retour) ; **cosinus de la fourche arrondis** :
aucun effet. Avec bruitLongueur 0,15, mêmes causes :
un tronc de la graine 11 (205 passes) existe dans le portage seul parce que `reamincir` raccourcit sa chaîne d'une
cellule, ce qui fait passer sa part au-dessus de 0,10 trois fois au lieu d'une ; sans `reamincir`, il ne reste que trois
annonces une passe plus tôt (temps en secondes).

### 10.2 Déterminisme — `node tools/determinisme-structures.mjs --graine 7` (et `--graine 9 --bruit 0.15`)

Deux processus jouent la même partie : empreinte de l'état des structures et événements identiques à chaque seconde
(600 s ; 85 événements, 99 avec la graine 9 et bruitLongueur 0,15). Vingt instantanés pris à toutes les phases de la
période de 10 tics, restaurés dans des mondes neufs (créés avec une autre graine) avec un joueur scripté neuf : 20 sur
20 identiques à l'original pendant 600 tics (événements, cellules et hasard à chaque tic, état des structures à chaque
passe, empreinte du monde entier tous les 50 tics et au dernier ; 174 et 195 événements comparés).

### 10.3 Mémoire allouée — `node tools/alloc-structures.mjs [--scene croissance|gelose|jeu]`

La passe est refaite étape par étape et `heapUsed` est relevé autour de chacune (relevé à vide déduit, étapes avec
ramassage écartées). Le code de la passe ne crée aucun tableau ni objet en dehors des événements (aucun `new`, littéral,
fermeture, `push` ou `slice` dans les étapes). Ce qui restait était le fait du moteur, qui met en boîte sur le tas
chaque nombre décimal lu ou calculé dans une fonction qu'il n'a pas encore compilée, ou qu'il vient de désoptimiser.
Trois causes, et leur correction :

- **Une forme d'objet neuve par monde.** Les tableaux de travail étaient un littéral de 266 propriétés ; au-delà de 127,
  le moteur donne à chaque littéral créé une forme neuve : tout le code compilé pour le premier monde se désoptimisait
  sur le suivant (« wrong map » dans toutes les étapes). Ils sont désormais une classe (`travail.js`) : tous les mondes
  partagent une forme (`%HaveSameMap`, essai). De même, les entrées de `TYPES` ont toutes les mêmes propriétés dans le
  même ordre (le suivi lisait `TYPES[t].dilate` sur huit formes et se désoptimisait au premier type nouveau).
- **Du code jamais compilé au début d'une partie.** `chauffe.js` fait tourner la passe, une fois par processus, à la
  première installation, sur un petit monde dessiné et jeté ensuite (boucle autour d'un mur, rival enclos, delta, pont,
  étoile, fourche, plexus, cordon, tissu à empreinte, isthme rompu, fragment sur un gisement en partie épuisé, avancée,
  cœur qui change de place, mur posé puis retiré, débits des deux signes, structures qui naissent, s'éclipsent, finissent
  et reviennent, rival puis corps qui meurent), précédée du même dessin avec des capacités minuscules (débordements).
  Le tableau de bord et les records, presque sans boucle, y sont appelés quatre fois par passe (le moteur ne compile une
  telle fonction qu'après quelques centaines d'appels). Coût : de 230 à 390 ms au chargement (cinq essais, meilleur
  230 ms, médiane 279 ms ; réglage `chauffe` : 0 la retire). Rien n'en reste dans le monde réel (essai : mêmes événements et même état, avec ou
  sans chauffe).
- **Des branches qu'une partie prend pour la première fois.** Le moteur compile une fonction d'après ce qu'il a vu passer ;
  une branche jamais prise y devient une sortie vers l'interpréteur. Le code évite ces branches là où une partie les prend
  à coup sûr : grandeur d'un débit par `Math.abs` (le signe d'un débit, jamais négatif dans le premier dessin, faisait
  sortir `balayer` du code compilé à chaque passe, 202 fois en 400 passes, et le code compilé d'une boucle chaude est
  gardé d'un appel à l'autre), cap d'une avancée lu dans une table, comparaisons de l'assemblage et du suivi faites à
  chaque fois, première piste de même clé cherchée sans sortie de boucle. Les calculs décimaux répétés sont dans des
  boucles ou dans des fonctions appelées des centaines de fois par passe (sections des segments, sommes du tableau de
  bord, toutes les distances entre terminaux dans une seule boucle) : elles sont compilées tôt et le restent.

**Tour 2 (défaut 3, décision 8 c du directeur).** Critère : après la chauffe, sur les 1 000 premières passes de la partie
de référence, au plus 1 Kio par passe en moyenne hors des événements, et pas plus de 10 % de ramassages mineurs que le
corps seul sur 3 000 tics. Le profil d'échantillonnage du tas (passes 0 à 1 000) et `node --trace-opt --trace-deopt`
désignaient des fonctions que la chauffe laissait sans code compilé, ou qu'une première rencontre désoptimisait :

- **L'ordre de la chauffe.** La phase aux capacités minuscules venait en dernier : ses débordements désoptimisaient le
  suivi (`compacter`, `tarjan`, `dementir`, `bilan`), que la partie reprenait sans code compilé pendant 100 à 250 passes.
  Elle vient désormais en premier : le moteur note les chemins des débordements, puis compile la passe sur le dessin
  avec ce qu'il a vu des deux (2 552 → 1 026 Kio, mesure ci-dessous).
- **Des chemins rares écrits sans branche** : paires de types contraires des démentis lues dans des tables, visibilité
  d'une piste sans court-circuit, cellules d'un site lues quelle que soit la cellule (le premier nœud de gisement dans un
  démenti désoptimisait `dementir` vers la 800e passe) ; reprise et nom repris par un seul chemin dans `bilan` (la
  première reprise le désoptimisait vers la 100e passe) ; union des jonctions d'un amas et recherche de racine du plexus
  sans branche (le premier amas, vers la 775e passe) ; conditions des brèches lues sans court-circuit après le test du mur
  (`faces`, vers la 500e passe de la scène à obstacle). Les résultats ne changent pas (empreintes des événements, des
  structures et du tableau de bord identiques sur les douze scènes de l'outil d'empreinte : partie, graines 7 à 11, bruit
  0,15, obstacle 7 à 9, graphe maillé aux pas 5 et 8, croissance).

Mesures du tour 2 (charge de 1,2 à 2,0) :

- **Partie de référence neuve, 1 000 passes** (`alloc-neuve.mjs` du contradicteur, jeune génération de 256 Mio, 894
  passes sans événement) : 522, 605 et 715 Kio en trois essais, soit 584 à 800 octets par passe (2 552 Kio avant, 2,9
  Kio par passe) ; ce qui reste est dans les 300 premières passes (de 900 à 2 700 octets par passe par tranche de 100,
  puis moins de 500) : des fonctions d'une fois par passe ou par liaison compilées tard (`liaison` vers la 225e passe,
  `ponts`, `evenementsReseau`, `etatSites`, `ligneLibre`), la perte de précision des avancées, l'état d'un organisme de
  la partie d'une autre forme que celui du dessin. L'essai (`structures-moteur.test.mjs`, jeune génération de 64 Mio) :
  de 396 à 634 octets par passe sans événement en cinq essais (2 292 avant ; tolérance 1 024, le critère) ; 300
  premières passes, de 274 à 420 Kio (tolérance 840 Kio, le double du pire ; 4 Mio auparavant).
- **Scène à obstacle neuve** (graine 8, 600 passes, 538 sans événement) : 380, 545 et 712 Kio (2 305 avant).
- **Ramassages mineurs sur 3 000 tics** (partie de référence, dix essais de chaque, à tour de rôle ; « sans » : l'étape
  des structures remplacée par une fonction vide après l'installation) : avec la passe, médiane 60,5 (de 45 à 74),
  sans, médiane 59 (de 43 à 75) — l'écart est dans le bruit du corps, dont l'allocation varie d'un essai à l'autre de
  96 à 144 Mo pour la même partie (`--trace-gc`). Mesure sans ce bruit, faite par l'essai : sur ces 3 000 tics, la passe
  (événements compris) alloue de 0,43 à 0,86 % de ce qu'allouent les autres étapes du tic et le joueur (tolérance 1,72 %).
  Ces chiffres de l'essai sont ceux de l'ancienne mesure, corrigée ci-dessous.

**Échec intermittent de l'essai** (« la passe alloue au plus 1 Kio par passe sans événement… » : 1 099 octets par passe
en intégration continue, sur deux cœurs ; 1 090 sous charge à la tâche 12). Deux causes, l'une dans la mesure, l'autre
dans le code ; chacune établie par une expérience (outils jetables, hors du dépôt) avant d'être corrigée.

- **La mesure comptait ce qui n'était pas à la passe.** Elle déduisait de chaque fenêtre un relevé à vide moyen, étalonné
  une fois, au départ, sur 2 000 relevés. Le ramassage majeur qui suit la chauffe, quand il finissait pendant cet
  étalonnage (6 essais instrumentés sur 8, `--trace-gc`), rendait le relevé à vide négatif (de −494 à −940 octets) et
  ajoutait autant à chaque passe et à chaque étape du tic : sur 40 essais (charge de 2,7 à 8,8), de 291 à 1 135 octets
  par passe sans événement, dont 5 au-dessus de 1 024 ; 300 premières passes, de 204 à 562 Kio ; part de la passe dans
  le tic, de 0,45 à 1,32 % (le reste du tic compté de 43,8 à 84,6 Mio). Sur le code corrigé, le premier ramassage après
  la création de la scène tombe chaque fois dans l'étalonnage (relevé à vide de −12 376 à −14 829 octets, de 12 894 à
  15 434 octets par passe sur 12 essais) : cette mesure ne pouvait pas juger le code. Sans ramassage dans l'étalonnage,
  elle penchait dans l'autre sens : le relevé à vide (de 193 à 239 octets) était retranché de chaque fenêtre, alors qu'un
  relevé ne coûte rien en régime établi ((a − z) = 0 dans 114 012 fenêtres sur 115 016) ; les « 300 à 500 octets » d'avant
  sous-estimaient donc la passe d'environ 150 octets (code d'avant ces corrections : de 314 à 383 octets avec l'ancienne
  mesure sans ramassage, 484 avec la nouvelle). S'y ajoutaient le code compilé en
  tâche de fond installé pendant une étape (un objet du tas que l'étape n'alloue pas) et, sous charge, des compilations
  que des passes enchaînées sans attente laissaient en suspens. Mesure de l'essai désormais : trois relevés faits par le
  même appel dans une petite boucle, à vide (z), avant (a) et après l'étape (b), octets (b − a) − (a − z) ; une fenêtre
  où le tas baisse n'est pas comptée (une ou deux par partie : le premier tic du joueur, ramassage de 26 à 32 Mo ; une
  étape du corps entre le 4e et le 8e tic, de 3,0 à 3,6 Mo) ; les compilations en tâche de fond sont attendues et
  installées hors des fenêtres (`%DisableOptimizationFinalization`, `%FinalizeOptimization`). Représentativité : la même
  partie jouée au rythme d'une vraie partie (pause de 20 ms avant chaque passe, sans drapeau ni syntaxe interne) donne de
  459 à 469 octets par passe contre 462, les mêmes octets par tranche de 100 passes à partir de la 400e, de 5 à 9 % de
  moins sur les 100 premières et de 22 à 91 octets de plus de la 301e à la 400e.
- **La passe allouait selon la vitesse des compilations en tâche de fond** (`--trace-opt --trace-deopt`, passes repérées
  par des marques) : trois fonctions, selon le moment où le moteur les compilait pendant la chauffe, restaient sans code
  compilé une partie du début de la partie, et chaque nombre décimal y était mis en boîte.
  - *Chemins jetés avec le monde de la chauffe.* `creerDistances` rendait une fermeture par monde ; le code des chemins
    compilé pendant la chauffe ne connaissait que celle du monde dessiné, et le moteur le jetait avec ce monde (« weak
    objects ») : la partie reprenait les chemins sans code compilé pendant environ 200 passes. Le calculateur est
    désormais une classe (`distances.js`) : mêmes fonctions pour tous les mondes, `calculer` appelé comme une méthode.
  - *Un appel jamais vu dans l'amincissement.* Les tables des voisinages coupés étaient calculées à la première demande ;
    la chauffe faisait ces appels avant que le moteur ne note quoi que ce soit, et `amincir` se désoptimisait au premier
    voisinage coupé inédit de la partie (passe 373, graine 7), puis amincissait sans code compilé pendant 30 passes. Les
    tables sont calculées au chargement (de 12 à 15 ms de plus à l'import d'`extraction.js`). Code du dépôt avant ces
    deux corrections, mesure corrigée : les deux à la fois dans un essai sur 8 (815 octets par passe, 381 Kio sur les 300
    premières, 1,63 % du tic, au lieu de 484, 267 Kio et 1,19 à 1,21 %), la seconde seule dans un essai sur 6 avec un
    délai artificiel de 3 ms par compilation (684 octets par passe).
  - *Deux chemins de l'amincissement pris seulement à la mort des mondes de la chauffe* : la remontée du cœur quand sa
    cellule a été supprimée, et le légataire quand la voisine opposée à la sous-passe manque (10e et 16e passes de la
    mort de chacun des deux mondes). Quand le moteur compilait `amincir` avant la mort du premier monde et n'installait
    ce code qu'après, il en sortait à la mort du second, à la fin de la chauffe, et la partie amincissait sans code
    compilé jusqu'à la 171e passe : 5 essais sur 87 (de 579 à 647 octets par passe, de 364 à 374 Kio sur les 300
    premières, de 1,53 à 1,57 % du tic ; 4 sur 10 avec un délai artificiel de 2 ou 5 ms par compilation,
    `--concurrent-recompilation-delay`). Le légataire est lu dans une table (`LEG`, rang dans `o8` pour chaque voisinage
    et chaque jeu de coupes, calculée au chargement et identique à l'ancienne fonction sur les 12 288 cas) à chaque
    cellule supprimée, et la remontée du cœur lit `par` au moins une fois : `amincir` est compilé une fois pendant la
    chauffe et ne se désoptimise plus. Temps de la passe inchangé (médiane de 0,46 à 0,51 ms des passes 301 à 1 000,
    contre 0,44 à 0,55).

  Les résultats ne changent pas : empreintes des événements « structure » et de l'état des structures identiques avant et
  après sur cinq scènes (partie, graines 7 et 9, bruit 0,15, obstacle 8, croissance).

Mesures après ces corrections (essai, 99 essais : 46 à une charge de 0,6 à 1,5, 53 sous une charge de 5,1 à 14,9 dont
20 sur deux cœurs) : de 456 à 485 octets par passe sans événement (896 passes) ; 300 premières passes, de 256 à 266 Kio
(265 passes) ; la passe pèse de 1,14 à 1,20 % de ce qu'allouent les autres étapes du tic et le joueur (de 33,2 à
33,4 Mio sur 3 000 tics). Aucun essai n'a la signature d'une compilation tardive (0 sur 99, et 0 sur 10 avec le délai
artificiel). Mutations, jamais commises : un tableau de 181 nombres créé à chaque passe (1 512 octets) porte la moyenne
de 1 974 à 1 981 octets et la part à 2,44 % (l'essai échoue) ; un tableau de 69 nombres (600 octets), de 1 079 à
1 112 octets (échec aussi) et de 1,67 à 1,70 %. Restes : de petits écarts d'un essai à l'autre (jusqu'à 29 octets par
passe en moyenne), dont `ajouterAuNoeud` compilé pendant la chauffe ou vers la 352e passe ; avec un délai artificiel de
5 ms par compilation, une fonction compilée tard ajoute environ 144 octets par passe de la 307e à la 700e (moyenne de
512 à 519 octets, 300 premières passes et part du tic inchangées). L'essai des graphes maillés garde l'ancienne façon de
mesurer (relevé à vide étalonné, compilations installées pendant les fenêtres) : totaux par monde de 1,8 à 59 Kio sur 40
essais sous charge (tolérance 64 Kio), de 5,1 à 48,8 Kio sur 16 essais avant ces corrections.

Réserves du contrôle de cette correction (07/12), qui l'accepte :

- `calculer` est une méthode : un appelant qui la détache (`const { dist, calculer } = creerDistances(…)`) ne marche plus
  (« Cannot read properties of undefined »). On écrit `const calc = creerDistances(L, H), dist = calc.dist;` puis
  `calc.calculer(…)`. Ne pas rendre de fonction liée à chaque calculateur : ce serait de nouveau une fonction par monde.
- Un reste rare de dépendance au temps : deux exécutions de variantes instrumentées du code corrigé ont donné 550,6 et
  514,0 octets par passe (passes 401 à 1 000 à 339 octets au lieu de 218), sans que la fonction en cause soit trouvée ;
  les 55 exécutions du script exact de l'essai, sous charge, restent de 456 à 485 octets.
- Angle mort, antérieur à cette correction : `heapUsed` ne voit pas le stockage hors tas des tableaux typés (un
  `Float64Array(200)` créé à chaque passe, 1 600 octets de données, ne monte la moyenne que de 6 octets). Un essai à
  venir devra compter aussi `arrayBuffers` de `process.memoryUsage()`.
- L'intégration continue fixe Node 22. Sous Node 24 (Maglev actif), l'essai passe, mais la part de la passe dans le tic
  monte à 1,59 % pour une tolérance de 1,72 % (de 1,14 à 1,17 % sous Node 22) : à revoir à la prochaine montée de
  version, sans toucher à la tolérance.

Mesures du tour 1 (meilleur et pire de trois essais pour la partie neuve, un essai ailleurs ; charge de 0,2 à 1,6) :

- **Partie de référence neuve** (graine 7, joueur scripté, les 1 000 premières passes, passes sans événement, sonde
  `heapUsed` autour de chaque partie de la passe) : 1 810 Kio en tout, contre 27 948 Kio avant ces corrections ; par
  tranche de 100 passes, 1 114, 9 822, 5 902, 2 180, 721, 467, 213, 226, 480, 264 octets par passe (avant : 44 775,
  57 361, 97 325, 26 342, 20 493, 10 852, 4 246, 53 660, 10 660, 1 264). Sur les 300 premières passes : 2,1 Mio contre
  18,0 Mio (essai : au plus 4 Mio).
- **Après 3 000 tics** (reproduction du défaut, `alloc-passe-jeu.mjs 3000 1000`) : 256 Kio pour 1 000 passes contre
  14 002 Kio ; passes sans événement : moyenne 56 octets (13 931 avant), médiane 22 (2 954) ; par tranche : 369, 56, 41,
  −4, 10, 263, 46, 33, −108, −129. `alloc-structures.mjs --scene jeu --chauffe 3000 --passes 1000` : rien à la précision
  du relevé (−526 octets par passe, relevé à vide surestimé).
- **Scène de croissance** (`--quantite 10 --chauffe 500 --passes 1400`, de 2 027 à 5 447 cellules puis mort jusqu'à
  123) : 2 769 octets par passe en moyenne (29 689 avant), dont 1 349 hors du tableau, du suivi et des événements
  (isthme 812, Tarjan 134, ossature 112, boucle 94, plexus 91) ; par tranche de 100 passes, la sonde donne 994,
  11 433, 7 712, 2 425 et 625 octets par passe de la 50e à la 550e passe, de 80 à 134 de la 550e à la 1 150e, puis de
  592 à 799 pendant la mort.
- **Mondes successifs** (graphes maillés de 120 × 100, trois dans le même processus, passes sans événement après la
  dixième) : médiane de 144 à 192 octets par passe sur les deuxième et troisième mondes (essai : au plus 256).

La cible « 0 octet hors des événements dès la première passe et après une désoptimisation » n'est pas atteinte, et ne
peut pas l'être dans ce moteur : tant qu'une fonction n'est pas compilée, chaque lecture d'un `Float64Array` qui ne
tient pas dans un petit entier crée un objet sur le tas, et le moteur ne compile une fonction appelée une fois par passe
qu'après quelques centaines d'appels. Ce qui reste vient de là : des fonctions d'une fois par passe ou d'une fois par
liaison compilées tard, et des branches rares qu'aucun dessin de la chauffe ne prend encore. Dans la partie de référence
neuve (1 000 passes, graine 7), après les corrections de l'échec intermittent, les désoptimisations des structures
(`node --trace-deopt`), chacune une seule fois par processus et à la même passe d'un essai à l'autre : l'état d'un
organisme de la partie, d'une autre forme que celui du dessin (`majSites`, à la première passe), une perte de précision
des avancées (`avancees`, 53e), un raccord d'assemblage (`assembler`, 351e), une coupe diagonale au coin d'un mur
(`majDeg`, 379e), une empreinte trop courte abandonnée (`chainesEmpreinte`, 413e), `troncs` (441e), une cellule isolée à
l'élagage (`elaguer`, 565e), un renommage par clé (`renommer`, 820e) ; `amincir` (373e) n'y est plus. Le tour 1 en
comptait 11, dont un nom repris (`bilan`) et une liaison de plexus (`plexus`), que le tour 2 a retirés avec ceux des
démentis. Le prototype : 25,8 Kio par passe en médiane en cours de partie dans ses mesures.

#### Lot 0b, tâche 12 : zéro désoptimisation, zéro allocation par passe (cahier du jalon 1, § 7.4)

Mesure de confiance : celle de l'essai `tests/structures-moteur.test.mjs` (partie de référence neuve, graine 7, joueur
scripté, 1 000 passes ; trois relevés de `heapUsed` par le même appel, compilations en tâche de fond installées hors des
fenêtres). Six exécutions, deux à la fois : 897 des 899 passes sans événement à 0 octet (médiane 0), aucune passe non
nulle après la 300e, 640 octets en tout sur les 300 premières (deux passes de la première centaine, 408 octets au plus),
0,7 octet par passe en moyenne ; la passe, événements compris, alloue 51 Kio pendant les 3 000 premiers tics, le reste du
tic 44,3 Mio. Avant les dernières corrections de la tâche : 15 passes de 400 à 960 octets après la 300e (6 640 octets) ;
au début du lot, de 456 à 485 octets par passe en moyenne (mesure de l'essai). L'essai l'exige désormais : médiane nulle
et plus un octet après la 300e passe (il échoue sur le code d'avant ces corrections : 15 passes, 6 640 octets).

Ce que chaque correction a retiré (trouvé par la mesure étape par étape, puis par les traces du moteur : `--trace-opt`,
`--trace-deopt`, `%GetOptimizationStatus`, profil d'échantillonnage du tas sur une fenêtre de passes) :

- **Démentis.** La visibilité des pistes était lue par une petite fonction appelée de trois endroits de `dementir`, que
  le moteur n'intégrait pas toujours : elle tournait sans être compilée (« baseline »), chaque case lue mise en boîte
  (5 Kio sur onze passes vers la 450e). Elle est lue une fois, au début de `dementir` (`X.visibles`).
- **Index des sites.** `majSites` rend la main dès sa première ligne quand rien n'a changé ; le moteur, qui compte les
  instructions exécutées, ne la recompilait qu'à la première passe d'une partie (2,7 Kio sur les dix premières passes).
  Le rodage refait l'index toutes les seize passes, comme les distances entre gisements et les chemins du tableau de bord.
- **Annonces du réseau.** Les deux passes d'essai d'un monde neuf (`essaiReseau`), qui créent les objets des annonces
  sans les publier, ne servent plus après la chauffe, dont les mondes les ont déjà faites (1,2 Kio sur deux passes).
- **Moyennes de coordonnées** (avancées, isthmes). Elles passaient par une petite fonction de division, intégrée ou non
  selon le moment où le moteur compilait `avancees` : deux parties neuves sur six allouaient 1,5 Kio de plus sur leurs 300
  premières passes, puis 32 octets dans deux passes. Les deux entiers passent par un tableau de décimaux (`X.quot`) :
  la division ne voit que des décimaux, mêmes valeurs au bit près ; six parties sur six sont ensuite identiques.
- **Amincissement après une coupe.** Le coin d'une équerre, redevenu simple quand l'élagage coupe l'éperon qui y était
  attaché, n'était jamais retiré pendant la chauffe : `reamincir`, compilé vers la 375e passe, allouait de 3 à 4 Kio
  avant. Le rodage a une branche en équerre avec un éperon d'une cellule à son coin (une cellule retirée par passe).
- **Événements.** L'objet est écrit d'un seul tenant dans l'ordre des champs de `publier` (qui le recopiait champ par
  champ), chaque case de la piste lue une fois, et les formes de l'objet `valeurs` sont préparées au chargement (champs
  quelconques : un nombre y est rangé tel quel, sans boîte à part) : de 1,3 à 1,7 Kio par événement à de 0,4 à 0,8 Kio.
- **Branches rares sans court-circuit** (le premier cas d'une partie ne désoptimise plus la fonction) : chaînes fermées
  des troncs, chaîne d'empreinte trop courte, brin isolé à l'élagage, garde des faces nourries, dilatation au bord de la
  maille dans l'appariement ; distances des paires neuves calculées dans le code compilé des chemins (`ligneLibre` en
  entiers) ; `visee` d'une scène rangée en petit entier (un décimal changeait la forme de l'état de l'organisme).

Désoptimisations des structures après le tic 0 (`--trace-deopt`) : aucune dans la partie de référence (graine 7,
10 000 tics), la scène de croissance (graine 5, 12 500 tics, trois traces), la partie graine 1 et l'exploration graine 8
(`tests/tic.test.mjs`, corps seul puis avec la passe, quatre essais dont l'appel au tic 3 000). Le tic seul, sur 5 000 tics
après 2 000 de chauffe (`tools/alloc.mjs --structures`, mesure 2) : 69 672 octets pour 213 événements publiés dont 86 des
structures (partie graine 1 ; corps seul : 14 000 octets pour 127 événements), 2 320 octets sans aucun événement des
structures (exploration graine 8 ; corps seul : 128) ; avant la tâche, 313 504 octets (cahier), puis 322 656 sur le code
d'avant (même essai).

Chauffe : 0,83 s en médiane au chargement (de 0,68 à 0,97 s, sept essais entrelacés) contre 0,27 s (de 0,24 à 0,31 s)
pour la v2 (80bce8e) ; le rodage en prend de 0,43 à 0,68 s (5 000 passes d'environ 90 µs). Une seconde installation dans le
même processus : de 6 à 10 ms, comme la v2.

Restes :

- Scène de croissance (graine 5, jusqu'à la mort du corps, 687 passes sans événement) : dans quatre exécutions sur six,
  685 passes à 0 octet, deux passes non nulles dans la première centaine (6 Kio, dont une de 5,6 Kio) ; dans les deux
  autres, de 15 à 16 Kio de plus sur une vingtaine de passes entre la 1 000e et la 1 100e, pendant que le corps meurt,
  sans désoptimisation (trois traces) et sans que la fonction en cause soit trouvée (la mesure étape par étape, qui
  change les compilations, ne le reproduit pas en quatre exécutions). Le même reste apparaît sans la branche en équerre
  du rodage (deux exécutions sur six).
- `tools/alloc-structures.mjs` reste bruité : ses 25 relevés de la ligne « tableau, suivi et événements » sont pris dans
  la même fenêtre, et son relevé à vide s'étalonne mal (jusqu'à −349 octets par passe dans la partie de référence). Sa
  scène de croissance donne 673 octets par passe en tout (v2 : 4 428), « hors tableau, suivi et événements » −65 (v2 :
  2 969) et 210 dans les passes sans événement (v2 : 360) : la mesure de l'essai ci-dessus tranche.

#### Lot 0b, tâche 13 : sursis selon D5 (cahier du jalon 1, § 7.4)

La règle est décrite au § 5 (bilan). Essais (`tests/structures-suivi.test.mjs`, vus échouer sur le code d'avant : une
avancée absente devenait latente à la 5e passe, un tronc tranché restait visible, en sursis) : un tronc tranché (coupe
de 3 cellules au milieu d'une veine de 15) et le pont qu'il portait sortent de la liste à la passe suivante, leurs fins
datées de leur dernière observation, alors que la même absence sans coupe garde le tronc visible ; une diagonale de leur
veine fermée par une cellule d'un autre organisme fait de même ; une avancée absente 10 passes reste visible, latente à
la 11e, finie à la 26e ; un pont absent 55 passes reste latent, fini à la 56e (le tronc de la même veine à la 26e) ;
chaque fin est datée de la dernière observation. Chacune des deux parties de la fin immédiate est nécessaire à un essai :
sans les cellules, l'essai du tronc tranché échoue ; sans les arêtes, celui de la diagonale fermée.

Deux effets dans la chauffe et le moteur. L'avancée du rodage, qui meurt et renaît par cycles de 8 passes, finit
désormais à chaque cycle et renaît sous un nom neuf (640 naissances et 643 fins d'avancées dans la chauffe, au lieu de 16
naissances, 18 fins et 624 retours) ; evenement, appelé deux fois plus, y est compilé par le moteur, sur ces seules avancées : son écriture de
la part lissée, réservée aux troncs, n'avait alors rien vu, et la première annonce d'un tronc d'une partie le
désoptimisait (exploration graine 8 avec un appel au tic 3 000 : trois essais sur quatre, au tic 3 292). Toutes les
valeurs d'un événement passent désormais par la même écriture (NOMS_EVENEMENT : les attributs, puis la part lissée d'un
tronc) : aucune désoptimisation sur six essais, ni dans la partie graine 1 (trois essais) ni dans l'exploration graine 8
sans appel (deux essais).

Constat, hors du lot : la squelettisation lie les cellules 8-voisines du masque sans lire l'ouverture des diagonales
qu'un autre organisme ferme (seuls les coins de mur sont lus : `coupesDe`, extraction.js). Une diagonale d'un tronc
fermée par une cellule d'un rival ne coupe donc pas le tronc aux yeux de la détection : il reste observé (14 cellules,
trois passes de suite, dans le monde dessiné de l'essai) et la fin immédiate, qui ne vaut que pour une structure
absente, ne joue pas.

#### Lot 0b, restes du contrôle des structures (cahier du jalon 1, § 7.4)

- **Démentis par le nœud entier.** À l'assemblage, le nœud d'un site absorbe les jonctions voisines reliées à son disque
  par un segment court ; `dementir` ne lisait du nœud que le disque (`siteCells`), et une boucle qui passe par une jonction
  absorbée peut commencer à trois cellules du disque, hors de la dilatation de 2 de la charnière (contrôle : obstacle,
  graine 8, CH1 aux tics 5 059 et 5 069). `assembler` chaîne désormais les cellules de chaque nœud (ses proto-nœuds et
  les cellules de ses segments internes : `ncTete`, `ncSuiv`, tableaux de travail), et `etendre` (suivi.js) fait valoir à
  une cellule de nœud le disque de son site et ces cellules, dans l'empreinte en sursis comme dans celle de la structure
  observée (§ 5). Essai dessiné d'après la reproduction du contrôle (structures-suivi.test.mjs, « une charnière sur un
  gisement et une boucle par une jonction que son nœud a absorbée ») : J de rayon 2, jonctions KN et KS à deux cellules
  du disque, absorbées, veines des autres gisements qui en partent en diagonale (boucles à trois cellules du disque) ou à
  l'horizontale. Avant la correction, sens 1 (la charnière en sursis, trois boucles fermées) : 5 passes où charnière et
  boucles sont affichées ensemble en diagonale, aucune à l'horizontale (déjà vue par le disque dilaté de 2) ; sens 2 (la
  veine nord coupée : J redevient une charnière, sans pont ; la boucle nord, en sursis, passe par KN) : 2 passes dans les
  deux variantes (la boucle n'est dilatée que d'une cellule). Après : aucune. Essai de partie demandé par le cahier
  (structures-parties.test.mjs : obstacle, graines 7 à 9, 600 s ; nœud lu dans les tableaux de l'extraction, sans le
  suivi, une boucle « passe par le nœud » quand une de ses cellules est à au plus une cellule du disque ou d'un proto-nœud
  absorbé) : aucune paire en contradiction, avant comme après la correction ; paires charnière–boucle affichées, dont
  par le nœud, et dont l'une en sursis : graine 7, 60, 54, 0 ; graine 8, 813, 411, 42 ; graine 9, 438, 78, 0, mêmes
  nombres avant et après. Le même critère, sur le code du contrôle (`v2-structures` à 738c4e9, graine 8), trouve les 2
  passes du contrôle (CH1 en sursis, 6 et 7 passes d'absence, sur B2 observée, nœud de 16 cellules) : le cas ne se
  reproduit plus sur le code du lot, et l'essai dessiné le garde.
  Désoptimisations après le 1 000e tic, passe comprise : aucune sur l'obstacle (graines 7 à 9) ni sur la partie (7 et 9) ;
  sur la partie graine 8, `reprendre` au tic 2 200, déjà là avant ce changement (régression de la tâche 13, ci-dessous).
- **Régression de la tâche 13, corrigée.** La chauffe ne fait plus aucune reprise d'identité (son avancée finit et renaît
  au lieu de revenir), et la première reprise d'une partie désoptimisait `reprendre` (partie de référence graine 8, tic
  2 200, « Insufficient type feedback for unary operation » : le compte des cellules communes n'avait jamais été
  incrémenté ; rien à 7b74fba, la tâche 12). Le compte et le choix de la meilleure piste sont écrits sans branche ;
  l'essai de désoptimisation du tic (tic.test.mjs) joue aussi la partie graine 8, et échouait avant. Balayage après la
  correction (`desoptimisations` de tools/desopt.mjs, passe comprise, 6 000 tics, après le 1 000e) : aucune dans les
  fonctions de la passe, partie graines 1 à 12, exploration graines 1 à 5 et 7 à 9, deux organismes, deux nutriments,
  gélose, réseau, obstacle et partie des essais de structures graines 7 à 9. Restent, hors de la passe et sans elle
  aussi (corps seul) : `enterrer` (exploration graine 7, tic 2 200), `coeursProvisoires` (deux organismes, tic 5 500 ;
  réseau, tic 4 600, avec `surGisement`).
- **Un gisement épuisé reste un site** (décision du directeur) : § 2, § 11 ; essai « un gisement épuisé reste un site »
  (structures.test.mjs), qui passe d'emblée (il fixe le comportement que la décision garde) et échoue si `ancrer`
  n'ancre que les cellules encore nourricières.
- **Retours dans la lecture stricte** : § 10.4 (tableau « Lot 0b »). **Coût (J1-13b)** : mesure entrelacée contre `v2`,
  au meilleur essai et en médiane, § 10.5 (« Lot 0b »).

### 10.4 Stabilité — `node tools/stabilite-structures.mjs --scene jeu|obstacle [--bruit 0.15]`

Mesures après 30 s, à chaque passe ; persistance du squelette dans les deux sens (cellules de t + 1 présentes à une
cellule près dans t, et l'inverse), contre la base « seuil seul » (sans hystérésis, fermeture, élagage ni fusion).
Définitions de l'outil : une **renaissance** est l'annonce, sous un nom neuf, d'une structure du même type qui recouvre
à 30 % (à une cellule près) la dernière empreinte d'une structure finie au plus 20 s plus tôt ; un **retour** est la
réapparition d'une identité dans la liste visible avant sa fin (le clignotement de la consigne 5 f), compté par vie
(une vie : une annonce, ou un nom repris) ; un **nom repris** est un retour après la fin (nom réservé, § 5) ; une
**contradiction affichée** est une paire pont et boucle, ou tronc et empreinte, visibles ensemble sur une cellule
commune, ou une paire charnière et boucle visibles dont l'une est en sursis, la boucle passant par le nœud de la
charnière (une cellule de la boucle à au plus 2 cellules de celle de la charnière ou, sur un gisement, d'une cellule du
gisement) (passes × paires ; une charnière et une boucle observées toutes deux sont comptées à part, elles ne se
contredisent pas).

**Retours et noms repris : décision 8 d du directeur** (06/12). Le critère de 0,2 par tronc compte les retours avant la
fin (le clignotement) ; un nom repris après une fin publiée et une absence d'au moins 30 s est une vie neuve, pas un
clignotement ; la table garde les deux colonnes. L'outil compte l'absence d'un nom repris de deux façons : depuis la
dernière observation (l'absence que publie l'événement « retour ») et hors de la liste visible (plus courte du sursis,
quand la structure a été montrée en sursis). Depuis la dernière observation, aucun nom n'est repris en moins de 30 s dans
les quatre configurations : tous sont des vies neuves, et les retours par vie de tronc sont ceux de la table (0,15, 0,14,
0,20, 0,09). Hors de la liste, un tronc de la partie et un de l'obstacle (graine 7, 25 s) reviennent en moins de 30 s ;
comptés comme des retours, les retours par vie de tronc seraient de 0,17 et 0,25 (entre parenthèses dans la table) :
lu ainsi, l'obstacle sans bruit dépasse 0,2 (6 retours pour 24 vies au lieu de 5 pour 25). La colonne « < 30 s liste,
vue » de l'outil donne les deux comptes, par type ; ponts et charnières n'ont aucun nom repris en moins de 30 s (leur fin
vient 55 passes après la dernière observation).

**Lot 0b : retours par vie dans la lecture stricte** (décision du directeur, cahier du jalon 1, § 7.4 : un nom repris
moins de 30 s après sa sortie de la liste visible est un retour, l'absence comptée depuis la sortie de la liste). L'outil
ne voyait plus aucun événement depuis la tâche 6 du lot 0b : il ne gardait que ceux des tics multiples de 10, et la passe
de l'organisme 1 a lieu aux tics ≡ 1 (« troncs annoncés 0 ») ; il les accumule désormais jusqu'à sa mesure. Après la
tâche 13 et les restes du contrôle, graines 7 à 9, 600 s, bruit 0 (`node tools/stabilite-structures.mjs --scene
obstacle|jeu --graines 7,8,9`), retours par vie dans la lecture stricte (entre parenthèses, l'absence depuis la dernière
observation) :

| scène | troncs (annoncés, retours, noms repris < 30 s hors de la liste) | ponts | charnières |
|---|---|---|---|
| obstacle | 0,04 (0,04) — 22, 1, 0 | 0,22 (0,22) — 29, 7, 0 | 0,22 (0,22) — 27, 7, 0 |
| partie de référence | 0,32 (0,22) — 25, 6, 2 | 0,14 (0,14) — 36, 6, 0 | 0,22 (0,22) — 25, 7, 0 |

Le même outil, corrigé de même, sur le code de la tâche 12 (7b74fba, avant D5) : obstacle identique ; partie, troncs
0,32 (0,22), ponts 0,19 (0,19), charnières 0,22 (0,22). D5 et les démentis par le nœud entier n'ajoutent donc aucun
retour (un pont de moins dans la partie). Le critère de 0,2 retour par tronc annoncé n'est pas tenu dans la partie sur
ces trois graines, lu strictement (0,32 : deux troncs repris moins de 30 s après leur sortie de la liste, comptés comme
des retours), ni sans cette lecture (0,22) ; il l'est dans l'obstacle. Au contrôle (code de 738c4e9, autres mesures), les
charnières donnaient 0,19 avec les démentis étendus, le tronc 0,25 dans l'obstacle.

| scène | nœuds par passe (variation) | persistance t→t+1 / t+1→t | base seuil seul | troncs < 15 s | renaissances troncs / ponts / charnières | noms repris troncs / ponts / charnières | retours par vie de tronc (absence hors de la liste) | contradictions affichées (charnière et boucle observées toutes deux) | événements / min |
|---|---|---|---|---|---|---|---|---|---|
| jeu, 5 graines, bruit 0 | 15,3 (0,20, 1,3 %) | 99,60 / 99,89 % | 99,39 / 99,76 % | 0 % | 0 / 0 / 0 % | 3 / 19 / 15 | 0,15 (0,17) | 0 (257) | 9,2 (1,74 majeurs) |
| jeu, 5 graines, bruit 0,15 | 13,5 (0,17, 1,3 %) | 99,64 / 99,92 % | 99,40 / 99,77 % | 0 % | 0 / 0 / 0 % | 5 / 9 / 7 | 0,14 (0,14) | 0 (3) | 8,3 |
| obstacle, 3 graines, bruit 0 | 12,2 (0,15, 1,3 %) | 99,64 / 99,90 % | 99,30 / 99,65 % | 0 % | 0 / 0 / 0 % | 4 / 5 / 7 | 0,20 (0,25) | 0 (91) | 7,7 |
| obstacle, 3 graines, bruit 0,15 | 11,4 (0,14, 1,2 %) | 99,63 / 99,91 % | 99,55 / 99,86 % | 0 % | 0 / 0 / 0 % | 2 / 1 / 1 | 0,09 (0,09) | 0 (0) | 6,7 |

Repères du prototype : persistance ≥ 99 % (tenu), troncs de moins de 15 s ≤ 12 % (tenu), renaissances ≤ 6 % (tenu,
tous les types, quatre configurations). La part des passes d'affichage sans observation (sursis) est donnée au § 5.

**Renaissances de ponts et de charnières : la cause.** Sans le nom réservé (`--param memoireNom=0`), elles étaient de
12,3 % (9 sur 73) et 10,2 % (6 sur 59) dans la partie de référence sans bruit, dont 8 sur 9 et 6 sur 6 sur les mêmes
cellules (au moins 80 % de chaque empreinte à une cellule près de l'autre), après une absence plus longue que le sursis
et la mémoire des coupes (10 + 45 passes). Exemple, graine 11 : la veine du gisement G1 reste dans le squelette mais
n'est plus reliée au réseau du tic 2 129 au tic 2 759 (le nœud qui la reliait devient un bout, la liaison sort de
l'ossature) ; P1, vu pour la dernière fois au tic 2 119, finit (fin publiée au tic 2 679), et la même veine redevient un
pont, annoncé P10 au tic 2 839 sur les mêmes 10 cellules. Pour le joueur, le nom changeait sur une veine immobile. Ces
taux dépendent aussi de la fenêtre de mesure : la fin est publiée sursis + mémoire après la dernière observation, et
une renaissance n'est comptée que si l'annonce suit la fin de moins de 20 s ; avec un sursis de 3, la fin est publiée 7
passes plus tôt, les mêmes retours tombent hors de la fenêtre et les taux sont de 4,1 % et 3,4 % (outil
`renaissances.mjs` du contradicteur, `--param memoireNom=0 --param sursis=3`). Avec le nom réservé (§ 5), la même veine
reprend son nom (« le pont P1 réapparaît ») : 19 noms de ponts et 15 de charnières repris dans la partie de référence
(absence médiane 69 et 75 passes), aucune renaissance ; la liste visible ne change pas (mêmes sorties, mêmes retours
par vie : 0,15 par tronc, 0,26 par pont, 0,24 par charnière), seuls les noms changent.

### 10.5 Coût d'une passe — `node tools/cout-structures.mjs --scenes jeu|gelose|maille [--tailles …] [--pas …]`

Seule la passe est chronométrée (ramassages compris). Chaque mesure : 5 essais, chacun dans un processus neuf ; on donne
la médiane des essais et, entre parenthèses, le meilleur. **Toutes les passes comptent**, la première comprise ; la
première minute (60 passes) est aussi donnée à part, puis la suite (l'outil écartait auparavant les 30 premières
passes du graphe maillé). Les mesures ci-dessous sont faites avec la chauffe du § 10.3 (code de la passe compilé avant
la première seconde de jeu).

**Cibles : décision 8 b du directeur (06/12), qui reprend la directive D12 de la conception finale** et remplace les
cibles du cahier et de la consigne 6 : passe d'un seul tenant, au plus 1,5 ms en moyenne et 5 ms au pire vers 2 000
cellules ; au plus 4 ms en moyenne et 99e centile au plus 10 ms sur le graphe maillé au pas 5 ; chauffe des fonctions au
démarrage (`chauffe.js`, § 10.3) ; le décalage entre organismes reste. Rien n'est étalé sur plusieurs passes :
l'étalement est le repli du J2, seulement si le budget du fil principal casse. Les mesures du contrôle du tour 1 tiennent
ces cibles (graphe maillé : moyenne 3,78 ms, 99e centile 7,88 ms ; disque de 2 217 cellules : moyenne 0,99 ms, pire
1,71 ms) ; le code ne change que si une correction du tour 2 fait repasser une mesure au-dessus d'une cible.

**Tour 2 : aucune correction ne fait repasser une mesure au-dessus d'une cible.** Mesures entrelacées
(`node tools/cout-entrelace.mjs --base <arbre de fbc3da8> --scene maille|gelose|jeu --essais 5`) de la base (fbc3da8,
avant le tour) et de l'état final (après la décision 8 e) : un essai de chacune à tour de rôle, chacun dans un processus
neuf (`cout-structures.mjs --une` de son arbre), 5 essais de chaque par série, charge relevée avant chaque essai (des rendus chrome-headless,
priorité 19, prenaient 1,6 cœur sur 4 pendant les deux séries, et d'autres processus un cœur de plus pendant la
première) ; médiane des 5 essais, entre parenthèses le meilleur, puis le pire des 5 :

| scène | série, charge | version | moyenne (ms) | 99e centile | pire passe |
|---|---|---|---|---|---|
| graphe maillé, pas 5, 300 passes (9 845 cellules) | 1re, 5,9–6,3 | base | 4,36 (3,78) | 16,3 (13,2) | 33,3 (26,1) ; 55,8 |
| | | final | 4,28 (3,75) | 11,4 (9,89) | 20,3 (12,8) ; 24,0 |
| | 2e, 3,5–3,6 | base | 4,12 (3,86) | 13,6 (12,3) | 23,9 (16,0) ; 29,6 |
| | | final | 4,10 (3,00) | 8,17 (7,08) | 14,4 (12,9) ; 15,0 |
| — 2e série après la première minute (240 passes) | | base | 3,94 (3,65) | 8,25 (6,43) | 9,52 (6,58) ; 10,7 |
| | | final | 4,00 (2,91) | 7,63 (5,27) | 8,17 (5,36) ; 10,1 |
| disque sur gélose, 2 217 cellules | 1re, 4,5–4,9 | base | 0,973 (0,903) | 5,06 (1,71) | 5,06 (1,71) ; 9,63 |
| | | final | 0,904 (0,792) | 1,64 (1,60) | 1,64 (1,60) ; 9,35 |
| | 2e, 3,1–3,5 | base | 1,13 (0,969) | 2,27 (1,56) | 2,27 (1,56) ; 6,05 |
| | | final | 0,909 (0,902) | 1,86 (1,65) | 1,86 (1,65) ; 3,11 |
| partie de référence, graine 7, 600 s (436 cellules en moyenne, 918 au plus) | 1re, 4,5–5,0 | base | 0,353 (0,326) | 2,29 (0,815) | 5,25 (2,53) ; 8,53 |
| | | final | 0,290 (0,275) | 0,802 (0,572) | 3,75 (0,637) ; 9,53 |
| | 2e, 3,3–3,5 | base | 0,374 (0,317) | 0,855 (0,697) | 4,22 (3,65) ; 19,1 |
| | | final | 0,340 (0,318) | 0,844 (0,562) | 4,34 (1,99) ; 5,67 |

- Vers 2 000 cellules (disque de 2 217 cellules) : moyenne ≤ 1,5 ms **tenue** (0,90 et 0,91 en médiane) ; pire ≤ 5 ms
  **tenu** en médiane des essais (1,64 et 1,86 ms) et dans les 5 essais de la 2e série (3,11 au plus) ; dans la 1re
  série, un essai sur 5 a une passe de 9,35 ms, comme la base (9,63), pendant que d'autres processus prenaient un cœur
  entier et que le calcul pur témoin de l'essai voyait des trous de 2,4 ms.
- Graphe maillé au pas 5 : 99e centile ≤ 10 ms **tenu** dans la 2e série (8,17 en médiane, aucun essai au-dessus :
  9,70 au plus), pas en médiane dans la 1re, sous une charge de 6 (11,4 ; 9,89 au meilleur) ; moyenne ≤ 4 ms **à la
  limite** : 4,10 et 4,28 en médiane, 3,00 et 3,75 au meilleur essai, 2 essais sur 5 sous 4 ms dans la 2e série — la base
  fait de même (4,12 et 4,36) : c'est la charge, pas une correction du tour (mesure du contrôle : 3,78).
- Partie de référence (436 cellules en moyenne : sous la taille des cibles) : moyenne 0,29 à 0,34 ms, 99e centile 0,80
  à 0,84, pire passe 3,75 et 4,34 ms en médiane des essais (9,53 et 5,67 au pire), quand le calcul pur témoin voit des
  trous de 1,6 à 8,6 ms ; à charge 1,5 à 1,7, au tour 1 : 0,86 à 1,56 ms (tableau ci-dessous).

**Lot 0b (cahier du jalon 1, § 7.4, J1-13b) : mesure entrelacée contre `v2`.** Base : `v2` à 80bce8e (sans les lots 0a
et 0b), extraite par `git archive` ; autre : j1-corps à 73e1f8d (tâches 12 et 13 et restes du contrôle). Commandes :
`node tools/cout-entrelace.mjs --base <arbre de 80bce8e> --scene maille --essais 7`, puis `--scene gelose --essais 7`,
puis `--scene jeu --essais 5`. Médiane des essais, entre parenthèses le meilleur essai, puis le pire des essais ; charge
(moyenne sur une minute, 4 cœurs) relevée avant chaque essai :

| scène | charge | version | moyenne (ms) | 99e centile | pire passe | ramassages par essai |
|---|---|---|---|---|---|---|
| graphe maillé, pas 5, 300 passes (9 845 cellules) | 0,27–0,56 | v2 | 3,96 (3,78) | 8,90 (6,76) | 11,2 (9,03) ; 13,3 | 1 à 3 |
| | | lot 0b | 3,76 (2,93) | 8,51 (5,73) | 9,20 (5,92) ; 12,0 | 0 |
| — première minute (60 passes) | | v2 | 4,21 (3,04) | 11,2 (8,96) | 11,2 (8,96) ; 13,3 | 1 à 2 |
| | | lot 0b | 3,52 (2,74) | 7,61 (5,58) | 7,61 (5,58) ; 9,73 | 0 |
| — suite (240 passes) | | v2 | 3,96 (3,78) | 7,75 (6,50) | 9,03 (6,76) ; 12,8 | 0 à 1 |
| | | lot 0b | 3,75 (2,98) | 8,40 (5,73) | 8,83 (5,92) ; 12,0 | 0 |
| disque sur gélose, 2 225 cellules | 0,54–1,13 | v2 | 0,954 (0,881) | 1,89 (1,73) | 1,89 (1,73) ; 3,48 | 0 à 1 |
| | | lot 0b | 0,837 (0,793) | 1,54 (1,16) | 1,54 (1,16) ; 3,28 | 0 à 1 |
| partie de référence, graine 7, 600 s (442 cellules en moyenne, 1 033 au plus) | 0,25–0,78 | v2 | 0,310 (0,292) | 0,724 (0,673) | 0,954 (0,864) ; 5,80 | 0 |
| | | lot 0b | 0,269 (0,253) | 0,584 (0,553) | 0,801 (0,785) ; 2,07 | 0 |

- Vers 2 000 cellules : moyenne ≤ 1,5 ms **tenue** (0,837 en médiane, 0,964 au pire des essais) ; pire ≤ 5 ms **tenu**
  dans chacun des 7 essais (3,28 au plus).
- Graphe maillé au pas 5 : 99e centile ≤ 10 ms **tenu** en médiane (8,51) et au meilleur essai (5,73), et dans chacun
  des 7 essais (9,55 au plus) ; moyenne ≤ 4 ms **tenue** en médiane (3,76) et au meilleur essai (2,93), 4 essais sur 7
  sous 4 ms (les trois autres de 4,15 à 4,20), comme la base (4 sur 7, les autres de 4,38 à 4,50). La passe du lot ne
  déclenche plus aucun ramassage (la base : de 1 à 3 par essai, presque tous dans la première minute), d'où la première
  minute plus courte (99e centile 7,61 contre 11,2).
- Partie de référence : moyenne 0,269 ms contre 0,310, 99e centile 0,584 contre 0,724, pire passe 0,801 ms en médiane
  (2,07 au pire des essais ; le calcul pur témoin voit dans les essais du lot des trous jusqu'à 5,7 ms, et jusqu'à
  1,0 ms dans ceux de la base).
- Cette mesure est faite à charge basse (0,25 à 1,13) : la mesure du contrôle sous charge (99e centile de 8,6 à 12,3 ms
  sur le graphe maillé, médiane 10,3) n'est pas refaite. Entre les deux versions, à charge égale, la passe du lot coûte
  moins que celle de `v2` sur les trois scènes.

Le code n'a pas changé pour le coût au tour 2 (décision 8 b). Mesures du tour 1, même outil, sans entrelacement, avec
les cibles du cahier alors en vigueur :

| scène | cellules | moyenne (ms) | 99e centile | pire | charge, rendus |
|---|---|---|---|---|---|
| partie de référence, graine 7, 600 s, 1re série | 436 en moyenne, 918 au plus | 0,370 (0,320) | 0,898 (0,805) | 1,56 (1,36) ; 10,7 au pire des essais | 1,5–1,7 ; six chrome-headless à 103 % |
| — 1re série, première minute | | 0,156 (0,152) | 0,757 (0,698) | 0,757 (0,698) ; 2,85 au pire | |
| — 2e série | | 0,308 (0,277) | 0,699 (0,568) | 0,864 (0,620) ; 3,59 au pire | 1,6–1,7 ; aucun rendu |
| — 2e série, première minute | | 0,121 (0,096) | 0,577 (0,483) | 0,577 (0,483) ; 1,02 au pire | |
| disque sur gélose | 2 217 | 0,992 (0,910) | 1,76 (1,53) | 1,76 (1,53) ; 2,32 au pire | 1,3–1,4 ; aucun rendu |
| disque sur gélose | 10 518 | 4,27 (4,10) | 7,88 (6,65) | 7,88 (6,65) ; 9,67 au pire | 1,2–1,4 ; aucun rendu |
| graphe maillé, pas 5 (89 gisements), 300 passes | 9 845 | 4,53 (3,98) | 11,0 (8,72) | 15,9 (15,1) ; 45,1 au pire | 1,5 ; six chrome-headless à 103 % |
| — première minute (60 passes) | | 4,79 (4,19) | 15,9 (15,1) | 15,9 (15,1) | |
| — suite (240 passes) | | 4,44 (3,93) | 9,13 (7,77) | 9,93 (8,57) ; 11,0 au pire | |

Avec l'outil du défaut (`cout.mjs`, meilleur, médiane et pire de 5 essais, charge 2,0) : partie de référence, moyenne
0,331 / 0,346 / 0,369 ms, pire passe 0,81 / 0,91 / 1,60 ms (une série de 3 essais juste avant : 1,85 / 2,22 / 3,29) ;
graphe maillé (3 essais, charge 1,9) : moyenne 4,21 / 4,34 / 4,50 ms, 99e centile 8,98 / 11,2 / 15,5, première minute
4,39 / 6,02 / 6,09 ms de moyenne et 20,1 / 20,5 / 27,2 ms au pire.

Avec les cibles du cahier (partie de référence 0,6 et 3 ms ; 0,6 ms vers 2 000 cellules ; graphe maillé 3 et 6 ms),
ces mesures du tour 1 n'étaient pas toutes tenues ; avec celles de D12, elles le sont, sauf le graphe maillé en médiane
des essais (moyenne 4,53 ms et 99e centile 11,0, avec six rendus en cours ; 3,98 et 8,72 au meilleur essai). La chauffe
a retiré les passes de compilation (99e centile de la première minute du graphe maillé : 15,9 ms au tour 1 contre 48,9
et 37,7 dans le défaut), pas le coût du travail.

D'où vient le coût du graphe maillé (temps par étape d'une passe moyenne, relevé avant les corrections du § 10.3 ; la
moyenne de la passe n'a pas bougé depuis, 4,51 ms alors et 4,53 ms ici, et les résultats sont les mêmes) : tableau de bord 0,79 ms (4,6 au pire : les passes qui
recalculent les chemins entre les 89 terminaux, une sur 5, 1,8 à 2,6 ms), isthme 0,58, suivi 0,46, composantes du corps
0,46, faces 0,37, deltas 0,29, sections 0,27, élagage 0,22, balayage 0,21, fermeture 0,19, empreintes 0,18, tracé
0,17. Ce qui pourrait encore être retiré si le budget du fil principal cassait (repli du J2, D12) : étaler le calcul des
chemins sur la période (il coûte autant qu'une passe entière quand il tombe) et partager entre les étapes les parcours
du corps (composantes, érosion de l'isthme, avancées, qui balaient chacun les cellules de l'organisme). Rien n'est étalé
(décision 8 b : passe d'un seul tenant).

D'où viennent les passes longues qui restent :

- **Le système** : la demi-seconde de calcul pur qui précède chaque essai voit des trous de plus de 1 ms (jusqu'à 4 ms)
  quand les rendus tournent ; la passe de 10,7 ms tombe dans un tel essai.
- **Les chemins du tableau de bord** sur le graphe maillé (ci-dessus) ; dans la partie de référence, un calcul des
  chemins coûte moins de 0,2 ms.
- **Les ramassages** : 0 à 3 passes sur 600 dans la partie de référence, 3 à 5 sur 300 dans le graphe maillé, presque
  toutes dans sa première minute (l'outil les compte à part).
- **Les désoptimisations** qui restent (§ 10.3), une fois chacune par processus.

### 10.6 Images — `node tools/voir.mjs reference --structures --secondes 120,240,360,600` et `node tools/voir.mjs obstacle --structures`

`imageStructures` (légende du prototype) écrit `shots/reference-structures-t120.png` … `-t600.png`,
`shots/obstacle-structures-t*.png` et leurs mosaïques (le dossier `shots/` n'est pas suivi par git).

## 11. Écarts au prototype

| écart | raison |
|---|---|
| sursis 10 passes au lieu de 3, pour tous les types (D5 ; jusqu'à la tâche 13 du lot 0b : `sursisCourt` 4 pour les types autres que tronc, pont et charnière) | retours d'un tronc dans la liste visible sous 0,2 par tronc annoncé (§ 5, § 10.4) ; un seul sursis pour tous les types : décision D5, qui l'emporte sur la révision 3 |
| fin immédiate d'une structure absente dont une cellule ou une arête de l'empreinte a été coupée ou est morte depuis sa dernière observation (`finImmediate` 1 ; prototype : 0) | D5 : une structure tranchée ou morte quitte la liste à la passe suivante au lieu d'y rester son sursis (§ 5) |
| nom réservé après la fin (`memoireNom`, 300 passes) : la même structure qui revient reprend son nom (« retour ») | le nom ne change plus sur une veine immobile : renaissances de ponts 12,3 % → 0, de charnières 10,2 % → 0 (§ 5, § 10.4) |
| démentis : une coupe (pont, charnière) et une boucle, un tronc et une empreinte, visibles, jamais affichés sur les mêmes cellules ; celle qui est en sursis devient latente | deux affirmations contraires à l'écran (partie 56, obstacle 126 passes × paires coupe et boucle → 0, mesure du § 10.4) ; prix : retours de ponts dans l'obstacle 0,12 → 0,39, de charnières 0,03 → 0,19 (§ 5) |
| `reamincir` après l'élagage | squelette mince : pas de boucle sans aire comptée comme un cycle sans face (§ 2, § 10.1) |
| fermeture : une cellule d'un autre organisme compte comme un mur ; une face compte le corps d'un rival à part du vide | deux veines de part et d'autre d'un brin d'un rival ne se soudent pas en un cordon qui l'englobe (§ 2, § 3) |
| diagonale du masque coupée au coin d'un mur, sauf si l'arête est une veine ou si l'autre cellule de coin est dans le masque | consigne 4 : rien ne passe en diagonale entre deux murs (§ 2, § 3) ; là où le masque passe par l'autre coin, l'amincissement reste celui du prototype (décision 8 e : cadre de 4 × 2 avec un mur au coin, aire 8 et pas de boucle ; mur d'une cellule dans un cordon de 3, pas de cycle) |
| site : amas de gisements collés (8-connexité, sauf une diagonale au coin d'un mur), un seul nœud | comme les grains du prototype (composantes de cellules nourricières), des gisements collés (chaîne dont un maillon n'a pas de veine, contact par un coin) sont un seul nœud ; avec un nœud par gisement, un cycle perdu ou un faux pont et une fausse charnière (défaut 2, § 2) |
| un gisement épuisé reste un site, et son amas ne change pas : les sites suivent la carte des gisements, les grains du prototype suivaient la nourriture | décision du directeur (cahier du jalon 1, § 7.4) : les veines qui n'y portent plus rien maigrissent d'elles-mêmes, et les structures suivent les veines ; le prototype coupait une chaîne G1 – G2 – G3 au milieu épuisé en T1 T2 P1 P2 PA1, le portage garde T1 T2 B1 (§ 2) |
| boîte des faces : toutes les cellules d'un nœud fusionné | une face qui longe un proto-nœud fusionné n'est pas perdue dans l'extérieur : graine 13, bruit 0,15, un anneau de 65 cellules vu pendant 28 passes par le portage seul (§ 3, § 10.1) |
| suivi : cellules propres des pistes peintes par-dessus leurs dilatations | deux pistes voisines (deux troncs de part et d'autre d'un mur mince) ne se volent plus leurs votes (§ 5) |
| cellules lues par indice | le résultat ne dépend que de l'état du monde, pas de l'ordre des naissances (§ 10.1) |
| temps compté en tics entiers | les durées (tenue, fins, absences) n'ont pas d'erreur d'arrondi (§ 10.1) |
| corps : cellules liées par une arête vivante (D > 0) | même résultat que le 8-voisinage du prototype tant que toutes les arêtes entre voisines vivent ; juste aussi quand le corps en ferme (coin d'un mur) |
| fragments = 0 quand le corps est mort ; dépendance au cœur `null` quand le cœur est hors de l'ossature, sans événement | consigne 5 e |
| une fin est datée de sa dernière observation, sa durée aussi | consigne 5 f |
| une passe débordée suspend le type (rien de neuf, rien de fini, aucun événement) | un débordement ne doit jamais inventer ni effacer une structure |
| tableau de bord : chemins recalculés si l'ossature change, au plus une passe sur 5 ; 128 terminaux au plus (au-delà, mesures des chemins indéfinies) ; Dijkstra arrêté une fois les terminaux utiles fixés | coût borné (consigne 5 a) ; décale parfois un record du réseau (§ 10.1) |
| cosinus de la fourche −0,766, −0,174, −0,866 au lieu de −0,77, −0,17, −0,87 | cosinus exacts de 140°, 100°, 150° ; sans effet mesuré (§ 10.1) |
| volume des segments avec la longueur réelle des arêtes | juste avec bruitLongueur > 0 ; identique sans bruit |
| empreinte et isthme | types nouveaux du cahier des structures |
| plusieurs organismes, tout l'état dans des tableaux typés déclarés | sauvegarde, instantanés et déterminisme du monde v2 |

## 12. Notes sur le moteur JavaScript

- Le moteur compile une boucle chaude en cours d'exécution (OSR) et garde ce code d'une passe à l'autre ; un chemin qui
  n'avait jamais servi au moment de la compilation y devient une sortie vers l'interpréteur, et cette sortie peut se
  répéter à chaque passe qui l'emprunte (même code, même position : 202 sorties de `balayer` en 400 passes sur le signe
  d'un débit). Les boucles chaudes et les chemins rares sont donc séparés en fonctions (`empreintes` →
  `qualifierEmpreinte` + `chainesEmpreinte` ; `isthmes` → `eroder`, `noyaux`, `partsIsthme`), le balayage n'a qu'un
  chemin pour ses quatre directions, et les branches dont une partie décide (signe, direction, rang dans une liste) sont
  écrites sans branche (`Math.abs`, table, comparaisons faites à chaque fois).
- Un code non compilé met en boîte chaque nombre décimal : c'est ce que mesure `heapUsed` dans les fonctions appelées
  une fois par passe, que le moteur ne compile qu'après quelques centaines d'appels. Les décimaux répétés vont donc dans
  une boucle ou dans une fonction appelée des centaines de fois par passe ; la fonction d'une fois par passe ne manie
  presque que des entiers. Une fonction qui rend un décimal sans être fondue dans son appelante le met en boîte : un
  résultat décimal est écrit dans un tableau typé (`X.somme`, `dTerm`).
- Lire un élément de `Float64Array` sans code optimisé (interpréteur, code de base) rend toujours un nombre en boîte de
  16 octets, même quand la valeur est entière (décision 60 : `suivre` lisait ainsi le nombre de pistes, `reconnaitre` le
  numéro de passe, une fois par passe, et la passe gardait 16 octets toute la partie quand la compilation de `suivre`
  tardait). Une fonction d'une fois par passe lit donc les entiers de l'état par leurs mots de 16 bits (`entierEtat` et
  `vueEtat`, etat.js), compare un décimal à 0 par ses bits (`reservePositive`, sites.js) et recopie les décimaux par
  mots (`lier`, `boucles`, `paireSites`) ; la somme et le calcul décimaux vont dans une fonction appelée pour chaque
  élément, compilée dès la chauffe (`paireSites`, `segmentMaille`, `qualifierCellule`, `garderMorceau`).
- Une forme d'objet par structure de données : les tableaux de travail sont une classe (un littéral de plus de 127
  propriétés reçoit une forme neuve à chaque création), les entrées de `TYPES` ont les mêmes propriétés. Une sonde qui
  ajoute une propriété aux tableaux de travail change leur forme et désoptimise toute la passe : les outils n'y écrivent
  rien.
- Une branche prise une seule fois par monde (le premier calcul des distances entre gisements) ne laisse aucune trace
  dans le moteur si elle passe avant qu'il ait commencé à noter : la chauffe pose et retire un mur en cours de route pour
  que ce chemin soit appris, sans quoi le calcul des chemins se désoptimisait au monde suivant et n'était recompilé
  qu'après 650 passes.
- Le moteur compile en tâche de fond d'après ce qu'il a noté au début de la compilation ; il installe le code plus tard.
  Un chemin que la chauffe ne prend qu'une fois, ou seulement à la mort de ses mondes, peut donc manquer au code installé
  après lui : la sortie vient alors à la prochaine occasion, qui peut être la fin de la chauffe, sans assez d'appels
  ensuite pour recompiler avant des centaines de passes de la partie. Un chemin rare d'une fonction chaude passe par les
  mêmes instructions que le chemin courant (table lue à chaque fois, boucle `do … while` qui lit au moins une fois), et une
  table est calculée au chargement plutôt qu'à la première demande (§ 10.3, échec intermittent de l'essai).
- Le code compilé pendant la chauffe garde des liens faibles vers les fonctions et les formes qu'il a vues : une fermeture
  créée par monde (`creerDistances` rendait une fonction par monde) meurt avec le monde de la chauffe, et le moteur jette
  avec elle le code qui la connaissait. Les fonctions de la passe sont celles du module, les mêmes pour tous les mondes
  (le calculateur de distances est une classe).
- `heapUsed` mesure aussi ce que le moteur fait pendant la fenêtre : un ramassage (le tas baisse : fenêtre écartée), du
  code compilé installé (un objet du tas : les compilations sont installées hors des fenêtres par la syntaxe interne).
  Un relevé à vide étalonné une fois ne vaut que si rien de tout cela n'a eu lieu pendant l'étalonnage : l'essai relève
  le vide à chaque fenêtre, par le même appel.
- Le profil d'échantillonnage du tas (`--profil` de `alloc-structures.mjs`) change la compilation (des fonctions qui
  rendent un décimal ne sont plus intégrées à leur appelant) : il montre des allocations qui n'existent pas sans lui.
- `node --trace-deopt-verbose` donne, pour chaque sortie du code compilé, la fonction, la raison et la position
  (fichier, ligne, colonne) de la branche jamais prise : c'est ainsi que les causes du § 10.3 ont été trouvées.

## 13. Jalon 2, lot 0b (cahier du jalon 2, § 7.3)

### 13.1 Veine en déclin (`lignes.js`, `declins`) et Anneau (J2-20c)

- Type `declin`, préfixe VD, une classe (`declin`), attributs longueur, part, imp, x, y (ligne du tableau du § 4).
  Seuils d'entrée du cahier : 8 cellules, part < 2 %, empreinte moyenne < 0,5. Le cahier ne fixe pas de seuils de
  maintien : `declinLongBas` 6, `declinPartBas` 0,08, `declinImpBas` 0,8 (proposés au directeur).
- Drapeau de type neuf `bref` (`types.js`) : tenue 0 (la piste est annoncée dès sa 3e observation forte consécutive), et
  une observation faible remet à zéro le compte des observations fortes d'une piste non encore confirmée. Calcul sans
  branche dans `suivi.js`.
- Les **rayons d'un gisement vivant** (segment dont un bout est un gisement vivant) ne sont pas candidats : ces segments
  de 4 à 6 cellules autour d'un delta oscillent et faisaient naître environ 60 Veines en déclin par partie (essai du
  moteur, « au moins 800 passes sans événement », à 752). Avec l'exclusion : 857 passes, environ 20 vies par partie.
  Choix soumis au directeur.
- Rang de Sélection : la Veine en déclin prend le rang 7 (13e entrée de `RANG_SELECTION` dans `trame-format.js`) et
  `cleSelection` passe de × 12 à × 16. Soumis au directeur.
- L'Anneau (classe de la boucle) suit déjà la règle de J2-20c : boucle qui enferme au moins 3 cellules de mur ; l'essai
  (3 murs contre 2) passait avant le lot.
- Mesure, scène jeu des essais (`sceneJeu` de `tests/aides-structures.mjs`, joueur scripté), 1 000 s, graines 7, 8, 9 :
  naissances 21, 24, 17 ; fins 22, 27, 21 ; visibles en moyenne (relevé toutes les 10 s) 1,74, 3,27, 1,33 ; vie
  médiane 52 s, 66 s, 35 s. `node tools/stabilite-structures.mjs --scene jeu --graines 7,8,9` (600 s) : 27 annoncées,
  vie moyenne 90 s, retours par vie 0,10 ; `--scene obstacle` : 34 annoncées, vie moyenne 77 s, retours par vie 0,24.

### 13.2 État par organisme, compteurs du jalon 2

- `etat.js` : `NT_J1 = 12` types du jalon 1 ; les compteurs (nombre, premier tic) des types ajoutés au jalon 2 vivent
  dans `org.structJ2` (`NJ2 = 2 × (NT − NT_J1)`, champ déclaré `j2: true` dans `installation.js`), pas dans
  `structEtat` : la taille de `structEtat` ne change pas, et un état sauvé au jalon 1 se relit avec la même empreinte.
  `premierTic(org, t)` lit l'un ou l'autre (`api.js`, `premiereStructure`).

### 13.3 Passes à plusieurs organismes et champ 32 (`autres.js`)

- `lignesAutres(monde, X, org)`, appelée après le suivi pour tout organisme d'id ≥ 2 : écrit dans `org.structAutres`
  (`AU_LIGNES` 32 lignes de `AU_LARGEUR` 6 entiers) les ponts, charnières, isthmes et troncs confirmés de l'organisme :
  piste + 1, rang du type, normale (nx, ny en millièmes ; moments de l'empreinte dans un rayon de 3, signe vers y+),
  bits des gisements isolés ou desservis (1 << (gisement − 1)), cellules déliées (parcours depuis les cœurs sur les
  arêtes D > 0, empreinte ôtée).
- `trame.js` (`ecrireStructuresAutres`, champ 32 : `SA_LARGEUR` 10, `SA_LIGNES` 32) fusionne ces lignes par rang de
  type, puis par organisme, puis dans l'ordre des lignes.
- La passe de l'organisme o tombe aux tics ≡ 2o − 1 (mod 10).

### 13.4 Restes du jalon 1

- R8 : hystérésis de retour du tronc (`suivi.js`) : un tronc confirmé perdu par sa part (part lissée sous le maintien)
  ne revient qu'au seuil d'entrée (`troncPart`), sans garde pendant son absence. Retours des troncs par vie
  (`tools/stabilite-structures.mjs`, graines 7 à 9) : jeu 0,22 → 0,00 (lecture stricte R3 : 0,07), obstacle 0,08 →
  0,00 ; vie moyenne des troncs jeu 136 → 75 s, obstacle 126 → 96 s. Les durées de D5 ne changent pas.
- R3 : `tools/stabilite-structures.mjs` relève les retours (`releveRetours`, garde `principal`).
- R2 : régression née de la Veine en déclin (`6b3d1ff`), corrigée par la copie de `lier` (§ 13.5, `75b0c8a`) ; bissection
  et 30 essais sur 30 sous charge au second passage (`docs/v2/j2/lot-0b.md`, § 10).

### 13.5 R2 : la copie des attributs d'une piste (`suivi.js`, `lier`)

L'essai de zéro allocation de la passe échouait par intermittence (11 fois sur 30 sous charge à `06c842d`) : une suite de
passes à 176 octets, dès la passe 448 de la partie de l'essai, deux passes après la naissance de deux Veines en déclin.
176 octets, ce sont les 11 attributs (`NA`) d'une observation, mis en boîte un à un : `lier` copiait `X.cA` (décimaux)
dans `org.structPistes`, et l'interpréteur met en boîte chaque décimal qu'il lit d'un `Float64Array`. Selon l'ordre des
compilations en tâche de fond (donc la charge), le moteur avait ou non compilé `lier` à part ; quand il ne l'avait ni
compilée ni intégrée à l'appelant, la copie passait par l'interpréteur. La copie se fait maintenant par mots de 16 bits
(`X.cA16`, et une vue `Uint16Array` de `structPistes` gardée par numéro d'organisme dans `X.vuesPistes`) : des entiers
que tout étage du moteur lit sans boîte. L'essai `R2 : la passe n'alloue rien après la 300e même quand le moteur ne
compile pas la copie des attributs (lier)` le rend déterministe : `--turbo-filter=-lier` interdit la compilation de
`lier` ; avant la correction, 126 passes sur 261 allouaient (46 288 octets).

Reste, **déjà présent à la base `1b9b754`** : une suite de passes à 16, 32, 48 ou 64 octets de la passe 407 à la fin
(« 267 passes sur 596, 6 144 octets »), une partie sur 30 environ sous `npm test` en parallèle (contre-épreuve du
troisième passage, défaut 1). **Cause trouvée et corrigée** (`lot-0b.md`, « Corrections après contre-épreuve ») :
`--concurrent-recompilation-delay=15` la reproduit une fois sur deux ou trois, avec la même signature ; le journal
`--trace-opt` montre alors `auCentre` compilée à part avant `tracer`. La longueur d'un lien direct entre une
cellule-nœud et un site était un décimal rendu par `auCentre` ; appelée sans être fondue dans `tracer`, elle le mettait
en boîte (16 octets par lien ; le premier de la partie est à la passe 407). Elle est retirée : `tracer` range la marque
`AU_CENTRE` (−1, un entier) et `sectionSegment`, compilée dès les premières passes, calcule la distance, par la même
formule (structures identiques, octet pour octet, sur deux parties de 6 000 tics). Le même délai montrait ensuite un
second reste, « 39 passes, 12 736 octets » aux passes des Fragments (697 à 714, 898 à 912, 968 à 984) : `fragments`,
compilée avant le premier fragment de la partie, revenait à l'interpréteur à ce fragment et y lisait des décimaux (la
position `cSx`, `cSy`, et les réserves dans `celluleNourrie`). La position est copiée par mots de 16 bits (`X.cSx16`,
`X.cSy16`, `X.cA16`) et la cellule nourrie est notée par `etatSites` au tampon de la passe (`X.celNourrie`,
`X.celNourrieSt`). Deux essais déterministes les gardent : `--turbo-filter=-tracer` (600 passes) et
`--turbo-filter=-fragments` (1 000 passes : le premier fragment est à la passe 697).

Ce qui reste, sous un délai imposé de 40 ou 50 ms seulement (jamais vu sous la charge réelle) : des fonctions d'une fois
par passe que le moteur n'a pas encore compilées à la 300e passe, quand sa file est ainsi retardée (`isthmes`, 16
octets par passe, par la lecture de `X.biomasse` ; `cheminsChanges`, 32 à 128 octets aux passes où les chemins sont
dus). À 50 ms, la base `1b9b754` allouait aussi (`lot-0b.md`, § 10.4).

### 13.6 Replis en option (`replis.js`)

`appelsReplis({ echangeTournant, veines })` rend les fonctions des points d'appel `departOnde` et `bornesVeines` (§ 3.11
du cahier du jalon 2) pour `installerRegles({ appels })` ; une option éteinte n'y met rien (le monde est celui du J1, au
bit près). `veines` : Dmax 1 200 et Qh 3. `echangeTournant` : aux pouls pairs du cœur de départ l'onde part du cœur ;
aux pouls impairs, du centre du gisement relié de rang ⌊pouls/2⌋ mod n (gisements non épuisés dont le centre est une
cellule de l'organisme reliée au cœur par des arêtes de conductance positive, par numéro croissant). Le second argument,
`cadre` ({ N }), donne la taille de la maille au chargement : les tableaux de l'échange tournant sont alors créés avec la
fonction, jamais dans un tic.

`moyeu` (ligne « Seuils de détection ; structures rares » du § 2.4) : la règle est livrée par `masqueMoyeu(monde, org,
masque)` (masque Uint8Array(4N), une case par arête) : une cellule d'où partent au moins 3 arêtes de D ≥ 0,25·Dmax est
une jonction, et ces arêtes sont marquées pour descendre 3 fois plus lentement. Le point d'appel `masqueDescente(monde, o,
facteur)` de l'étape des veines existe depuis la décision 58 du § 0.10 (veines.js et appels.js ; `facteur` : Float64Array(4N),
mis à 1 sur les arêtes de o avant l'appel, une arête de facteur f descend en τDown × f ; neutre par défaut) ; l'option
n'y est pas encore branchée : `appelsReplis({ moyeu: true })` lève toujours une RangeError (le masque de `masqueMoyeu`
devient un facteur 3 sur les arêtes marquées). `etalee` (passe étalée, D12) n'est pas codée : J2-43d tient sans elle (rapport du lot 0b, § 12).
