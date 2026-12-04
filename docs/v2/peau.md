# La peau de la v2

La matière lumineuse de la v1 (les agents Physarum de la carte graphique) habille le corps logique de la v2. La logique
(`src/v2/reseau.js`, déterministe, sur processeur) décide de tout ; la peau ne fait que la montrer. Le corps logique de la page
d'essai est celui du prototype « morphologie » dans sa version finale (porté tel quel, 3b6c8f0) ; `tests/reseau.test.mjs`
vérifie qu'il rejoue les empreintes du prototype lui-même (partie de référence, graine 7, joueur scripté, une coupe à 300 s,
la famine à 480 s).

![Ordinateur, 2 097 152 places d'agents, t = 577 s (le corps le plus grand de la partie), aae18b3](img/peau-ordinateur-577.jpg)

## Sens unique

```
logique (src/v2/reseau.js, 10 tics/s)  →  pilote (src/v2/peau.js)  →  carte graphique (SimPeau, src/sim.js ; drawPeau, src/render.js)
```

- Le pilote lit le corps et écrit quatre petites textures à la résolution de la maille (120 × 90 dans le scénario des neuf
  grains). Il n'importe rien, n'utilise pas WebGL et n'écrit jamais dans le corps : `tests/peau.test.mjs` le vérifie (l'état du
  corps est le même avant et après douze tics du pilote, la logique rejoue la même partie qu'une peau la regarde ou non, et ni
  la logique ni son scénario n'importent la peau ou la carte graphique).
- Aucune lecture de la carte graphique ne revient à la logique. Les seules lectures sont les outils de banc de la page d'essai
  (`__v2.compter`, `sonder`, `mesurer`, `directions`, `hierarchie`, `matiere`, `perles`…), qui n'écrivent que dans leur résultat.
- La logique garde ses règles : + − × ÷, `Math.sqrt`, aucun hasard ni horloge. Le hasard de la peau ne la touche pas.

## Le pilote : interface

```js
import { Peau, REGLAGES_PEAU } from './src/v2/peau.js';
const peau = new Peau({ W, H, cell: 8, agents: sim.N, finesse: sim.finesse, graine: 1 }, reglages);   // reglages : surcharge de REGLAGES_PEAU
peau.tic(corps, net = false);   // après chaque tic logique : relit le corps, refait les textures (net : sans lissage, après un saut)
const P = peau.pas();           // à chaque pas de peau (60 par seconde) : avance le pouls, rend les nombres du pas
sim.televerser(peau);           // SimPeau envoie les textures si peau.version a changé (texSubImage2D, 4 × 120 × 90 texels)
sim.step(P);                    // agents, dépôt, diffusion
peau.regler({ ... });           // change des réglages en cours de route (recalcule P, et la forme si l'ondulation change)
```

### Le corps vu par la peau

Le pilote ne lit que ces champs de `corps`, et rien d'autre (aucun détail du prototype : ni ses pointes, ni sa réserve, ni son
pouls logique) :

| champ | sens |
|---|---|
| `W`, `H` | taille de la maille ; la cellule i est en (i mod W, ⌊i / W⌋) |
| `tick` | numéro du tic : cale le pouls de la peau (60 tics = un battement de 6 s) |
| `alive[i]` | non nul si la cellule est vivante (un drapeau 0/1 ou le numéro de son organisme) |
| `m[i]` | biomasse, 0 à 1 |
| `D[4i + k]`, `Q[4i + k]` | conductance et débit (≥ 0) des quatre arêtes « avant » : k = 0 est, 1 sud, 2 sud-est, 3 sud-ouest (D = 0 : pas d'arête) |
| `phi[i]` | concentration : le débit d'une arête va de sa cellule la plus concentrée vers l'autre |
| `sat[i]`, `food[i]` | facultatifs : satisfaction (0 à 1), nourriture restante sur la cellule |

Le corps porté dans `src/logique/` (branche v2-noyau : un monde à plusieurs organismes) s'y branchera par un petit adaptateur,
sans toucher au pilote : `W` = `monde.L`, `tick` = `monde.tic`, `alive` = `monde.proprio` (une peau par organisme : proprio égal à
son numéro), `m` = `monde.m`, `phi` = `monde.phi[0]` (le sucre), `food` = `monde.reserve[0]` (la réserve du sol). Ses `D` et `Q`
ont déjà quatre arêtes par cellule (`arete(monde, i, d)` = 4i + d/2 pour les directions paires) : l'adaptateur n'a qu'à les
remettre dans l'ordre est, sud, sud-est, sud-ouest d'après l'ordre de `monde.voisin`. Le portage tient aussi un flux net lissé
signé (`Qm`) : l'adaptateur pourra le donner tel quel au lieu de laisser le pilote lisser le débit (voir `tauFlux`).

### Les quatre textures (W × H texels, une ligne par ligne de cellules)

| texture | format | contenu |
|---|---|---|
| `corps` | RGBA8 | R biomasse affichée (lissée : 70 % du chemin par tic en montant, 60 % gardés en tombant) · G force de veine au sommet (la plus forte arête montrée qui touche la cellule) · B satisfaction · A grain restant (0 à 1 d'un grain plein) |
| `aretes` | RGBA32F | une valeur par arête avant. Partie entière : force, 0 si l'arête n'est pas montrée, sinon 1 à 255 selon D^(1/4) entre `Dvis` (3) et `Dfort` (1 500 : les troncs du prototype passent 1 000, jusqu'à Dmax = 3 600). Partie décimale : débit net signé, 0,5 ± 0,49 × √(\|q\| / `Qref`), `Qref` 3 (au-dessus de 0,5 : de la cellule vers sa voisine) |
| `flux` | RGBA8 | RG direction du flux net qui traverse la cellule (128 = nul) · B son intensité · A jeunesse (255 à la naissance de la cellule, 0 après 12 tics) |
| `forme` | RGBA8 | RG déplacement affiché du centre de la cellule (128 = aucun, ±127 = ±0,5 cellule) · B 255 si la cellule est un sommet de chaîne de veines |

Le débit montré est un débit net : la moyenne glissante (`tauFlux` 2 s) du débit signé de chaque arête. Le corps du prototype
bat (son pouls pousse et aspire le sucre dans les troncs) : près du cœur, le signe instantané d'un tronc change presque à chaque
tic, alors que son sens net est stable.

Une arête n'est pas montrée comme une veine (force 0) si D < `Dvis`, ou si ses deux bouts touchent, à une cellule près, une veine
50 fois plus forte qu'elle (`barreau`) : ce sont les capillaires de la gaine d'un tronc, qui le doublaient d'un rail parallèle ou
d'une échelle de barreaux. Leurs cellules restent du tissu, sous le voile.

### Les nombres du pas (`peau.P`, des `Float32Array` envoyés en uniformes)

- `boite` : boîte englobante du corps, élargie d'une cellule (les places libres y tirent leur point de naissance).
- `naitre` : probabilité de naissance par place libre (transport, voile), sursaut sur les cellules jeunes, part des porteurs de grains.
- `actifs` : places actives. SimPeau ne traite que les premières lignes de la texture d'agents qui les contiennent ; la fenêtre
  s'élargit aussitôt et ne rétrécit qu'au-delà de 15 % (les lignes abandonnées sont vidées pendant deux pas).
- `dep`, `decay`, `diff`, `fxDecay`, `fxDiff`, `fxK` : dépôt par agent et piste (la piste d'une région à la densité voulue vaut
  1,1 × la matière par unité de surface, comme en v1).
- `veine` (tube que suivent les agents), `trait` (trait de secours), `remplir` (choix aux carrefours), `pouls`, `cours`, `mort`,
  `front`, `bord`, `grain`, `traitA/B/C` (capteurs par classe), `secours` (éclat conseillé du trait de secours :
  0,62 − 0,09 × log2(agents / 131 072), borné à [0,22 ; 0,62]).

## La forme : la maille courbée à l'affichage

La maille logique n'a que huit directions : montrée telle quelle, elle donne des segments droits, des angles droits, des
escaliers et des deltas en étoile réguliers, l'allure d'un circuit imprimé. Le pilote calcule à chaque tic un déplacement de
chaque centre de cellule (texture `forme`), et tout ce qui est montré passe par lui :

- une ondulation lente (bruit de valeur lissé, longueur d'onde `onduleL` 10 cellules, amplitude `ondule` 0,30) et un tremblé
  propre à chaque cellule (`tremble` 0,15), tirés à la graine de la peau : ils cassent la régularité des mailles et des deltas ;
- les sommets de chaîne (cellules dont les deux plus fortes veines l'emportent : la troisième est sous la moitié de la
  deuxième) sont lissés trois fois vers le milieu de leurs deux voisines de chaîne : l'escalier d'une diagonale devient une
  droite de biais, un coin droit s'arrondit ;
- deux chaînes parallèles à moins de 2,3 cellules se rapprochent chacune de 0,4 cellule (`rails`) : un tronc large plutôt que
  deux pistes côte à côte ; les cellules qui bordent une chaîne suivent son lissage (`suitGaine` 0,6) ;
- le déplacement est plafonné à 0,4 cellule (deux centres voisins ne se croisent jamais) et rejoint sa nouvelle valeur à 30 %
  par tic (pas de saut quand une veine naît ou meurt).

Les agents vivent toujours dans la maille logique : ils y lisent le corps et les veines telles quelles. Seule leur trace est
déplacée : un agent dépose en p + depl(p) et flaire la piste au même endroit. La composition et la diffusion, qui partent d'un
point affiché, reviennent à la maille par l'inverse (deux pas de point fixe ; `FORME_GLSL` dans `src/sim.js`). `courbe` 0 rend
la maille telle quelle, pour comparer.

![Téléphone, 262 144 places, t = 577 s : la forme courbée (courbe 1), aae18b3](img/peau-telephone-262k-courbe1.jpg)
![Le même corps 3 s plus tard, la maille telle quelle (courbe 0) : angles droits, escaliers, segments droits, aae18b3](img/peau-telephone-262k-courbe0.jpg)

## La matière

Deux classes d'agents partagent la texture d'agents (B.w, le tempérament, tranche) :

- **Transport** (70 % des places, piste R) : suivent les veines du pilote, dans un tube de demi-largeur
  `tubeK` × demi-largeur du trait + `tubeM` (1,6 × 0,11 × 8 × D^(1/4) + 0,5 unités). Aux carrefours, un agent choisit son départ
  par le remplissage de chaque veine (sa piste rapportée à la densité voulue pour sa force) et un tirage stable qui lui est propre.
  Sur une veine, la vitesse suit le débit net et le pouls.
- **Voile** (30 %, piste G) : une dentelle Physarum à la façon de la v1 sur le tissu, balancée par le flux du tissu au rythme du pouls.

La hiérarchie tient à trois réglages : la densité voulue dans un tronc franc (`rhoVeine` 2,2), sa part dans la plus fine des
veines (`rhoFine` 0,12) et sur le tissu (`rhoVoile` 0,20). Un tronc est large et plein, un capillaire fin et pâle, le tissu une
membrane (avec 0,35 / 0,32 / `tubeK` 1,0, la largeur vue d'un tronc n'était que 1,24 à 1,29 fois celle d'un capillaire au
téléphone à 577 s ; voir les mesures).

Vie et mort : un agent naît dans une place libre, en un point tiré dans la boîte du corps, avec une probabilité qui suit le poids
du lieu ; les cellules jeunes ont un sursaut de naissances (`front` 12). Hors du corps il meurt en moins d'une seconde et la
piste y évapore davantage. Durée de vie moyenne 7 s (transport) et 9 s (voile). La capacité (unités de matière que 2 097 152
agents représentent) vaut 200 000 × (agents / 2 097 152)^0,3.

### Le pouls

360 pas de peau par battement (6 s), calés sur les tics logiques. Le gros des agents de transport bat, recule un peu au creux,
mais avance vers l'aval (`pouls[0] = (biaisFlux + sin) / (1 + biaisFlux)`, `biaisFlux` 0,6) ; les porteurs de grains de lumière
(un tous les 6 unités le long d'un tronc franc) ne reviennent jamais : ils filent à la systole et s'arrêtent presque au creux
(`biais` 1).

### Le trait de secours et la composition

Le trait de secours est une lueur douce par arête montrée, sans bord net, dessinée sous la matière ; sa demi-largeur suit
D^(1/4) mais reste sous 0,2 cellule (la composition ne lit que les six arêtes du carré où tombe le pixel : une lueur plus large
s'y couperait en marches de cellule) ; une onde lente y court vers l'aval. Son éclat suit `P.secours` (bouton « Veines », V).
La composition n'ajoute aucune passe à celle de la v1 : elle lit en plus les quatre textures de la maille, le tissu en B-spline
cubique. Les grains se voient au travers de la matière (le corps est translucide : un lobe posé sur un grain prend sa teinte
verte et ses cristaux y scintillent). La cible posée est un anneau froid, d'au moins 1,6 pixel d'épaisseur, tracé par-dessus la
matière.

## La page d'essai

`v2.html` (module `src/v2/demo.js`) : scénario des neuf grains (boîte ronde de 42 cellules de rayon, maille 120 × 90, corps semé
au centre), la logique à 10 tics par seconde.

- Un clic pose la cible de croissance ; clic droit ou Maj + clic : couper ; molette : zoom. Boutons : Joueur scripté (A),
  Couper (X), Veines (V), Matière (M), Pause (Espace).
- Adresse : `?auto` (le joueur scripté du prototype), `&touch` ou `&profil=1|2`, `&f=0|1|2` (cran du profil), `&aw=…&ah=…&r=…`,
  `&dpr=…`, `&t=300`, `&pause`, `&toile=823x707` (impose la définition de la toile, pour comparer un coût à la v1).
- Profils (`src/quality.js`) : ordinateur 2048 × 1024 agents (r 1,5, défaut) ; téléphone 512 × 512 (r 0,75, défaut) et
  512 × 256 (r 0,5, cran bas).

![Téléphone presque carré (823 × 707), 25 s après un vrai clic sur le grain du nord-est : l'anneau de la cible, aae18b3](img/peau-page-telephone.jpg)

## Mesures

Banc : Chrome sans fenêtre (`tools/banc.ps1`), une carte graphique de bureau, par ANGLE/Direct3D 11. Le profil téléphone y est
simulé (fenêtre 839 × 802, densité 2,6) : il compte le travail, pas la vitesse d'un vrai téléphone. Toutes les mesures viennent
de la partie de référence (joueur scripté) ; la logique y est jouée depuis le début jusqu'à l'instant dit, la peau repart de zéro
et s'installe (4 s, 6 s pour le coût). Le code mesuré est celui de 92e14dd et de aae18b3 (identiques hors des scripts de banc).
Commandes : `powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\<script> -Page v2.html -Requete "…"`,
avec `-Requete "mute"` (ordinateur), `"mute&touch&dpr=2.6" -Largeur 839 -Hauteur 802` (téléphone, 262 144 places) ou
`"mute&touch&f=0&dpr=2.6" -Largeur 839 -Hauteur 802` (téléphone, cran bas, 131 072 places).

| quoi | valeur | script, profil, commit |
|---|---|---|
| allure « circuit » : part du gradient de la piste des cordons à moins de 7,5° d'un axe ou d'une diagonale de la maille (1/3 pour des directions quelconques), 577 s | téléphone : 0,414 courbée, 0,483 telle quelle ; ordinateur : 0,396 et 0,478. L'excès sur 1/3 baisse de 46 % et 57 % | `peau-forme.mjs`, téléphone et ordinateur, aae18b3 |
| matière hors du corps (part de la piste à plus d'une cellule de toute cellule vivante) | 0 à 577 s (téléphone, ordinateur) ; au plus 0,0004 au cran bas (180, 300, 577 s) | `peau-forme.mjs` (téléphone et ordinateur, aae18b3), `peau-hierarchie.mjs` (cran bas, aae18b3) |
| tissu sans matière (cellules de biomasse > 0,3 sous le dixième de la piste voulue) | téléphone 262 144 : 0,5 % (180 s), 0 (300 s), 0,5 % (577 s) ; cran bas : 0, 0, 0,1 % ; ordinateur 577 s : 1,9 % | `peau-hierarchie.mjs` (92e14dd ; cran bas aae18b3), `peau-forme.mjs` |
| hiérarchie tronc / capillaire, téléphone 262 144, 577 s, phases 0 / 0,25 / 0,5 / 0,75 | luminance sur l'axe : 1,44 / 1,42 / 1,45 / 1,60 fois ; largeur vue : 1,33 / 1,52 / 1,22 / 1,45 fois | `peau-hierarchie.mjs`, téléphone, 92e14dd |
| la même à 300 s | luminance 1,24 / 1,31 / 1,47 / 1,45 ; largeur vue 1,01 / 1,05 / 1,01 / 1,00 | idem |
| la même, cran bas, 577 s | luminance 1,50 / 1,42 / 1,49 / 1,65 ; largeur vue 1,34 / 1,43 / 1,22 / 1,44 (300 s : 1,02 à 1,10) | `peau-hierarchie.mjs`, cran bas, aae18b3 |
| la même avec l'ancien réglage (`rhoFine` 0,35, `rhoVoile` 0,32, `tubeK` 1,0), téléphone 262 144, 577 s, phases 0,25 / 0,75 | luminance 1,34 / 1,47 ; largeur vue 1,29 / 1,24 | `peau-hierarchie.mjs … "mute&touch&dpr=2.6&essais=defaut\|rhoFine=0.15,rhoVoile=0.22,tubeK=1.3\|rhoFine=0.1,rhoVoile=0.18,tubeK=1.5"`, premier jeu, 84f6e14 |
| sens du flux (déplacement des agents de transport le long du flux net, par quarts de battement, unités/s) | 300 s : gros des agents +10,1 / +8,0 / −1,3 / −0,4, part nette 0,83 ; porteurs +35,7 à +8,8, part nette 1. 577 s : +7,1 / +5,6 / −1,2 / −0,5, part nette 0,76 ; porteurs 1 | `peau-flux.mjs`, téléphone, aae18b3 |
| le même avec l'ancien réglage (`biaisFlux` 0,25, `biais` 0,6), 577 s | gros des agents +7,6 / +6,6 / −4,1 / −3,5, part nette 0,30 ; porteurs 0,85 | `peau-flux.mjs … &instants=577&essais=defaut\|biaisFlux=0.6,biais=1`, 75d4d8d |
| front qui pousse (11 cellules nées de 331 à 332 s) : luminance rapportée à un tissu mûr sans veine | 0,89 à 0,5 s d'âge moyen, 1,01 à 1 s, 1,25 à 2 s | `peau-5-front.mjs`, téléphone, aae18b3 |
| corps coupé (disque de 4 cellules sur un cordon) | piste à 10 % en 0,75 s, luminance à 10 % (au-dessus de la gélose nue) en 1,5 s | idem |
| coût au pire moment (577 s, ~960 cellules), téléphone, toile 823 × 707 | pas de peau, carte seule (passes) : 0,158 ms (agents 0,050, dépôt 0,083, diffusion 0,022) ; image 0,084 ms ; 262 144 places actives (toutes) ; 56,7 images/s | `peau-cout.mjs … "mute&touch&dpr=2.6&toile=823x707"`, 92e14dd |
| v1, téléphone, même toile, scène chargée (niveau 7, 40 s, trois organismes) | pas 0,173 ms ; image 0,080 ms | `peau-6-v1.mjs -Requete "mute&touch&aw=512&ah=512&r=0.75&niveau=7&duree=40" -Largeur 839 -Hauteur 802` (sans `-Page`), 92e14dd |
| coût au pire moment, ordinateur, toile 1264 × 625 | passes 0,662 ms (agents 0,200, dépôt 0,382, diffusion 0,058) ; image 0,130 ms ; 1 437 696 places actives sur 2 097 152 ; 57 images/s | `peau-cout.mjs`, ordinateur, 92e14dd |
| v1, ordinateur, même toile, scène chargée | pas 0,942 ms ; image 0,123 ms | `peau-6-v1.mjs -Requete "mute&aw=2048&ah=1024&r=1.5&niveau=7&duree=40"`, 92e14dd |
| processeur, 577 s | logique 0,35 à 0,38 ms par tic, pilote 0,90 à 0,98 ms par tic (dont la forme), soit environ 1,3 ms toutes les 100 ms | `peau-cout.mjs` (champ `mesure`), téléphone et ordinateur, 92e14dd |
| chapelet (piste aux sommets des 24 plus grosses veines / au milieu de leurs arêtes) | 1,015 (1,001 à 1,055 selon les essais) : la matière ne se tasse pas aux sommets | `peau-perles.mjs`, téléphone, 7c4a2de |

Coût : au pire moment de la partie, le pas de peau coûte sur la carte autant que la v1 dans une scène chargée au téléphone
(0,158 contre 0,173 ms) et 30 % de moins sur ordinateur (0,662 contre 0,942 ms) ; l'image coûte autant. Aucun plafond
supplémentaire n'a donc été posé : au téléphone la fenêtre active est pleine (262 144 places) et la population est déjà bornée
par la capacité (au-delà de 85 % des places, chaque agent dépose davantage). `mesurer()` donne aussi un pas de 0,277 ms
(téléphone) et 0,764 ms (ordinateur) : il compte en plus, un pas sur six, un tic de logique et de pilote sur le processeur, qui
recouvre en partie le travail de la carte graphique.

## Captures

Les scripts écrivent leurs captures dans `shots/` sur la machine du banc (hors du dépôt). Copies dans `docs/v2/img/` ; chacune
a été regardée :

| fichier | script, profil, commit | instant | ce qu'elle montre |
|---|---|---|---|
| `img/peau-ordinateur-577.jpg` | `peau-regard.mjs &instants=180,300,577`, ordinateur, aae18b3 | 577 s | les neuf grains reliés : troncs larges et courbes, capillaires fins et pâles, grains teintés sous la matière, anneaux des grains |
| `img/peau-telephone-262k-courbe1.jpg` | `peau-forme.mjs`, téléphone, aae18b3 | 577 s | la forme courbée : coins arrondis, droites de biais, ondulation des longs segments |
| `img/peau-telephone-262k-courbe0.jpg` | `peau-forme.mjs`, téléphone, aae18b3 | 580 s | la maille telle quelle (`courbe` 0) : angles droits, escaliers, segments droits à 45° près |
| `img/peau-telephone-131k-577.jpg` | `peau-regard.mjs &instants=60,300,577`, cran bas, 92e14dd | 577 s | 131 072 places : le réseau entier se lit, troncs plus épais que les capillaires, aucune matière hors du corps |
| `img/peau-grain-ordinateur.jpg` | `peau-regard.mjs`, ordinateur, aae18b3 (gros plan ×4) | 577 s | le grain le plus entouré de veines : sous la matière, sa teinte verte et ses cristaux restent visibles dans son anneau |
| `img/peau-front.jpg` | `peau-5-front.mjs`, téléphone, aae18b3 (gros plan ×4) | 332 s | les pointes qui poussent, à 0,5 s d'âge moyen des cellules nées : déjà allumées |
| `img/peau-page-telephone.jpg` | `peau-8-page.mjs`, téléphone, aae18b3 | 74 s | la page entière à 823 × 707, 25 s après un vrai clic : l'anneau froid de la cible sur le grain du nord-est, le corps qui y pousse |

Autres captures des scripts (machine du banc) : `peau-forme-<profil>-<agents>-c0/-c1-tronc` et `-sansgrains-tronc` (gros plans
du plus gros tronc), `peau-hierarchie-<profil>-<agents>-577-0/25/50/75` (les quatre phases), `peau-perles-…`, `peau-cout-…`,
`peau-regard-…-<t>-tronc/-grain`, `peau-5-extinction-…`, `peau-8-page-<profil>-0`.

## Limites connues

- La hiérarchie tient surtout à l'éclat (1,24 à 1,65 fois sur l'axe d'un tronc) ; à 300 s, la largeur vue d'un tronc n'est pas
  plus grande que celle d'un capillaire (1,00 à 1,10) : la piste du téléphone (1 texel par unité, 0,67 au cran bas) et la
  diffusion élargissent un capillaire à 7 à 10 unités, et les capillaires mesurés à 300 s sont souvent dans les deltas, près
  d'autres veines. La mesure elle-même est grossière (24 arêtes, profil pris au milieu d'une arête).
- Les troncs gardent un grain en perles à l'œil (gros plans) alors que la piste n'est pas plus forte aux sommets (`perles` 1,015) :
  ce sont des grumeaux d'agents, que le relief et la rampe vers le blanc soulignent. Non résolu.
- Les deltas des grains restent des peignes de petites arêtes, adoucis par le tremblé mais pas défaits ; deux veines parallèles
  à plus de 2,3 cellules restent deux traits.
- Le tube d'un tronc (jusqu'à 9,3 unités de demi-largeur) déborde d'une cellule de large : la matière peut dépasser de quelques
  unités le bord dessiné du tissu (jamais de plus d'une cellule : mesure « hors du corps »).
- Le verre de la boîte reprend la lueur de la matière qui passe à moins de 7 unités de la paroi (effet de la composition de la
  v1) : en face d'une veine qui longe la paroi, une tache floue étirée vers l'extérieur se voit sur le verre (captures à 577 s).
  Ce n'est pas de la matière, mais l'œil peut la prendre pour de la lumière hors du corps.
- Le pilote coûte environ 1 ms par tic sur le processeur du banc (la forme et ses rails comptent pour beaucoup) : sur un
  téléphone, plusieurs fois plus, toutes les 100 ms.
- Mesures faites sur une seule carte de bureau ; le téléphone y est simulé, aucun vrai téléphone n'a été mesuré. Les scènes de
  comparaison v1 (niveau 7) et v2 (neuf grains) ne sont pas les mêmes : on compare des scènes chargées de même ordre.
- Le corps du prototype « morphologie » est surtout fait de veines : la partie de référence n'a guère de lobes larges ; le
  remplissage des lobes n'a été regardé qu'au tout début (60 s) et sur les cordons.

## Suite

- Mesurer sur de vrais téléphones (cadence, échauffement) et régler les crans `f` et la capacité selon l'appareil.
- Écrire l'adaptateur du corps porté (`src/logique/`) et donner à chaque organisme sa peau (et sa palette).
- Donner aux troncs une vraie largeur au téléphone (piste plus fine sous les troncs, ou tube plus large avec moins de densité).
- Défaire les peignes des deltas (fusionner à l'affichage les petites arêtes parallèles d'un grain) et lisser les grumeaux des troncs.
- Alléger la forme dans le pilote (rails et lissage seulement sur les chaînes qui ont changé).
