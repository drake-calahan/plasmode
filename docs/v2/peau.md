# La peau de la v2

La matière lumineuse de la v1 (les agents Physarum de la carte graphique) habille désormais le corps logique de la v2
(le prototype de base porté dans `src/v2/reseau.js`, déterministe, sur processeur). La logique décide de tout ; la peau
ne fait que la montrer.

![La peau au banc, profil ordinateur, 2 097 152 places d'agents, t = 306 s](img/peau-ordinateur.jpg)

## Sens unique

```
logique (src/v2/reseau.js, 10 tics/s)  →  pilote (src/v2/peau.js)  →  carte graphique (SimPeau, src/sim.js ; drawPeau, src/render.js)
```

- Le pilote lit le corps et écrit trois petites textures à la résolution de la maille (120 × 90 dans le scénario des neuf
  grains). Il n'importe rien, n'utilise pas WebGL et n'écrit jamais dans le corps : `tests/peau.test.mjs` le vérifie
  (l'état du corps est le même avant et après douze tics du pilote, la logique rejoue la même partie qu'une peau la regarde
  ou non, et ni la logique ni son scénario n'importent la peau ou la carte graphique).
- Aucune lecture de la carte graphique ne revient à la logique. Les seules lectures sont les outils de banc de la page
  d'essai (`__v2.compter`, `sonder`, `mesurer`, `contraste`), qui n'écrivent que dans leur résultat.
- La logique garde ses règles : + − × ÷, `Math.sqrt`, aucun hasard ni horloge. Le hasard de la peau (sur la carte graphique)
  ne la touche pas.

## Le pilote : interface

```js
import { Peau, REGLAGES_PEAU } from './src/v2/peau.js';
const peau = new Peau({ W, H, cell: 8, agents: sim.N, finesse: sim.finesse }, reglages);   // reglages : surcharge de REGLAGES_PEAU
peau.tic(monde, net = false);   // après chaque tic logique : relit le corps, refait les textures (net : sans lissage, après un saut)
const P = peau.pas();           // à chaque pas de peau (60 par seconde) : avance le pouls, rend les nombres du pas
sim.televerser(peau);           // SimPeau envoie les textures si peau.version a changé (texSubImage2D, 3 × 120 × 90 texels)
sim.step(P);                    // agents, dépôt, diffusion
peau.regler({ ... });           // change des réglages en cours de route (recalcule P)
```

Ce que le pilote lit du corps, et rien d'autre : `W`, `H`, `tick`, `alive[i]`, `m[i]` (biomasse), `D[4i + k]` et `Q[4i + k]`
(conductance et débit des quatre arêtes « avant » : est, sud, sud-est, sud-ouest), `phi[i]` (le débit va du plus concentré au
moins concentré) et, s'ils existent, `sat[i]` (satisfaction) et `food[i]` (grain restant).

### Les trois textures (W × H texels, une ligne par ligne de cellules)

| texture | format | contenu |
|---|---|---|
| `corps` | RGBA8 | R biomasse affichée (lissée : 70 % du chemin par tic en montant, 60 % gardés en tombant) · G force de veine au sommet (la plus forte arête qui touche la cellule) · B satisfaction · A grain restant (0 à 1 d'un grain plein) |
| `aretes` | RGBA32F | une valeur par arête avant (est, sud, sud-est, sud-ouest). Partie entière : force, 0 si D < `Dvis`, sinon 1 à 255 selon D^(1/4) entre `Dvis` (3) et `Dfort` (150). Partie décimale : débit signé, 0,5 ± 0,49 × √(Q / `Qref`) (au-dessus de 0,5 : de la cellule vers sa voisine) |
| `flux` | RGBA8 | RG direction du flux net qui traverse la cellule (128 = nul) · B son intensité · A jeunesse (255 à la naissance de la cellule, 0 après 12 tics) |

### Les nombres du pas (`peau.P`, des `Float32Array` envoyés en uniformes)

- `boite` : boîte englobante du corps (les places libres y tirent leur point de naissance).
- `naitre` : probabilité de naissance par place libre (transport, voile), sursaut sur les cellules jeunes, part des porteurs de grains.
- `actifs` : places actives. SimPeau ne traite que les premières lignes de la texture d'agents qui les contiennent ; la fenêtre
  s'élargit aussitôt et ne rétrécit qu'au-delà de 15 % (les lignes abandonnées sont vidées pendant deux pas).
- `dep`, `decay`, `diff`, `fxDecay`, `fxDiff`, `fxK` : dépôt par agent et piste (la piste d'une région à la densité voulue vaut
  1,1 × la matière par unité de surface, comme en v1).
- `veine` (tube que suivent les agents : demi-largeur, pente, densité de la veine la plus fine, portée), `trait` (trait de secours),
  `remplir` (choix aux carrefours), `pouls`, `cours`, `mort`, `front`, `bord`, `grain`, `traitA/B/C` (capteurs par classe).
- `secours` : éclat conseillé du trait de secours, 0,62 − 0,09 × log2(agents / 131 072), borné à [0,22 ; 0,62]
  (0,62 à 131 072 agents, 0,53 à 262 144, 0,26 à 2 097 152).

## La matière

Deux classes d'agents partagent la texture d'agents (B.w, le tempérament, tranche) :

- **Transport** (70 % des places, piste R) : suivent les veines du pilote. À chaque carrefour, un agent choisit son départ par le
  remplissage de chaque veine (sa piste rapportée à la densité voulue pour sa force, `remplirPoids` 1,5) et un tirage stable
  propre à l'agent (`remplirHasard` 0,35) : la boucle se ferme sur ce que l'on voit, les capillaires reçoivent leur part au lieu
  d'être désertés par les troncs. Sur une veine, la vitesse suit le débit et le pouls.
- **Voile** (30 %, piste G) : une dentelle Physarum à la façon de la v1 sur le tissu (capteurs, saturation au-delà de laquelle
  l'agent fuit sa propre piste, répulsion de l'autre classe). Il est balancé par le flux du tissu au rythme du pouls.

Vie et mort :

- Un agent naît dans une place libre, en un point tiré dans la boîte du corps, avec une probabilité proportionnelle au poids
  du lieu (veine ou tissu, biomasse) ; les cellules jeunes ont un sursaut de naissances (`front` 12) : un front qui pousse
  s'allume tout de suite.
- Hors du corps, un agent a faim (`mortDehors`) et meurt en moins d'une seconde ; la piste y évapore davantage (`hors`).
  Un agent qui bute contre le bord fait demi-tour.
- Durée de vie moyenne 7 s (transport) et 9 s (voile) : la matière se renouvelle et suit le corps.
- La population voulue vient de la surface des veines et du tissu × la densité voulue (`rhoVeine` 2,2 ; `rhoFine` 0,35 ;
  `rhoVoile` 0,32) × agents par unité de matière. La capacité (unités de matière que 2 097 152 agents représentent) vaut
  200 000 × (agents / 2 097 152)^0,3 : avec peu d'agents, chacun représente moins de matière que la règle de trois, et un
  téléphone garde assez d'agents par unité de surface pour tisser sa dentelle.
- `bordVoile` (0,3 × min(1, log2(agents / 262 144) / 3)) : aversion du voile pour le bord du tissu (biomasse affichée sous 0,4),
  dont les cellules jeunes sont exemptées. Sans elle, la dentelle longe le bord et s'y épaissit en liseré ; à 0,8, les cordons
  fins s'éteignent. Elle est nulle à 262 144 agents et moins : avec si peu d'agents, ce sont les brins qui longent le bord qui
  dessinent les cordons fins.
- `attraitFront` vaut 0 : à 0,8, le voile courait vers les cellules jeunes et désertait les cordons mûrs, éteints (voir les
  deux captures de cordon plus bas ; piste du voile sur le tissu +55 % sans lui, banc téléphone).

### Le pouls

360 pas de peau par battement (6 s), calés sur les tics logiques. Le gros des agents de transport va et vient
(`pouls[0] = (biaisFlux + sin) / (1 + biaisFlux)`, `biaisFlux` 0,25 : il recule, mais avance davantage vers l'aval) ; les
porteurs de grains de lumière (un tous les 6 unités le long d'un tronc franc) vont nettement vers l'aval (`biais` 0,45).

### Le trait de secours

Dessiné dans la composition, sous la matière : un trait net par arête veine, demi-largeur `traitK` × cellule × D^(1/4)
(0,11 × 8 × D^(1/4) unités, jamais plus fin qu'un pixel), des tirets qui courent vers l'aval au rythme du pouls. Son éclat suit
`P.secours` : il porte la lecture des veines quand les agents sont rares (téléphone) et s'efface derrière la matière à
2 097 152 agents. Bouton « Veines » (V) de la page pour l'éteindre ou le rallumer.

### Composition

Pas de nouvelle passe plein écran : la composition existante lit en plus les trois textures de la maille (120 × 90). Le bord
du tissu est échantillonné en B-spline cubique (4 lectures bilinéaires) pour suivre des courbes et non l'escalier des cellules ;
le tissu est une membrane ambrée translucide sous la dentelle ; les grains sont des disques verts dont l'éclat suit ce qu'il en reste.

## La page d'essai

`v2.html` (module `src/v2/demo.js`) : scénario des neuf grains (boîte ronde de 42 cellules de rayon, maille 120 × 90, goutte
au centre), cadré par la caméra, la logique à 10 tics par seconde.

- Un clic pose la cible de croissance (intention : distance géodésique à la cellule visée) ; clic droit ou Maj + clic : couper ;
  molette : zoom. Boutons : Joueur scripté (A), Couper (X), Veines (V), Matière (M), Pause (Espace).
- Adresse : `?auto` (le joueur scripté du prototype tient la barre), `&touch` ou `&profil=1|2`, `&f=0|1|2` (cran du profil),
  `&aw=…&ah=…&r=…` (agents et finesse de la piste), `&dpr=…`, `&t=300` (partir de la 300e seconde), `&pause`.
- Profils (`src/quality.js`, agents en largeur × hauteur, facteur de piste `r`) : ordinateur 1024 × 1024 (r 1),
  2048 × 1024 (r 1,5, défaut), 2048 × 1024 (r 2) ; téléphone 512 × 256 (r 0,5), 512 × 512 (r 0,75, défaut), 1024 × 512 (r 1).
- `window.__v2` : `monde`, `avancer(secondes)`, `capture(nom)`, `info()`, et pour le banc `recommencer`, `sauter`, `libre`,
  `vue`, `voir`, `regler`, `defaut`, `viser`, `couper`, `mesurer`, `mesurerPasses`, `compter`, `contraste`, `reperes`,
  `lumiere`, `suivre`, `neesDepuis`, `sonder`.

![La page au format d'un téléphone presque carré (823 × 707), 25 s après un clic sur le grain du nord-est](img/peau-page-telephone.jpg)

## Mesures

Banc : Chrome sans fenêtre (`tools/banc.ps1`), carte NVIDIA RTX 4070 Ti SUPER par ANGLE/Direct3D 11. Le coût d'un pas et
d'une image est mesuré en boucle serrée, puis en lisant un texel pour attendre la fin de la carte graphique, de la même
façon pour la v1 (`tools/banc/peau-6-v1.mjs`) et pour la peau (`tools/banc/peau-6-profils.mjs`). Le profil téléphone est
simulé sur la même carte (fenêtre 823 × 707) : il compte le travail, pas la vitesse d'un vrai téléphone.

| quoi | valeur | commande (`powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script …`) |
|---|---|---|
| peau, ordinateur, 2 097 152 places | pas 0,657 ms (agents 0,168 + dépôt 0,382 + diffusion 0,056) ; image 0,125 ms ; 57 images/s ; 1 017 856 places actives, ~716 000 agents en vie | `tools\banc\peau-6-profils.mjs -Page v2.html -Requete "mute"` (1e01510) |
| v1, ordinateur, scène chargée (niveau 7, 40 s, trois organismes) | pas 0,888 ms ; image 0,126 ms | `tools\banc\peau-6-v1.mjs -Requete "mute&aw=2048&ah=1024&r=1.5&niveau=7&duree=40"` |
| peau, téléphone, 262 144 places | pas 0,24 à 0,29 ms (passes 0,156 à 0,165) ; image 0,111 ms ; 57 images/s ; 235 008 places actives | `… peau-6-profils.mjs -Page v2.html -Requete "mute&touch&dpr=2.6" -Largeur 839 -Hauteur 802` (fef1265) |
| v1, téléphone, scène chargée | pas 0,327 ms ; image 0,147 ms | `… peau-6-v1.mjs -Requete "mute&touch&aw=512&ah=512&r=0.75&niveau=7&duree=40" -Largeur 839 -Hauteur 802` |
| peau, téléphone, cran bas, 131 072 places | pas 0,22 ms (passes 0,099) ; image 0,109 ms ; 57 images/s | `… peau-6-profils.mjs -Page v2.html -Requete "mute&touch&f=0&dpr=2.6" -Largeur 839 -Hauteur 802` (1b8f047) |
| logique et pilote (processeur) | 0,52 à 0,61 ms par tic de logique (1 629 cellules), 0,33 à 0,38 ms par tic de pilote, soit moins de 1 ms toutes les 100 ms | `peau-6-profils.mjs` (champ `mesure`) |
| front qui pousse | luminance des cellules nées 0,78 fois celle d'un tissu mûr dès 0,5 s d'âge moyen, 0,95 à 4 s ; piste à 50 % de la piste voulue à 1 s, 80 % à 2,25 s | `… peau-5-front.mjs -Page v2.html -Requete "mute"` (ec0ed55) |
| corps coupé | piste à 10 % en 1,5 s, luminance à 10 % (au-dessus de la gélose nue) en 2 s | `peau-5-front.mjs` (ec0ed55) |
| pouls | gros des agents : de +8,7 à −7,4 unités/s le long du flux sur un battement de 6 s, +0,6 unité/s nette vers l'aval ; porteurs de grains : de +36 à −13,6 unités/s, +8,3 nette | `… peau-4-pouls.mjs -Page v2.html -Requete "mute"` (ec0ed55) |
| piste par région, ordinateur (t = 306 s) | cordons sur l'axe des troncs 1,22, des capillaires 1,27 ; voile sur le tissu 0,20 ; hors du corps 0 | `peau-6-profils.mjs` (champ `contraste`) |
| piste par région, téléphone 262 144 | cordons : troncs 1,03, capillaires 0,99 ; voile sur le tissu 0,32 ; hors du corps 0 | `peau-6-profils.mjs` téléphone |
| réglages comparés (téléphone) | voile sur le tissu : 0,22 avec `attraitFront` 0,8, 0,34 sans ; au cran bas, 0,22 / 0,35 / 0,29 pour `bordVoile` 0 / 0,3 / 0,8 | `… peau-7-reglages.mjs -Page v2.html -Requete "mute&touch&dpr=2.6" -Largeur 839 -Hauteur 802` (8afc28f ; 75719d3 avec `&f=0`) |

Coût : à scène chargée, un pas de peau coûte 26 % de moins que la v1 sur ordinateur (0,657 contre 0,888 ms) et 12 à 26 % de
moins sur téléphone (0,24 à 0,29 contre 0,327 ms) ; l'image coûte autant (ordinateur) ou moins (téléphone). La v1 dans une
scène calme (un seul organisme, début de partie : 0,148 ms par pas au téléphone, `peau-6-v1.mjs -Requete
"mute&touch&aw=512&ah=512&r=0.75"`) est moins chère que la peau sur le corps des neuf grains : le coût de la v1 suit ses
agents en vie, celui de la peau suit la fenêtre de places actives, donc la taille du corps.

## Captures

Les scripts écrivent leurs captures dans `shots/` sur la machine du banc (hors du dépôt). Copies dans `docs/v2/img/` :

| fichier | script | ce qu'elle montre |
|---|---|---|
| `img/peau-ordinateur.jpg` | `peau-6-profils.mjs`, ordinateur | les neuf grains reliés à t = 306 s : lobes remplis d'une dentelle polygonale, cordons de tissu éclairés, veines en étoile sur chaque grain, membrane ambrée au bord, pas de liseré |
| `img/peau-telephone-262k.jpg` | `peau-6-profils.mjs`, téléphone | le même corps avec 262 144 places : la dentelle est plus clairsemée, un liseré suit le bord des lobes, les neuf lobes restent reliés par des cordons visibles ; le trait de secours se lit sous la matière |
| `img/peau-telephone-131k.jpg` | `peau-6-profils.mjs`, téléphone cran bas | 131 072 places : peu de brins à l'intérieur des lobes, liseré marqué, mais le réseau (lobes, cordons, grains) se lit, et le trait de secours dessine les veines (droites, à 45° près) |
| `img/peau-page-telephone.jpg` | `peau-8-page.mjs`, téléphone | la page entière à 823 × 707 : boîte cadrée, neuf grains verts, boutons, aide ; le corps pousse vers la cible posée d'un vrai clic |
| `img/peau-front.jpg` | `peau-5-front.mjs` | un front qui pousse, grossi 4 fois, à 0,5 s d'âge moyen des cellules nées : déjà couvert de dentelle |
| `img/peau-extinction-avant.jpg`, `img/peau-extinction-2s.jpg` | `peau-5-front.mjs` | un cordon de tissu avant la coupe (disque de 4 cellules), puis 2 s après : la dentelle coupée s'est éteinte, seul reste un brin qui passe |
| `img/peau-cordon-attrait-front.jpg`, `img/peau-cordon-sans-attrait.jpg` | `peau-7-reglages.mjs`, téléphone | le même cordon avec `attraitFront` 0,8 (la moitié du cordon n'est qu'une membrane éteinte) et 0 (tout le cordon porte sa dentelle) |

Autres captures produites par les scripts (sur la machine du banc) : `peau-3-veines-large/-tronc/-resille/-front/-tronc-secours`
(concentration sur les veines, trait de secours seul), `peau-4-pouls-0…3` et `peau-4-tirets-a/-b` (la matière et les tirets au
fil d'un battement), `peau-6-<profil>-<agents>-page` (la page avec ses boutons), `peau-7-<variante>-large/-tronc/-cordon`
(comparaison de réglages), `peau-8-page-<profil>-0/-25` (juste après le clic, puis 25 s plus tard).

## Limites connues

- Le corps logique ne connaît que huit directions : ses veines sont des segments droits à 45° près, et les grains ont des
  « deltas » en étoile très réguliers. Le trait de secours les montre tels quels ; la matière les adoucit sans les cacher.
- Avec peu d'agents (téléphone), la dentelle du voile est clairsemée et un liseré de matière suit le bord des lobes (effet de
  bord du Physarum : les agents longent la paroi). L'aversion pour le bord le corrige sur ordinateur mais éteignait des cordons
  fins au téléphone : elle y est nulle.
- Le contraste tronc / capillaire dépend du moment de la mesure : à t = 306 s, la piste moyenne sur l'axe des 24 plus grosses
  arêtes n'est pas plus forte que sur les capillaires (1,22 contre 1,27 sur ordinateur) ; à t = 300 s (peau-7), elle l'est
  nettement au téléphone (2,1 contre 0,8). Les troncs se distinguent surtout par leur largeur et par les grains de lumière.
- Un front qui pousse n'atteint 80 % de la luminance d'un tissu mûr qu'en 2 s (78 % dès 0,5 s) depuis l'aversion pour le bord
  (83 % à 0,5 s sans elle).
- Mesures faites sur une seule carte (RTX 4070 Ti SUPER par ANGLE/Direct3D 11) ; le profil téléphone y est simulé, aucun vrai
  téléphone n'a été mesuré. Les scènes de comparaison v1 (niveau 7) et v2 (neuf grains) ne sont pas les mêmes : on compare des
  scènes chargées de même ordre, pas une même scène.
- Les temps de logique et de pilote sont mesurés pendant le jeu (`performance.now()` autour de `sc.tic()` et `peau.tic()`), sur
  la machine du banc.
- La croissance sans but du prototype (le corps dévore tout quand il n'a plus de cible) et la mort brutale quand un grain
  s'épuise trop tôt sont des défauts de la logique, que la peau montre fidèlement.

## Suite

- Mesurer sur de vrais téléphones (cadence, échauffement) et ajuster les crans `f` et la capacité selon l'appareil.
- Donner au voile une dentelle plus dense au téléphone sans liseré : une aversion pour le bord qui suive la pente de la
  biomasse plutôt que son niveau (les cordons fins ont une biomasse faible mais uniforme).
- Courber les veines à l'affichage (lisser les segments à 45° de la logique dans le pilote : points de contrôle par arête)
  et casser la régularité des deltas en étoile.
- Rendre la hiérarchie tronc / capillaire plus franche à l'œil (largeur du tube, éclat des grains de lumière selon la force).
- Brancher la peau sur le vrai jeu v2 (rivales, plusieurs nutriments, pouls de la logique quand il existera) et non plus
  seulement sur le scénario d'essai.
