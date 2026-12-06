# La peau de la v2

La matière lumineuse de la v1 (des agents Physarum sur la carte graphique) habille le corps logique de la v2. La logique
(`src/v2/reseau.js`, déterministe, sur le processeur) décide de tout ; la peau ne fait que la montrer. Le corps de la page d'essai
est celui du prototype « morphologie » dans sa version finale ; `tests/reseau.test.mjs` vérifie qu'il en rejoue les empreintes
(partie de référence, graine 7, joueur scripté, une coupe à 300 s, la famine à 480 s).

Le code décrit ici est celui de `789769b` (branche v2-peau). Les commits suivants ne touchent que la documentation et un outil de
banc (`tools/banc/peau-capillaires.mjs`, qui lit la page sans la changer).

![Téléphone simulé, 262 144 places d'agents, t = 577 s (le corps le plus grand de la partie), 789769b](img/peau-telephone-262k-577.jpg)

## Sens unique

```
logique (src/v2/reseau.js, 10 tics/s)  →  pilote (src/v2/peau.js)  →  carte graphique (SimPeau, src/sim.js ; drawPeau, src/render.js)
```

- Le pilote lit le corps et écrit quatre petites textures à la résolution de la maille (120 × 90 cellules dans le scénario des neuf
  grains). Il n'importe rien, n'utilise pas WebGL et n'écrit jamais dans le corps : `tests/peau.test.mjs` le vérifie (l'état du
  corps est le même avant et après douze tics du pilote, et ni la logique ni son scénario n'importent la peau ou la carte graphique).
- Aucune lecture de la carte graphique ne revient à la logique ni au pilote. Les seules lectures sont les outils de banc de la
  page d'essai (`__v2.couverture`, `hierarchie`, `chapelet`, `directionsImage`, `profilTronc`, `compter`…), qui n'écrivent que
  dans leur résultat.
- La logique garde ses règles : + − × ÷, `Math.sqrt`, aucun hasard ni horloge. Le hasard de la peau ne la touche pas.

## Ce que montre la peau

La forme, la hiérarchie et l'éclat moyen de la matière sont une fonction déterministe du corps : le **lit**. Sa texture vient
d'agents à la façon de la v1, les **tisserands**, qui vivent dans le lit et y tissent une dentelle toujours changeante. De rares
**porteurs** filent vers l'aval dans les veines, chacun un grain de lumière. La **composition** dessine le tout, avec un **contour
vivant** que la dentelle fait onduler.

### Le lit (une passe par tic)

À chaque tic, `SimPeau.faireLit` calcule, pour chaque texel d'une grille de 4 × 4 texels par cellule posée sur le plan affiché, ce
que le corps montre en ce point. Le point affiché q montre le point logique `logique(q)` (voir « Les ondes ») ; le corps y est lu
en B-spline cubique dans la texture `dentelle` :

- l'**enveloppe** : toute cellule vivante, quelle que soit sa biomasse (présence lissée dans le temps) ;
- l'**intérieur des veines** : chaque cellule porte l'amplitude de crête de la plus forte veine qui la touche ; la B-spline de ces
  amplitudes est une crête dont la ligne de niveau `seuilCrete` tombe à la demi-largeur voulue, `creteMin + (creteMax − creteMin) × a^creteExp`
  cellules (0,3 à 1,45), a étant la force de la veine (D^(1/4) entre `Dvis` 3 et `Dfort` 1 500, comme un rayon selon la loi de Murray) ;
- le **tissu** : le reste de l'enveloppe ;
- la **densité voulue** (l'éclat moyen) : tronc franc 1,8 ; veine la plus fine 0,75 × 1,8 ; tissu 0,3 (0,55 × 0,3 à biomasse
  nulle : une cellule vivante n'est jamais vide) ; une cellule née depuis moins de 12 tics s'allume de 1 + `sursaut` (1,6) fois plus ;
- le **flux net** affiché, la **jeunesse**, le poids de naissance des porteurs (un par unité de longueur de veine, quelle que soit sa
  largeur).

### Les tisserands

Des agents Physarum comme ceux de la v1 (trois capteurs, on tourne vers le plus fort ; au-delà d'une saturation, la piste se
fuit : des mailles, pas des boudins). Ils naissent dans les places libres, en un point tiré dans la boîte du corps, là où le lit
les veut (deux tisserands par texel de piste dans le lit, de l'ordre de la v1) ; les cellules jeunes ont trois fois plus de
naissances. Le bord du lit ne se franchit pas de l'intérieur : demi-tour. Dans les veines, ils se couchent un peu le long de l'axe
(des faisceaux, des tresses) ; au rythme du pouls, le flux net tire leur cap vers l'aval et fait dériver toute la dentelle (12
unités/s au plein débit ; elle recule un peu au creux). Leur piste s'évapore et diffuse comme en v1 (0,90 et 0,42 par pas).

### Les porteurs

3 % des places. Un porteur naît sur l'axe d'une veine (un tous les 26 unités le long d'un tronc franc), remonte la crête et garde
le cap du flux net ; il file à 42 unités/s à la systole, ralentit à 3 au creux, ne revient jamais en arrière, et meurt au bout de
sa veine. Son grain de lumière (4 unités, une traîne de comète) se voit sur la corde des troncs.

### La composition

Une seule passe, comme la v1, suivie de son halo (`_suite`, commun aux deux versions). Pour chaque pixel :

- la piste des tisserands est rapportée à sa moyenne locale (la pyramide de la piste, refaite à chaque image : `preparerImage`) ;
- dans les veines, la **corde** : la piste telle quelle, comme en v1, un maillage serré sans trou franc (plancher 0,4), plus vif
  sur ses nœuds ;
- sur le tissu, la **dentelle** : des brins là où la piste passe 0,65 fois sa moyenne, au bord net à toute échelle, et entre eux
  une membrane (plancher 0,22) ;
- là où la piste manque encore (moyenne locale sous 5 à 22 % de l'attendu, une cellule jeune), un remplissage uni prend le relais :
  aucune cellule vivante ne reste noire ;
- les grains se voient au travers de la matière (le corps est translucide : un lobe posé sur un grain prend sa teinte verte et ses
  cristaux y scintillent) ; la cible posée est un anneau froid, d'au moins 1,6 pixel, tracé par-dessus la matière.

### Le contour vivant

Le jugement de la troisième passe reprochait à la piste C « un contour vectoriel d'épaisseur constante ». Le bord est maintenant
une ligne de niveau que la dentelle déplace : là où la piste dépasse sa moyenne proche (pyramide à 4 unités), le bord avance ; là
où elle lui manque, il recule. Le déplacement suit le gradient de la crête (et de la présence, pour le tissu), pris par différences
finies sur un quart de cellule (sans la grille 2 × 2 des dérivées d'écran) ; il vaut au plus 0,8 × 0,35 cellule pour le tissu, et
pour une veine la même part de sa demi-largeur : un tronc ondule, un capillaire garde sa finesse (`bordVeine`, `bordTissu`,
`bordEchelle`). Seule la partie de la piste plus fine que 4 unités compte : un tronc ne maigrit pas en moyenne.

![Téléphone, 262 144 places, gros plan ×4 sur le plus gros tronc à 300 s : bord qui ondule, corde tressée, grain sous la matière, 789769b](img/peau-telephone-262k-300-tronc.jpg)

### Les ondes : la maille courbée à l'affichage

La maille logique n'a que huit directions ; montrée telle quelle, elle a l'allure d'un circuit imprimé. L'affichage la courbe par
quatre ondes de cisaillement tirées à la graine (longueurs d'onde de 9 à 14 cellules) : des vagues transverses qui plient les
droites sans les épaissir. Un point affiché q montre le point logique

    versLogique(q) = q + Σ e_j sin(k_j · q + φ_j),   e_j ⟂ k_j,   |e_j| |k_j| = ondeK = 0,30

La somme des quatre cisaillements (1,2) reste sous √2 : l'application est inversible, l'affichage ne se replie jamais.
`versEcran` en est l'inverse (Newton : jusqu'à 12 pas dans le pilote, 3 sur la carte graphique). La carte graphique fait le même calcul (`ONDES_GLSL`, `src/sim.js`) : le
lit est calculé au point `logique(q)` de chaque texel affiché, et l'interface (un clic, une cible, un grain, un anneau) passe par
`peau.versEcran` / `peau.versLogique` pour pointer la bonne cellule. Le centre affiché d'une cellule s'écarte de son centre logique
de 0,7 cellule en moyenne, 1,5 au plus.

### Le pouls et le sens du flux

Le débit montré est un débit net : la moyenne glissante (2 s) du débit signé de chaque arête. Le corps du prototype bat (son
pouls pousse et aspire le sucre dans les troncs) : près du cœur, le signe instantané d'un tronc change presque à chaque tic, alors
que son sens net est stable. La peau montre le sens net et bat à son propre pouls : 360 pas de peau par battement (6 s), calés sur
les tics logiques. Ce qui montre le sens : les porteurs (toujours vers l'aval), la dérive de la dentelle et le cap des tisserands
(`biaisFlux` 0,6 : ils reculent un peu au creux, avancent vers l'aval sur un battement).

## Le pilote : interface

L'interface est celle des passes précédentes ; elle n'a pas changé.

```js
import { Peau, REGLAGES_PEAU } from './src/v2/peau.js';
const peau = new Peau({ W, H, cell: 8, agents: sim.N, finesse: sim.finesse, graine: 1 }, reglages);   // reglages : surcharge de REGLAGES_PEAU
peau.tic(corps, net = false);   // après chaque tic logique : relit le corps, refait les textures (net : sans lissage, après un saut)
const P = peau.pas();           // à chaque pas de peau (60 par seconde) : avance le pouls, rend les nombres du pas
sim.televerser(peau);           // si peau.version a changé : envoie les quatre textures (texSubImage2D) et refait le lit
sim.step(P);                    // agents, dépôt, diffusion
sim.preparerImage();            // avant une image : la pyramide de la piste (drawPeau le fait)
ren.drawPeau(sim, temps, E);    // la composition (E : les nombres de P qu'elle lit)
peau.regler({ ... });           // change des réglages en cours de route (recalcule P, et les ondes si elles changent)
peau.versLogique(x, y);         // le point logique que montre le point affiché (x, y), unités de monde
peau.versEcran(x, y);           // l'inverse : où s'affiche le point logique (x, y)
```

### Le corps vu par la peau

Le pilote ne lit que ces champs de `corps` :

| champ | sens |
|---|---|
| `W`, `H` | taille de la maille ; la cellule i est en (i mod W, ⌊i / W⌋) |
| `tick` | numéro du tic : cale le pouls de la peau (60 tics = un battement de 6 s) |
| `alive[i]` | non nul si la cellule est vivante (un drapeau 0/1 ou le numéro de son organisme) |
| `m[i]` | biomasse, 0 à 1 |
| `D[4i + k]`, `Q[4i + k]` | conductance et débit (≥ 0) des quatre arêtes « avant » : k = 0 est, 1 sud, 2 sud-est, 3 sud-ouest (D = 0 : pas d'arête) |
| `phi[i]` | concentration : le débit d'une arête va de sa cellule la plus concentrée vers l'autre |
| `sat[i]`, `food[i]` | facultatifs : satisfaction (0 à 1), nourriture restante sur la cellule |

Le corps porté dans `src/logique/` (branche v2-noyau : un monde à plusieurs organismes) s'y branchera par un petit adaptateur, sans
toucher au pilote : `W` = `monde.L`, `tick` = `monde.tic`, `alive` = `monde.proprio` (une peau par organisme), `m` = `monde.m`,
`phi` = `monde.phi[0]`, `food` = `monde.reserve[0]` ; ses `D` et `Q` ont déjà quatre arêtes par cellule, qu'il suffit de remettre
dans l'ordre est, sud, sud-est, sud-ouest.

### Les textures (W × H texels, une ligne par ligne de cellules)

| texture | format | contenu |
|---|---|---|
| `corps` | RGBA8 | R biomasse affichée (lissée : 70 % du chemin par tic en montant, 60 % gardés en tombant) · G force de veine au sommet · B satisfaction · A grain restant |
| `aretes` | RGBA32F | une valeur par arête avant : partie entière = force (0 : pas une veine ; 1 à 255 : D^(1/4) de `Dvis` à `Dfort`), partie décimale = débit net signé (0,5 : nul ; au-dessus : de la cellule vers sa voisine) |
| `flux` | RGBA8 | RG direction du flux net qui traverse la cellule (128 = nul) · B son intensité · A jeunesse (255 à la naissance, 0 après 12 tics) |
| `dentelle` | RGBA8 | R présence (toute cellule vivante, lissée dans le temps) · G amplitude de crête des veines · B amplitude × niveau de la veine · A présence du tissu |

Une cinquième texture, `forme`, reste à 128 pour les outils : la forme est analytique (les ondes). Une arête n'est pas montrée comme
une veine si D < `Dvis`, ou si ses deux bouts touchent, à une cellule près, une veine 50 fois plus forte (la gaine d'un tronc).

### Les nombres du pas (`peau.P`, des `Float32Array` envoyés en uniformes)

`boite` (la boîte englobante du corps, élargie de deux cellules), `naitre` (probabilité de naissance par place libre et par pas :
tisserands, porteurs, sursaut au front), `actifs` (places traitées), `pouls`, `ondes`, `dent` (la crête), `litK` et `litP` (la
densité voulue), `tisse`, `tisse2`, `tisse3` (les tisserands), `courant` et `porte` (le flux et les porteurs), `dep`, `decay`,
`diff`, `hors`, `fxDecay`, `fxDiff` (dépôt, évaporation, diffusion), `grain`, `matiere`, `moyenne`, `bord` (la composition).

### La population

Le pilote ne lit jamais la carte graphique : il ne compte pas les agents, il les estime (`peau.est`, un modèle en boucle ouverte :
la demande est `tisseDensite` × la surface du lit en texels, et la longueur des veines / `porteurEcart`). La fenêtre active (les
lignes de la texture d'agents que SimPeau traite) suit la demande × 1,25, plus 0,4 % des places ; elle s'élargit aussitôt et ne
rétrécit qu'au-delà de 15 %.
Si une classe manque de places, sa demande est réduite et le pilote le dit (`peau.mesures.echelle` < 1) : aucun plafond muet. Dans
la partie de référence, au pire moment, `echelle` vaut [1, 1] aux trois profils. Le réglage `pleine` (banc seulement) rend toutes
les places actives et règle les naissances pour elles : la population reste celle de la partie, le coût est le pire.

## La page d'essai

`v2.html` (module `src/v2/demo.js`) : scénario des neuf grains (boîte ronde de 42 cellules de rayon, maille 120 × 90, corps semé
au centre), la logique à 10 tics par seconde, la peau à 60 pas par seconde.

- Un clic pose la cible de croissance ; clic droit ou Maj + clic : couper ; molette : zoom. Boutons : Joueur scripté (A), Couper
  (X), Veines (V, le trait de secours), Matière (M), Pause (Espace).
- Adresse : `?auto` (le joueur scripté), `&touch` (profil téléphone), `&f=0` (cran bas), `&dpr=…`, `&t=…`, `&pause`,
  `&toile=823x707` (impose la définition de la toile, pour comparer un coût à la v1), `&mute`.
- Profils (`src/quality.js`) : ordinateur 2 097 152 places (piste 1927 × 1445 texels) ; téléphone 262 144 places (piste 964 × 723) ;
  téléphone, cran bas, 131 072 places (piste 642 × 482). La piste a le même nombre de texels qu'en v1 au même profil.

## Mesures

Deux bancs. **La carte graphique** : Chrome sans fenêtre (`tools/banc.ps1`), une carte graphique de bureau, par ANGLE/Direct3D 11.
**Le conteneur** : Chrome sans fenêtre au rendu logiciel, sans carte graphique (`tools/conteneur.mjs`) ; il rend la même image,
lentement, sur une toile de 997 × 953 pixels au lieu de 1052 × 903 (sa fenêtre sans tête n'a pas tout à fait la même taille). Le
profil téléphone est simulé (fenêtre 839 × 802, densité 2,6) : il compte le travail, pas la vitesse d'un vrai téléphone. Toutes
les mesures viennent de la partie de référence (joueur scripté) : la logique est jouée depuis le début jusqu'à l'instant dit, la
peau repart de zéro et s'installe (2 à 6 s selon le script).

Commandes :

- carte graphique : `powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\<script> -Page v2.html -Requete "<requête>" -Largeur 839 -Hauteur 802`
- conteneur : `node tools/conteneur.mjs tools/banc/<script> --page v2.html --requete "<requête>" --largeur 839 --hauteur 802`
- requêtes : téléphone 262 144 `mute&touch&dpr=2.6` ; cran bas 131 072 `mute&touch&f=0&dpr=2.6` ; ordinateur `mute` (sans
  `-Largeur` ni `-Hauteur`).

Les chiffres bruts (JSON, sans le nom de la carte) sont à côté de la planche finale, dans le dossier du projet
(`plasmode-v2/peau3/final/mesures/`).

Instants réels. « t s » veut dire : la logique est jouée jusqu'au tic 10 t, puis la peau s'installe pendant que la logique
continue ; les mesures se font donc un peu après. `pisteC-mesures.mjs` et `peau-planche.mjs` : tics 1840, 3040, 4240 et 5810
pour 180, 300, 420 et 577 s (et 640 pour 60 s, planche seulement), puis au plus un battement (60 tics) pour atteindre chaque
phase demandée ; `pisteC-front.mjs` : naissances à partir du tic 3310 ; `peau-kymo.mjs` : 120 tics à partir du tic 10 t + 40 ;
`peau-ondes.mjs` : tics 3020 et 5790 ; `peau-cout.mjs` : tic 5830 (960 cellules) ; `peau-capillaires.mjs` : tics 3060 et 3090.

| critère | mesure | carte graphique | conteneur | script, profil |
|---|---|---|---|---|
| C1 la maille ne se lit pas | part du gradient de luminance de la matière seule (pondéré par son carré) à moins de 7,5° d'un axe ou d'une diagonale de la maille ; 1/3 pour des directions quelconques ; seuil 0,37 ; phase 0,25 | 300 / 420 / 577 s : 0,337 / 0,305 / 0,331 (789769b) | 0,341 / 0,311 / 0,333 (789769b) | `pisteC-mesures.mjs`, téléphone 262 144 |
| C3 aucune cellule vivante vide | cellules vivantes sans aucun pixel doré (matière seule ; image entière) | 180 / 300 / 420 / 577 s : 0 / 0 / 0,28 % / 0 ; image 0 / 0 / 0 / 0,73 % (789769b) | 0 / 0 / 0,42 % / 0,21 % ; image 0 / 0 / 0 / 0,10 % (789769b) | idem |
| C4 rien hors du corps | pixels de matière à plus de 1,5 cellule de toute cellule vivante ; pixels dorés sur le verre | 0 et 0 aux quatre instants (789769b) | 0 et 0 aux quatre instants (789769b) | idem |
| C5 tronc / capillaire | largeur vue, en unités de monde (points d'un profil en travers, un par unité de −16 à 16, au-dessus de la mi-hauteur entre le fond pris aux bouts et le pic ; image affichée), au milieu des 24 plus grosses veines, sur celle des capillaires, phases 0 / 0,25 / 0,5 / 0,75. Capillaires : D de 1,5 à 4 fois le seuil des veines montrées ; « tous » : 24 pris à intervalles réguliers ; « isolés » : sans veine 1,5 fois plus forte à deux cellules de leurs bouts, à plus de deux cellules du bord des grains | 577 s : tous 1,43 / 1,62 / 1,39 / 1,39 ; isolés (24) 2,04 / 1,93 / 1,95 / 2,66. 300 s : tous 1,04 / 1,25 / 1,14 / 1,08 ; isolés (3 à 5) 1,24 / 1,69 / 1,27 / 1,37 (789769b) | 577 s : tous 1,36 / 1,60 / 1,47 / 1,34 ; isolés (24) 2,05 / 2,01 / 2,11 / 2,51. 300 s : tous 1,05 / 1,19 / 1,22 / 1,08 ; isolés (3 à 5) 1,24 / 1,65 / 1,38 / 1,43 (789769b) | idem |
| C6 pas de chapelet | le long des 5 plus gros troncs, luminance lissée sur une cellule, max / min hors carrefours et loin des grains, phases 0,75 / 0,8 / 0,85 ; seuil 1,6 | pire : 1,23 (300 s), 1,23 (420 s), 1,41 (577 s) (789769b) | 1,32 / 1,23 / 1,28 (789769b) | idem |
| C7 le front s'allume | cellules nées en 0,5 s à 331 s : luminance rapportée à celle d'un tissu mûr ; seuil 80 % en 1 s | 75 % à 0,25 s d'âge moyen, 92 % à 0,5 s, 105 % à 0,75 s (789769b) | 61 % à 0,25 s, 77 % à 0,5 s, 89 % à 0,75 s (789769b) | `pisteC-front.mjs`, téléphone 262 144 |
| C8 le sens du flux se voit | kymographe le long du plus gros tronc, une rangée par pas de peau pendant 12 s (deux battements) ; décalage le plus corrélé entre rangées distantes de 0,05 s | 300 s : +36,6 unités/s, flux +, 100 % des 717 paires dans le sens du flux, aval / amont 3,96. 420 s : −12,1, flux −, 99,5 % de 442, 2,85. 577 s : −21,3, flux −, 100 % de 659, 5,46 (04ac919) | 300 s : +31,7, 100 % de 717, 6,29 (04ac919) | `peau-kymo.mjs`, `&t=300`, `&t=420`, `&t=577` |
| C12 carte et pilote d'accord | lit lu par la carte au centre affiché (`versEcran`) de chaque cellule : intérieur > 0,9 sur les vivantes, < 0,05 sur les mortes à plus de deux cellules du corps ; témoin : la même lecture au centre logique | 300 s : 409 / 409 et 9 132 / 9 132 ; 577 s : 957 / 957 et 6 997 / 6 997. Témoin : 90,7 % et 85,3 % des vivantes seulement (04ac919) | identique, à la cellule près (04ac919) | `peau-ondes.mjs`, téléphone 262 144 |

C7 : avec l'ancien éclat du front (`sursaut` 0,8, 04ac919), une pointe neuve plafonnait à 76 % de la référence au conteneur
(85 % sur la carte graphique) ; d'où `sursaut` 1,6 (789769b). Passé l'éclat du front (12 tics), la pointe retombe à 68 à 82 %
de la référence au conteneur entre 1 et 3 s d'âge (85 à 98 % sur la carte graphique) : deux ou trois cellules neuves restent
moins denses que le tissu mûr. La référence (huit cellules de tissu mûr) varie de 0,34 à 0,43 d'un banc et d'un réglage à l'autre.

Kymographe : la première version lisait une rangée tous les 4 pas (15 par seconde) et comparait des rangées distantes de 0,2 s.
Les traînées des tisserands, à 5 pixels environ l'une de l'autre, y avancent de 4 pixels d'une rangée à la suivante et se replient
en un recul apparent (effet de roue de chariot) que l'œil, à 60 images par seconde, ne voit pas : à 300, 420 et 577 s, seulement
54 %, 51 % et 32 % des paires allaient dans le sens du flux. Lu comme l'œil le voit (une rangée par pas), 99,5 à 100 %.

### Coût au pire moment (C10)

Le pire moment : t = 577 s, le corps le plus grand (960 cellules), la logique jouée depuis le début, la peau installée 6 s, toutes
les places actives (`&pleine`). La v1 est mesurée de la même façon (`peau-6-v1.mjs`, page `index.html`) sur une scène chargée
(niveau 7, 40 s, trois organismes), même toile (823 × 707 au téléphone, 1264 × 625 à l'ordinateur) et piste du même nombre de
texels. Les deux scripts chauffent la carte 2 s puis font 5 tours de 120 pas et 120 images ; on rend la médiane et chaque tour.
Peau par image = un pas + un sixième de lit + une image (la v1 : un pas + une image).

| profil | peau par image (médiane ; pire tour) | dont pas, lit, image | v1 par image (médiane ; meilleur pas + meilleure image) | rapport (médianes ; pire contre meilleur) | places actives, échelle | pilote, logique (ms par tic) |
|---|---|---|---|---|---|---|
| téléphone 262 144 | 0,245 ms ; 0,250 | 0,160 ; 0,008 ; 0,084 | 0,326 ; 0,321 | 0,75 ; 0,78 | 262 144 sur 262 144, [1, 1] | 0,77 ; 0,37 |
| téléphone 131 072 | 0,160 ms ; 0,170 | 0,079 ; 0,008 ; 0,082 | 0,220 ; 0,217 | 0,73 ; 0,78 | 131 072 sur 131 072, [1, 1] | 0,76 ; 0,37 |
| ordinateur 2 097 152 | 0,985 ms ; 0,988 | 0,844 ; 0,008 ; 0,141 | 1,134 ; 1,120 | 0,87 ; 0,88 | 2 097 152 sur 2 097 152, [1, 1] | 0,74 ; 0,39 |

Commandes (789769b pour la v2, c168950 pour la v1, dont le code n'a pas changé) : `peau-cout.mjs` avec
`"mute&touch&dpr=2.6&toile=823x707&pleine"`, `"mute&touch&f=0&dpr=2.6&toile=823x707&pleine"` (`-Largeur 839 -Hauteur 802`) et
`"mute&pleine"` ; `peau-6-v1.mjs -Page index.html` avec `"mute&touch&aw=512&ah=512&r=0.75&niveau=7&duree=40"`,
`"mute&touch&aw=512&ah=256&r=0.5&niveau=7&duree=40"` (`-Largeur 839 -Hauteur 802`) et `"mute&aw=2048&ah=1024&r=1.5&niveau=7&duree=40"`.
La page tient 57 images par seconde aux trois profils pendant la mesure. Agents en vie au pire moment (lecture de banc, hors
chrono) : 152 179 tisserands au téléphone, 69 361 au cran bas, 685 965 à l'ordinateur, et 90 à 98 porteurs.

### C11 : ce qui ne change pas

- L'interface du pilote est celle décrite plus haut ; `tests/peau.test.mjs` (7 essais) et `tests/reseau.test.mjs` passent :
  `npm test` 19 essais sur 19, `npm run verifier` sans erreur (789769b).
- Aucune lecture de la carte graphique ne revient à la logique (voir « Sens unique »).
- La partie v1 de `src/sim.js` (lignes 1 à 657) est celle d'avant la peau ; `index.html` tourne (le banc de la v1 ci-dessus).

## Captures

Les scripts écrivent leurs captures dans `shots/` sur la machine du banc (hors du dépôt). Copies dans `docs/v2/img/` ; chacune a
été regardée. La planche complète des trois profils (60, 180, 300, 420, 577 s ; gros plans du tronc, d'un grain, du front, d'un
cordon et du creux du pouls à 300 et 577 s ; huit phases du tronc à 300 s) est dans le dossier du projet
(`plasmode-v2/peau3/final/`, noms `planche-<profil>-<agents>-<t>[-cadrage].jpg`), faite par `peau-planche.mjs` sur la carte graphique.

| fichier | script, profil, commit | instant | ce qu'elle montre |
|---|---|---|---|
| `img/peau-telephone-262k-577.jpg` | `peau-planche.mjs`, téléphone 262 144, 789769b | 577 s | les neuf grains reliés : troncs larges à corde tressée, capillaires fins, tissu sombre, bords qui ondulent, grains sous la matière dans leurs anneaux |
| `img/peau-telephone-262k-300-tronc.jpg` | idem, gros plan ×4 | 300 s | le plus gros tronc : bord vivant, corde, la fourche au grain |
| `img/peau-telephone-262k-577-grain.jpg` | idem, gros plan ×4 | 577 s | un grain mangé par cinq veines : sa teinte verte et ses cristaux restent visibles sous la matière ; l'arc de l'anneau |
| `img/peau-telephone-131k-577.jpg` | `peau-planche.mjs`, cran bas 131 072, 789769b | 577 s | le même corps à 131 072 places : la hiérarchie et les bords se lisent encore |
| `img/peau-ordinateur-577.jpg` | `peau-planche.mjs`, ordinateur 2 097 152, 789769b | 577 s | la dentelle plus fine de l'ordinateur ; nutriments en points dans la gélose |
| `img/peau-ordinateur-577-tronc.jpg` | idem, gros plan ×4 | 577 s | le tronc qui longe la paroi : faisceaux de fibres, filet plus régulier près du grain |
| `img/peau-front.jpg` | `pisteC-front.mjs`, téléphone 262 144, 789769b, gros plan ×4 | 331,75 s | une pointe qui pousse dans l'anneau de la cible, 0,75 s après la naissance de ses cellules : déjà allumée |
| `img/peau-kymo-300.jpg` | `peau-kymo.mjs &t=300`, téléphone 262 144, 04ac919 (réduite de moitié) | 300 à 312 s | kymographe du plus gros tronc (temps vers le bas) : à gauche la luminance, à droite ce qui bouge ; les traits descendent vers la droite, le sens du flux |

![Le plus gros tronc à l'ordinateur, gros plan ×4, 577 s, 789769b](img/peau-ordinateur-577-tronc.jpg)
![Une pointe qui pousse, 0,75 s après sa naissance, 789769b](img/peau-front.jpg)
![Kymographe du plus gros tronc à 300 s : deux battements, une rangée par pas de peau, 04ac919](img/peau-kymo-300.jpg)

## Limites connues

- **C5 n'est pas tenu partout.** À 577 s, un tronc se voit 1,9 à 2,7 fois plus large qu'un capillaire isolé (24 capillaires), mais
  1,34 à 1,62 fois seulement en comptant tous les capillaires, dont ceux couchés contre un tronc ou un grain, où la largeur vue est
  celle du voisin. À 300 s : 1,04 à 1,25 fois (tous) et 1,24 à 1,69 fois (isolés). Le réseau de 300 s n'a que deux à cinq
  capillaires isolés, et la plupart partent d'une même cellule, au bout d'une pousse jeune près de la cible :
  `peau-capillaires.mjs` (conteneur, téléphone 262 144, `&t=300&phase=0` puis `&t=300&phase=0.5`, tics 3060 et 3090) les montre un
  à un. Un capillaire seul se voit de 3 à 8 unités de large, un trait net ; ceux de la pousse, de 12 à 23 unités : deux ou trois
  capillaires partent de la même cellule (22, 51), leurs crêtes se fondent en une tache claire, et la largeur à mi-hauteur prend
  la tache. Les six plus grosses veines se voient de 19 à 31 unités. D'un passage à l'autre, la largeur vue d'un même capillaire
  varie d'environ 3 unités (la dentelle n'est jamais la même). Gros plans ×6 (rendu logiciel) : `capillaires-mobile-262144-300-*.jpg`
  dans le dossier de la planche.
- **La matière reste un jugement.** La dentelle des tisserands donne une corde tressée et un bord qui ondule ; à l'ordinateur, en
  gros plan, elle dessine encore un filet assez régulier sur les troncs larges près des grains.
- **La population est estimée, pas comptée.** Au pire moment, les tisserands en vie dépassent l'estimation de 23 % (téléphone),
  26 % (cran bas) et 38 % (ordinateur) : leurs naissances suivent le lit lissé, plus large que les cellules. Les porteurs, eux,
  sont moins nombreux que prévu (90 à 98 pour 153). Ce n'est pas un plafond (`echelle` [1, 1]) ; le coût est mesuré avec cette
  population réelle, toutes les places actives.
- **C7 dépend de huit cellules de référence** (le tissu mûr loin des veines est rare dans ce corps fait surtout de veines) : la
  référence varie de 0,34 à 0,43 d'un banc et d'un réglage à l'autre.
- **Un seul tronc par instant** pour le kymographe (le plus gros), une seule partie (la partie de référence).
- Mesures faites sur une seule carte de bureau ; le téléphone y est simulé, aucun vrai téléphone n'a été mesuré. Les scènes de
  comparaison v1 (niveau 7) et v2 (neuf grains) ne sont pas les mêmes : on compare des scènes chargées de même ordre.

## Suite

- Mesurer sur de vrais téléphones (cadence, échauffement) et régler les crans selon l'appareil.
- Écrire l'adaptateur du corps porté (`src/logique/`) et donner à chaque organisme sa peau (et sa palette).
- C5 au début de partie : là où plusieurs capillaires partent d'une même cellule, leurs crêtes (une amplitude par cellule) se
  fondent en une tache. Une crête par arête les garderait en brins séparés ; puis remesurer C5 à 300 s.
- Compter les tisserands par une lecture différée et rare (hors logique) pour recaler le modèle de population.
