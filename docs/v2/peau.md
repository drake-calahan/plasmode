# La peau de la v2

La matière lumineuse de la v1 (la traînée d'agents Physarum calculée sur la carte graphique) habille le corps logique de la v2. La
logique (`src/v2/reseau.js`, déterministe, sur le processeur) décide de tout ; la peau ne fait que la montrer. Le corps de la page
d'essai est celui du prototype « morphologie » dans sa version finale ; `tests/reseau.test.mjs` vérifie qu'il en rejoue les
empreintes (partie de référence, graine 7, joueur scripté, une coupe à 300 s, la famine à 480 s).

Ce texte décrit la passe 4. Le code de la peau (`src/v2/peau.js`, `src/sim.js`, `src/render.js`, `src/v2/demo.js`) est celui de
`67bc23d` (branche v2-peau) ; les commits suivants ne touchent que les outils de banc (`tools/banc/`), les images de ce dossier et
ce texte. Toutes les mesures citées ont été faites sur ce code.

**Ce qui a changé depuis la passe 3.** La passe 3 (`789769b`) peignait la forme : un lit lisse tiré du corps, une crête par veine,
un contour, et des agents (tisserands, porteurs) pour la texture. Elle a été refusée. Consigne du 6 décembre : la matière visible
redevient la traînée d'agents libres de la v1, et la logique ne sert qu'à trois choses, un masque dur, un faible attrait vers les
veines qui croît avec D, la modulation de la vitesse et du dépôt des agents par le flux et le pouls. Aucun lit lisse ni aucune crête
ne sont peints : l'attrait oriente les agents, il ne se voit pas. Le lit, les tisserands, les porteurs et le contour vivant ont
disparu ; les ondes de l'affichage, `versEcran` / `versLogique` et l'interface du pilote restent.

![Téléphone simulé, 262 144 places d'agents, t = 577 s (le corps le plus grand de la partie), phase 0,25 du pouls](img/peau-telephone-262k-577.jpg)

## Sens unique

```
logique (src/v2/reseau.js, 10 tics/s)  →  pilote (src/v2/peau.js)  →  carte graphique (SimPeau, src/sim.js ; drawPeau, src/render.js)
```

- Le pilote lit le corps et écrit cinq petites textures à la résolution de la maille (120 × 90 cellules dans le scénario des neuf
  grains). Il n'importe rien, n'utilise pas WebGL et n'écrit jamais dans le corps : `tests/peau.test.mjs` le vérifie (l'état du
  corps est le même avant et après douze tics du pilote, et ni la logique ni son scénario n'importent la peau ou la carte graphique).
- Aucune lecture de la carte graphique ne revient à la logique ni au pilote. Les seules lectures sont les outils de banc de la
  page d'essai (`__v2.couverture`, `hierarchie`, `chapelet`, `directionsImage`, `profilTronc`, `lumiereCellules`, `compter`…), qui
  n'écrivent que dans leur résultat.
- La logique garde ses règles : + − × ÷, `Math.sqrt`, aucun hasard ni horloge. Le hasard de la peau ne la touche pas.

## Ce que montre la peau

### La matière : la traînée des agents, comme en v1

Chaque pas de peau (60 par seconde) fait les trois passes de la v1 : les agents, le dépôt, la diffusion. Un agent a trois capteurs
et tourne vers le plus fort (au hasard si celui de devant est le plus faible). Ce qu'il flaire : sa piste,
`log(1 + min(piste, saturation)) − 0,9 × max(0, piste − saturation)` (au-delà de la saturation il la fuit : des mailles, pas des
boudins), plus l'attrait des veines (plus bas). Il dépose un point par pas ; la piste se mêle pour 5 % à sa moyenne 3 × 3 (la
diffusion) et s'évapore (× 0,90 par pas, l'évaporation de la v1). Réglages (`REGLAGES_PEAU`) : vitesse 9 unités/s (× 0,85 à 1,15 selon la place),
capteur à 1,5 unité, angle 0,55 rad, virage 0,42 rad, agitation 0,12, saturation 1,3, vie 6 s (× 0,6 à 1,4), dépôt 0,15 ×
saturation par pas. Le capteur court et les agents lents sont à l'échelle de l'écran de la v2, qui montre son monde plus grand que
la v1 ; la piste a 2 texels par unité de monde (R 1,5 : 1927 × 1445 texels au téléphone 262 144 et à l'ordinateur ; R 1, 1285 × 964
texels, au cran bas).

### Les trois usages de la logique

Le pilote décrit le corps dans cinq petites textures ; une passe « champ », une fois par tic logique (`SimPeau.faireChamp`), en
tire trois choses dans le plan affiché, à 4 texels par cellule.

1. **Le masque, dur.** L'union de disques de rayon 0,45 cellule autour des cellules vivantes et de bandes de demi-largeur 0,4
   entre deux cellules vivantes voisines (diagonales comprises), élargies de 1,6 × le niveau de la veine le long des veines ; le
   rayon est borné à 1,95 cellule (`RMAX`) : rien ne déborde de plus de 1,45 cellule du carré d'une cellule vivante. Un agent ne
   franchit pas le bord : il reste sur place et repart dans une direction tirée au sort (les murs de la v1). Si le corps se retire
   de sous un agent, sa place se libère sans rien déposer ; hors du masque la piste est effacée à chaque pas (`hors` 0). Les agents
   naissent dans le corps et seulement là : chaque place libre tire un point dans la boîte englobante du corps et n'y naît que selon
   le poids de naissance du point, nul hors du masque.
2. **L'attrait, invisible.** Une colline basse le long de l'axe de chaque veine, dont la hauteur croît avec D : 0 pour la veine la
   plus fine (D = 3), 1 pour un tronc franc (D ≥ 1 500), selon D^(1/4) (le niveau de la veine). Sa demi-largeur vaut 0,55 + 1,6 ×
   niveau cellules ; son profil est plat sur 60 % de la demi-largeur puis tombe vite, une bande où les agents restent sans converger
   sur l'axe : un tronc devient un faisceau de brins, pas un fil. Il entre dans ce que flaire un agent avec le poids 0,6 (la piste y
   vaut au plus log(1 + 1,3) ≈ 0,83). Le poids de naissance suit la même bande : 2,2 sur le tissu, jusqu'à 6 sur la bande d'un tronc
   franc (la veine la plus fine garde le poids du tissu) ; 0,15 agent par texel de piste là où il vaut 1. Les troncs sont des
   faisceaux denses, les capillaires des réseaux fins, le tissu une dentelle sans direction. Rien de l'attrait n'est dessiné.
3. **Le flux et le pouls.** Le débit net (moyenne glissante sur 2 s du débit signé de chaque arête) donne à chaque cellule une
   direction et une intensité (√(débit / 3), bornée à 1). Le battement (360 pas de peau, 6 s, calé sur les tics logiques) va de
   −0,25 à 1 (`biaisFlux` 0,6). Il tire un peu le cap des agents vers l'aval (au plus 0,2 × le virage par pas, au plus fort du
   battement) et les fait aller plus vite vers l'aval, moins vite vers l'amont (`elan` 0,45 : vitesse × (1 + 0,45 × intensité ×
   battement × cos θ)). Le **pouls** est une onde qui part de l'amont à chaque battement et descend le flux net : le pilote calcule,
   pour chaque cellule vivante, la distance parcourue par le flux net depuis l'amont (plus court chemin le long des arêtes où il
   coule à plus de 2 % du débit de référence ; texture `onde`, lissée dans le temps). La crête vaut `(0,5 + 0,5 sin(k d − ω t))^6`
   × la systole au carré (nulle au creux du battement) × l'intensité du flux, de longueur d'onde 40 unités, à 22 unités/s. Sur
   son passage un agent dépose jusqu'à 1,4 fois plus (`onde.depot` 0,4), et la composition l'avive comme la pulsation de la v1. Le
   réglage `depotFlux`, qui ferait déposer plus au plein débit, est à 0.

Rien d'autre du corps n'entre dans la matière : la biomasse ne compte ni dans le masque ni dans les naissances (une cellule vivante a
le même masque quelle que soit sa biomasse) ; la composition lit en plus la satisfaction (le gris de la faim) et les grains.

Le front : une cellule née depuis moins de 12 tics est jeune (jeunesse 1 à la naissance, 0 au bout de 12 tics) ; une place libre y
naît jusqu'à 61 fois plus volontiers (`sursautNaissance` 60 : probabilité × (1 + 60 × jeunesse)). Une pointe de tissu neuve atteint
95 % de l'éclat du tissu mûr en 1 s (C7 plus bas).

### La composition

Une seule passe, avec l'ombrage de la v1 tel quel, puis la suite commune aux deux versions (`_suite` : sprites, obscurité, halo,
étalonnage). Pour chaque pixel :

- la matière est la piste, rien d'autre : densité d = 1 − exp(−0,9 × piste), la même rampe de couleur que la v1 (l'or profond,
  moyen et chaud), le même relief humide tiré de la piste sur trois texels, le même reflet, la même ombre douce (ses décalages
  ramenés à l'écran de la v2). L'éclat vaut 0,35 + 0,5 d + 1,5 × crête × d : la pulsation de la v1, ici la crête de l'onde du pouls.
  Là où la piste est nulle, rien n'est peint : le fond reste la gélose de la v1 ;
- une cellule affamée (satisfaction de la logique sous 0,12, pleine couleur à 0,5) vire au gris, comme la v1 ;
- les grains se voient au travers de la matière (le corps est translucide : un lobe posé sur un grain prend sa teinte verte, ses
  cristaux y scintillent) ; la cible posée est un anneau froid d'au moins 1,6 pixel, par-dessus la matière ; le halo s'arrête au
  verre de la boîte ronde.

![Téléphone, 262 144 places, gros plan ×4 sur le plus gros tronc à 300 s : un filet de mailles polygonales, plus serré sur le grain ; deux capillaires en brins](img/peau-telephone-262k-300-tronc.jpg)

### Les ondes : la maille courbée à l'affichage

La maille logique n'a que huit directions ; montrée telle quelle, elle a l'allure d'un circuit imprimé. L'affichage la courbe par
quatre ondes de cisaillement tirées à la graine, des vagues transverses qui plient les droites sans les épaissir : deux courtes dont
le vecteur d'onde suit un axe de la maille (longueur d'onde 3,0 à 3,9 cellules, cisaillement 0,68 : elles plient les courses le
long des axes) et deux longues qui suivent les diagonales (8,5 à 9,8 cellules, cisaillement 0,44), chacune à 4° près de sa
direction. Un point affiché q montre le point logique

    versLogique(q) = q + Σ e_j sin(k_j · q + φ_j),   e_j ⟂ k_j,   |e_j| |k_j| = cisaillement de l'onde j

`versEcran` en est l'inverse (Newton : jusqu'à 16 pas dans le pilote, 3 sur la carte graphique). `tests/peau.test.mjs` vérifie que
l'aller-retour revient à moins de 10⁻⁶ unité, que le jacobien de `versLogique` reste au-dessus de 0,15 sur 4 000 points de la
maille (l'affichage ne s'y replie pas), et que toute course droite de 5 pas de la maille (axes et diagonales), partout dans la
boîte ronde, s'écarte de sa corde de plus de 0,25 cellule à l'écran : sur 19 080 courses, la plus droite s'en écarte de 0,262
cellule, la moyenne de 0,856. Ces ondes ne dépendent que de la graine, pas du temps : le test vaut à tout instant. La carte graphique
fait le même calcul (`ONDES_GLSL`, `src/sim.js`) : le champ est calculé au point `logique(q)` de chaque texel affiché, et
l'interface (un clic, une cible, un grain, un anneau) passe par `peau.versEcran` / `peau.versLogique` pour pointer la bonne cellule.
Le centre affiché d'une cellule vivante s'écarte de son centre logique de 0,68 à 0,70 cellule en moyenne, de 1,31 au plus (300 à
577 s).

## Le pilote : interface

Les appels sont ceux des passes précédentes ; ils n'ont pas changé.

```js
import { Peau, REGLAGES_PEAU } from './src/v2/peau.js';
const peau = new Peau({ W, H, cell: 8, agents: sim.N, finesse: sim.finesse, graine: 1 }, reglages);   // reglages : surcharge de REGLAGES_PEAU
peau.tic(corps, net = false);   // après chaque tic logique : relit le corps, refait les textures (net : sans lissage, après un saut)
const P = peau.pas();           // à chaque pas de peau (60 par seconde) : avance le pouls et son onde, rend les nombres du pas
sim.televerser(peau);           // si peau.version a changé : envoie les cinq textures (texSubImage2D) et refait le champ
sim.step(P);                    // agents, dépôt, diffusion
sim.preparerImage();            // avant une image (drawPeau l'appelle) : ne fait plus rien, la composition lit la piste telle quelle
ren.drawPeau(sim, temps, E);    // la composition ; E : les nombres de P qu'elle lit (pulsation, pulsK, ondes, matiere, trait), la boîte, la cible, voir
peau.regler({ ... });           // change des réglages en cours de route (recalcule P, et les ondes si elles changent)
peau.versLogique(x, y);         // le point logique que montre le point affiché (x, y), unités de monde
peau.versEcran(x, y);           // l'inverse : où s'affiche le point logique (x, y)
```

Le contenu de `E` a suivi les nombres de la composition (`pulsation` et `pulsK` remplacent `pouls`, `dent`, `litK`, `moyenne` et
`bord` de la passe 3) ; `sim.faireLit(P)` reste comme autre nom de `faireChamp` pour les outils de banc.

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

### Les textures

Celles du pilote (W × H texels, une ligne par ligne de cellules) :

| texture | format | contenu |
|---|---|---|
| `corps` | RGBA8 | R biomasse affichée (lissée : 70 % du chemin par tic en montant, 60 % gardés en tombant) · G force de veine au sommet · B satisfaction · A grain restant |
| `aretes` | RGBA32F | une valeur par arête avant : partie entière = force (0 : pas une veine ; 1 à 255 : D^(1/4) de `Dvis` 3 à `Dfort` 1 500), partie décimale = débit net signé (0,5 : nul ; au-dessus : de la cellule vers sa voisine) |
| `flux` | RGBA8 | RG direction du flux net qui traverse la cellule (128 = nul) · B son intensité √(débit / 3) · A jeunesse (255 à la naissance, 0 après 12 tics) |
| `dentelle` | RGBA8 | R présence (toute cellule vivante, lissée dans le temps : le masque la lit) · G amplitude de veine · B amplitude × niveau (outils de banc) · A présence du tissu |
| `onde` | R32F | distance parcourue par le flux net depuis l'amont (unités de monde), lissée (30 % du chemin par tic) : le pouls la descend |

Une sixième, `forme`, reste à 128 pour les outils : la forme est analytique (les ondes). Une arête n'est pas montrée comme une veine
si D < `Dvis`, ou si ses deux bouts touchent, à une cellule près, une veine 50 fois plus forte (la gaine d'un tronc).

Sur la carte graphique : le **champ** (RGBA16F, deux cibles de 480 × 360 texels, refaites à chaque tic) porte en cible 0 le masque,
l'attrait (× masque), le poids de naissance et l'intensité du flux, en cible 1 le flux net dans le plan affiché (la direction
logique ramenée à l'écran par l'inverse du jacobien de `logique`), la distance de l'onde et l'intensité ; la **piste** (RGBA16F : R
la piste, G le masque, pour les outils) ; les **agents** (deux textures RGBA32F : position, cap ; état, drapeau, âge, tempérament).

### Les nombres du pas (`peau.P`, des `Float32Array` envoyés en uniformes)

`boite` (la boîte englobante du corps, élargie de deux cellules), `naitre` (probabilité de naissance par place libre et par pas,
sursaut au front), `actifs` (places traitées), `pouls` (battement, systole), `ondes`, `masque`, `attrait`, `poids`, `agent`,
`agent2`, `courant` (biais de cap, élan), `pulsation` (l'onde du pouls : nombre d'onde, phase, netteté, amplitude), `pulsK`
(surcroît de dépôt, éclat), `dep`, `decay`, `diff`, `hors` (dépôt, évaporation, diffusion), `trait`, `secours` (le trait de
secours, bouton « Veines »), `matiere` (mode de composition des outils).

### La population

Le pilote ne lit jamais la carte graphique : il ne compte pas les agents, il les estime (`peau.est`, un modèle en boucle ouverte).
La demande est de 0,15 agent par texel de piste là où le poids de naissance vaut 1, intégrée sur le corps (`mesures.poids` : la
surface × 2,2, plus le surplus des bandes de veines). Chaque place libre tire un point dans la boîte englobante et y naît avec une
probabilité k × poids ; k est réglé pour que les naissances compensent les morts (vie 6 s) et comblent un manque en 0,6 s. La
fenêtre active (les lignes de la texture d'agents que SimPeau traite) suit la demande × 1,25 plus 0,4 % des places ; elle
s'élargit aussitôt et ne rétrécit qu'au-delà de 15 %. Si la demande dépasse 90 % des places, elle est réduite et le pilote le dit
(`peau.mesures.echelle` < 1) : aucun plafond muet. Le réglage `pleine` (banc seulement) rend toutes les places actives et règle les
naissances pour elles : la population reste celle de la partie, le coût est le pire. Les agents en vie n'ont pas été comptés à la
passe 4.

## La page d'essai

`v2.html` (module `src/v2/demo.js`) : scénario des neuf grains (boîte ronde de 42 cellules de rayon, maille 120 × 90, corps semé
au centre), la logique à 10 tics par seconde, la peau à 60 pas par seconde.

- Un clic pose la cible de croissance ; clic droit ou Maj + clic : couper ; molette : zoom. Boutons : Joueur scripté (A), Couper
  (X), Veines (V, le trait de secours), Matière (M), Pause (Espace).
- Adresse : `?auto` (le joueur scripté), `&touch` (profil téléphone), `&f=0` (cran bas), `&dpr=…`, `&t=…`, `&pause`,
  `&toile=823x707` (impose la définition de la toile, pour comparer à la v1), `&aw=…&ah=…&r=…` (agents, finesse de la piste),
  `&mute`.
- Profils (`src/quality.js`, communs à la v1 et inchangés) : ordinateur 2 097 152 places ; téléphone 262 144 ; téléphone, cran
  bas, 131 072. La finesse de la piste de la v2 est fixée dans `src/v2/demo.js` (`R_PEAU` : 1,5 à l'ordinateur et au téléphone,
  1 au cran bas) ; la v1 a 1,5 à l'ordinateur mais 0,75 et 0,5 aux deux crans du téléphone : au téléphone, la piste de la v2 a
  quatre fois plus de texels que celle de la v1.

## Mesures

**Le banc.** Chrome sans fenêtre (`tools/banc.ps1`), une carte graphique de bureau, par ANGLE/Direct3D 11. Toutes les mesures
citées ici ont été faites là. Le profil téléphone y est simulé (fenêtre 839 × 802, densité 2,6 : toile de 1052 × 903 pixels, 1,26
pixel par unité de monde) : il compte le travail, pas la vitesse d'un vrai téléphone. Pour comparer à la v1 à définition égale, la
dentelle et le coût prennent au téléphone la toile de la v1 (`&toile=823x707`) ; l'ordinateur a une toile de 1264 × 625 (0,87
pixel par unité). Toutes les mesures viennent de la partie de référence (joueur scripté).

Commande : `powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\<script> -Page v2.html -Requete "<requête>" -Largeur 839 -Hauteur 802`.
Requêtes : téléphone 262 144 `mute&touch&dpr=2.6` ; cran bas 131 072 `mute&touch&f=0&dpr=2.6` ; ordinateur `mute`, avec
`-Largeur 1280 -Hauteur 720`. La v1 se mesure de même avec `-Page index.html`. Les options des scripts passent par la requête
(`&instants=300`, `&t=420`…).

Instants réels. « t s » veut dire : la logique est jouée jusqu'au tic 10 t, la peau repart de zéro et s'installe pendant que la
logique continue, puis attend au plus un battement (60 tics) pour chaque phase demandée. `peau-criteres.mjs`, `peau-dentelle.mjs`,
`peau-halo.mjs`, `peau-planche.mjs`, `peau-suite.mjs` : 4 s d'installation (tics 10 t + 40 à 10 t + 100) ; `peau-kymo.mjs` : 120
tics à partir du tic 10 t + 40 ; `peau-ondes.mjs` : tic 10 t + 20 ; `peau-front.mjs` : naissances à partir du tic 3310 ;
`peau-cout.mjs` : tic 5830 (960 cellules). Les chiffres bruts (JSON, sans le nom de la carte) sont à côté de la planche finale,
dans le dossier du projet (`plasmode-v2/peau3/final/mesures/passe4-pc.json`).

| critère | mesure | résultat | tenu | script, profil |
|---|---|---|---|---|
| C1 la maille ne se lit pas | part du gradient de luminance de la matière seule (pondéré par son carré) à moins de 7,5° d'un axe ou d'une diagonale de la maille ; 1/3 pour des directions quelconques ; seuil 0,37 ; phase 0,25. Enveloppe : la même mesure après un flou d'une cellule (la forme sans sa dentelle). Et les courses droites de 5 pas (voir « Les ondes ») | 300 / 420 / 577 s : 0,333 / 0,338 / 0,341 ; enveloppe 0,323 / 0,327 / 0,325. Courses : la plus droite à 0,262 cellule de sa corde (19 080 courses) | oui | `peau-criteres.mjs &crit=C1`, téléphone 262 144 ; `npm test` |
| C3 aucune cellule vivante vide | cellules vivantes sans aucun pixel doré (R − B > 0,10 et R > 0,12), le tissu (aucune veine montrée ne le traverse) et les veines comptés à part, sur la matière seule et sur l'image entière, phases 0,25 / 0,75 / 0,8 / 0,85 (0,8 : le creux du pouls) ; seuil 99 % de chaque classe | 180 s : 100 % partout (tissu 28 à 33 cellules, veines 174 à 178). 300 s : tissu 100 % partout ; veines 100 % (matière seule), 99,71 % sur l'image (une cellule, phase 0,25). 420 s, tissu (94 à 104 cellules) : matière seule 100 % dans deux essais sur quatre, 98,98 % et 98,08 % dans les deux autres ; image sous 99 % à la phase 0,75 ou 0,8 dans chacun des quatre essais (97,96 à 98,98 % : une ou deux cellules), au moins 99 % aux phases 0,25 et 0,85 ; veines au moins 99,51 %. 577 s : 100 % partout (tissu 194 à 206) | non : le tissu à 420 s, au creux | `peau-criteres.mjs &crit=C3&phasesC3=0.25,0.75,0.8,0.85`, téléphone 262 144 |
| C4 rien hors du corps | pixels de matière (luminance > 0,06, matière seule) à plus de 1,5 cellule du carré de toute cellule vivante ; pixels dorés sur le verre | 0 et 0 à tous les instants et phases de C3 | oui | idem |
| halo | pixels dorés de l'image finale, dans la boîte ronde, à plus de 1,5 cellule (distance euclidienne exacte) de tout pixel de matière ; phases 0,25 et 0,8 | téléphone 262 144 : 0 à 300 et 577 s (45 319 à 81 032 pixels dorés ; le plus loin à 1,38 cellule de la matière). Ordinateur : 29 et 20 pixels à 300 s (0,11 % et 0,09 %), 258 et 0 à 577 s (0,57 % et 0) | presque aucun | `peau-halo.mjs` (adb0a08), téléphone 262 144 et ordinateur |
| C5 tronc / capillaire | largeur vue, en unités de monde (points d'un profil en travers, un par unité de −16 à 16, au-dessus de la mi-hauteur entre le fond pris aux bouts et le pic ; image affichée), au milieu des 24 plus grosses veines et de 24 capillaires (D de 1,5 à 4 fois le seuil des veines montrées), tous ceux du corps, pris à intervalles réguliers ; phases 0 / 0,25 / 0,5 / 0,75 ; seuil 1,5. Pour mémoire, les capillaires « isolés » (sans veine 1,5 fois plus forte à deux cellules de leurs bouts, à plus de deux cellules du bord des grains) | 300 s : 1,51 / 1,54 / 1,61 / 1,34 (tronc 21,0 / 19,8 / 19,4 / 18,4 unités ; capillaires 14,0 / 12,8 / 12,0 / 13,8) ; isolés 2,84 / 3,76 / 3,64 / 3,94. 577 s : 2,01 / 2,15 / 1,51 / 1,99 (tronc 19,4 / 19,4 / 15,8 / 18,5 ; capillaires 9,7 / 9,0 / 10,5 / 9,3) ; isolés 2,93 / 3,44 / 2,62 / 3,76 | non : 300 s, phase 0,75 | `peau-criteres.mjs &crit=C5`, téléphone 262 144 |
| C6 pas de chapelet | le long des 5 plus gros troncs, luminance de la matière seule lissée sur une cellule, max / min hors carrefours et loin des grains, phases 0,75 / 0,8 / 0,85 ; seuil 1,6 | pire : 1,94 / 1,87 / 1,90 (300 s), 2,68 / 2,46 / 2,38 (420 s), 3,29 / 2,81 / 2,37 (577 s) | non | `peau-criteres.mjs &crit=C6`, téléphone 262 144 |
| C7 le front s'allume | cellules nées en 0,5 s à partir de 331 s, hors des veines (aucune veine montrée ne les traverse, à la naissance comme pendant la mesure) : luminance moyenne (matière seule) rapportée à une référence fixe, celle de 17 cellules de tissu mûr prise une fois avant la poussée (0,3358) ; seuil 80 % en 1 s | 5 cellules nées hors des veines (sur 8) : 12,7 % à 0,25 s, 42,8 % à 0,5 s, 71,6 % à 0,75 s, 94,7 % à 1 s, 117,8 % à 1,25 s, 126 % à 1,5 s, 128 % à 2 s, 123 % à 3 s | oui | `peau-front.mjs`, téléphone 262 144 |
| C8 le sens du flux se voit | kymographe le long du plus long des cinq plus gros troncs, une rangée par pas de peau pendant 12 s (deux battements), le tronc cadré ×2,2 (2,77 pixels par unité) ; ce qui bouge : passe-haut dans le temps (±60 rangées), passe-bande le long du chemin (±6 moins ±24 pixels) ; décalage le plus corrélé entre rangées distantes de 0,2 s ; « accord » : même signe que le flux de la logique, au moins 2 unités/s, 60 % des paires, aval / amont 1,3 | 300 s : +6,63 unités/s, flux +, 708 paires sur 708 dans le sens du flux, aval / amont 6,35. 420 s : −5,6, flux −, 705 sur 705, 4,8. 577 s : −3,04, flux −, 99,4 % de 656, 2,06. Sans l'onde du pouls (`onde.eclat=0,onde.depot=0`), 300 s : +6,27, 708 sur 708 : ce qui avance est la dentelle des agents. En plus : la suite de huit gros plans (captures) | oui, en gros plan (voir les limites) | `peau-kymo.mjs &t=300&lisse=6&zoom=2.2&temps=60&ecart=12` (puis `&t=420`, `&t=577`), téléphone 262 144 ; `peau-suite.mjs` |
| C9 le grain sous la matière | regardé sur les gros plans des grains | la teinte verte et les cristaux du grain se voient sous la dentelle dense (577 s, gros plan du grain ; 300 s, gros plan du tronc) | oui | `peau-planche.mjs` |
| C12 carte et pilote d'accord | masque du champ lu par la carte au centre affiché (`versEcran`) de chaque cellule : > 0,9 sur les vivantes, < 0,05 sur les mortes à plus de deux cellules du corps ; témoin : la même lecture au centre logique | 300 / 420 / 577 s : 409 / 409, 705 / 705, 957 / 957 vivantes, et toutes les mortes loin du corps. Témoin : 91,2 %, 86,4 % et 86,0 % des vivantes seulement | oui | `peau-ondes.mjs &instants=300,420,577` (e9d5c1d), téléphone 262 144 |

Le kymographe et le pouls. Le pouls se voit aussi dans l'éclat moyen du tronc : sur le chemin du kymographe à 300 s, il varie de
0,47 à 0,55 avec une période d'environ 6 s ; sans l'onde, il est plat. Lue sur la vue entière (1,26 pixel par unité), la dérive de
la dentelle (environ 6 unités/s, 0,4 pixel en 0,05 s) ne se mesure pas : à 300 s, aucune des 717 paires distantes de 0,05 s n'est
décalée ; à 0,5 s d'écart, +0,47 unité/s, 206 paires décalées, toutes vers l'aval, mais sous le seuil de 2 unités/s. D'où le cadrage
×2,2 et le filtrage. La crête du pouls, elle, descend à 22 unités/s : la suite de huit gros plans ×8 à 0,25 s d'écart pendant la
systole (300 s, phases 0,12 à 0,41) la montre ; le profil de luminance le long du chemin aval se décale de +12, +40, +54, +44,
+40, +16 et +12 pixels d'une image à la suivante (10,1 pixels par unité), tous vers l'aval : 16 à 21 unités/s au plus fort de la
systole, 5 à 6 au début et à la fin. Le sens du débit net dans ce cadre (`peau-suite.mjs` le rend avec les captures) : vers le haut
à gauche, l'onde passant de 19 à 121 unités.

C3 au creux, de près. Les cellules de tissu sans or à 420 s : (94, 39), biomasse affichée 0,26 à 0,30, née avant le départ de la
peau, satisfaction 0,82, à 5,4 cellules d'un grain ; (77, 75), biomasse 0,45 ; (63, 61), biomasse 0,35, née au tic même de la
mesure. La biomasse n'entre pas dans la matière : leur faible biomasse est un indice, pas la cause. Dans deux essais sur quatre, la
matière seule (sur fond noir) leur donne de l'or ; sur l'image entière, leur matière, trop pâle, ne passe plus le seuil de l'or.

### La dentelle, v1 et v2

`peau-dentelle.mjs` compte les trous sur l'image finale (halo compris), pour la v2 comme pour la v1 (`index.html`, dans l'état de
`tools/banc/fumee.mjs` : boîte I, intro passée, la partie avancée de 5 s puis 1,5 s d'attente, soit 6,8 à 7 s de jeu), à la même
définition. Matière : un pixel doré ; trou : une plage de
pixels non dorés (4-connexes) d'au moins 4 pixels entourée de matière ; enveloppe : en v2, les pixels qui montrent une cellule
vivante ; en v1 (qui n'a pas de cellules), la matière et ses trous. Part des trous = aire des trous / aire de l'enveloppe ; trous
par cellule = nombre de trous / cellules vivantes (en v1 : / l'aire de l'enveloppe en cellules de la v2 à cette définition). En v2,
un trou va à la classe de la cellule que montrent la plupart de ses pixels : tissu, veine, tronc (D ≥ 200) ; « veines » compte
veines et troncs. La v2 donne aussi la part des trous selon la définition de la v1 (matière et trous). Consigne : la v2 à au moins
2/3 de la v1 sur les deux grandeurs.

Téléphone 262 144, toile 823 × 707 (part des trous ; trous par cellule) :

| instant, phase | tout | tissu | veines | troncs | part, définition v1 |
|---|---|---|---|---|---|
| 300 s, 0,25 | 0,132 ; 0,43 | 0,080 ; 0,28 | 0,143 ; 0,47 | 0,128 ; 0,51 | 0,119 |
| 300 s, 0,8 | 0,182 ; 0,61 | 0,075 ; 0,31 | 0,204 ; 0,67 | 0,225 ; 0,85 | 0,198 |
| 577 s, 0,25 | 0,142 ; 0,49 | 0,041 ; 0,15 | 0,170 ; 0,58 | 0,126 ; 0,57 | 0,408 |
| 577 s, 0,8 | 0,174 ; 0,57 | 0,065 ; 0,28 | 0,203 ; 0,65 | 0,221 ; 0,95 | 0,333 |
| v1, trois essais | 0,217 ; 0,066 · 0,059 ; 0,050 · 0,100 ; 0,069 | | | | |

Ordinateur 2 097 152, toile 1264 × 625 :

| instant, phase | tout | tissu | veines | troncs | part, définition v1 |
|---|---|---|---|---|---|
| 300 s, 0,25 | 0,089 ; 0,31 | 0,055 ; 0,21 | 0,096 ; 0,33 | 0,069 ; 0,32 | 0,070 |
| 300 s, 0,8 | 0,135 ; 0,45 | 0,040 ; 0,15 | 0,154 ; 0,51 | 0,144 ; 0,63 | 0,143 |
| 577 s, 0,25 | 0,116 ; 0,39 | 0,033 ; 0,12 | 0,138 ; 0,47 | 0,090 ; 0,43 | 0,348 |
| 577 s, 0,8 | 0,150 ; 0,46 | 0,035 ; 0,13 | 0,180 ; 0,55 | 0,167 ; 0,68 | 0,418 |
| v1, trois essais | 0,016 ; 0,020 · 0,014 ; 0,026 · 0,023 ; 0,029 | | | | |

Lecture. La v1 varie beaucoup d'un essai à l'autre dans le même état (part des trous 0,06 à 0,22 au téléphone). Trous par cellule :
la v2 en a partout au moins trois fois les 2/3 de la v1 (au téléphone, 0,15 au moins contre 2/3 × 0,069 = 0,046). Part des trous,
au téléphone : contre l'essai médian de la v1 (2/3 × 0,100 = 0,067), la v2 passe partout sauf le tissu à 577 s (0,041 et 0,065) ;
contre le meilleur essai (2/3 × 0,217 = 0,145), elle passe au creux du pouls pour le tout, les veines et les troncs, mais pas à la
systole (tout 0,132 et 0,142, troncs 0,128 et 0,126, veines 0,143 et part selon la définition de la v1 0,119 à 300 s), ni pour le
tissu (0,04 à 0,08). À l'ordinateur, la v2 passe partout, de loin. Côte à côte (image plus bas), la v1 a des parois plus épaisses
et plus lumineuses, de grands trous ronds et un halo plus fort ; la v2, des brins plus fins, beaucoup de petits trous et un halo
plus faible.

### Coût au pire moment (C10)

Le pire moment : t = 577 s, le corps le plus grand (960 cellules), la logique jouée depuis le début, la peau installée 6 s, toutes
les places actives (`&pleine`). La v1 est mesurée de la même façon (`peau-6-v1.mjs`, page `index.html`) sur une scène chargée
(niveau 7, 40 s, trois organismes), même toile (823 × 707 au téléphone, 1264 × 625 à l'ordinateur), à son profil (piste de 1290 ×
540 texels au téléphone, 860 × 360 au cran bas, 2580 × 1080 à l'ordinateur). Les deux scripts chauffent la carte 2 s puis font 5
tours de 120 pas et 120 images ; on rend la médiane et chaque tour. Peau par image = un pas + un sixième de champ + une image (la
v1 : un pas + une image). Seuil : 1,3 fois la v1.

| profil | peau par image, v2 (médiane ; tours), par essai | dont agents, dépôt, diffusion, image | pilote, logique (ms par tic) | v1 par image (médiane), par essai | rapport v2 / v1 |
|---|---|---|---|---|---|
| téléphone 262 144 | 0,235 ms (0,230 à 0,240) ; 0,242 (0,235 à 0,245) | 0,057 à 0,059 ; 0,077 à 0,078 ; 0,030 à 0,031 ; 0,065 à 0,068 | 0,78 à 0,81 ; 0,36 à 0,38 | 0,273 ; 0,292 | 0,80 à 0,89 |
| téléphone 131 072 | 0,156 ms (0,152 à 0,156 ; un tour à 0,464, un accroc de l'image) | | pilote 0,78 | 0,218 | 0,72 |
| ordinateur 2 097 152 | 0,665 ms (0,638 à 0,669) ; 0,665 (0,662 à 0,667) | 0,229 ; 0,301 ; – ; 0,112 | pilote 0,75 à 0,78 | 1,114 | 0,60 |

Commandes (v2 : peau 67bc23d, outils 0adb569 ; v1 : 233dbbf, son code n'a pas changé depuis) : `peau-cout.mjs` avec
`"mute&touch&dpr=2.6&toile=823x707&pleine"`, `"mute&touch&f=0&dpr=2.6&toile=823x707&pleine"` (`-Largeur 839 -Hauteur 802`) et
`"mute&pleine"` ; `peau-6-v1.mjs -Page index.html` avec `"mute&touch&aw=512&ah=512&r=0.75&niveau=7&duree=40"`,
`"mute&touch&aw=512&ah=256&r=0.5&niveau=7&duree=40"` (`-Largeur 839 -Hauteur 802`) et `"mute&aw=2048&ah=1024&r=1.5&niveau=7&duree=40"`.
La page tient 57 images par seconde au téléphone pendant la mesure ; au pire moment, `echelle` vaut 1 et toutes les places sont
actives. La v2 du téléphone, avec quatre fois plus de texels de piste que la v1, coûte encore moins qu'elle.

### C11 : ce qui ne change pas

- L'interface du pilote est celle décrite plus haut ; `npm test` passe (20 essais sur 20, dont les 8 de `tests/peau.test.mjs` et
  ceux de `tests/reseau.test.mjs`) et `npm run verifier` est sans erreur.
- Les crochets de banc de `src/v2/demo.js` restent (`__v2.recommencer`, `sauter`, `avancer`, `vue`, `capture`, `reperes`, `info`,
  `peau.phase`) : `peau-planche.mjs` a tourné sans changement aux trois profils.
- `src/v2/reseau.js` et `src/v2/scenario.js` n'ont pas changé ; aucune lecture de la carte graphique ne revient à la logique.
- La classe `Sim` de la v1 (`src/sim.js`, lignes 1 à 657) est celle de la branche main, à une fonction près (`setWorldSize`) ;
  `src/quality.js` est celui de main ; `index.html` tourne (le coût, la dentelle et les captures de la v1 ci-dessus en viennent).

## Captures

Les scripts écrivent leurs captures dans `shots/` sur la machine du banc (hors du dépôt). Copies dans `docs/v2/img/` ; chacune a
été regardée. Toutes viennent du banc de la carte graphique, sur le code de peau `67bc23d`.

| fichier | script, profil | instant | ce qu'elle montre |
|---|---|---|---|
| `img/peau-telephone-262k-577.jpg` | `peau-planche.mjs`, téléphone 262 144 | 577 s, phase 0,25 | les neuf grains reliés : troncs en dentelle large et dense, capillaires en brins fins, grains verts sous la matière dans leurs anneaux ; rien sur le verre |
| `img/peau-telephone-262k-300-tronc.jpg` | idem, gros plan ×4 | 300 s | le plus gros tronc : un filet de mailles polygonales, plus serré et plus clair sur le grain ; deux capillaires en brins |
| `img/peau-telephone-262k-577-grain.jpg` | idem, gros plan ×4 | 577 s | un grain où arrivent cinq veines : sa teinte verte et ses cristaux se voient sous la dentelle (C9) |
| `img/peau-telephone-131k-577.jpg` | `peau-planche.mjs`, cran bas 131 072 | 577 s | le même corps à 131 072 places : brins plus maigres, la hiérarchie se lit encore |
| `img/peau-ordinateur-577.jpg` | `peau-planche.mjs`, ordinateur 2 097 152 | 577 s | toile 1264 × 625 : la même dentelle, plus petite à l'écran ; nutriments en points dans la gélose |
| `img/peau-ordinateur-577-tronc.jpg` | idem, gros plan ×4 | 577 s | les deux troncs le long du verre : dentelle dense et lumineuse, avec son halo ; un grain en filet à droite |
| `img/peau-v1-v2-telephone.jpg` | `peau-dentelle.mjs` (v1 : `index.html`, état de `fumee.mjs`, 6,9 s de jeu ; v2 : téléphone 262 144), assemblée | v2 : 577 s, phase 0,25 | v1 et v2 à la même définition (823 × 707), le cadre bleu agrandi ×2 : parois épaisses, grands trous ronds et halo fort en v1 ; brins fins, petits trous et halo faible en v2 |
| `img/peau-dentelle-trous-300.jpg` | `peau-dentelle.mjs`, téléphone 262 144, toile 823 × 707 | 300 s, phase 0,8 | ce que compte la mesure : matière en or, trous en cyan |
| `img/peau-suite-pouls-300.jpg` | `peau-suite.mjs &t=300&x=267&y=479&zoom=8&pas=15`, téléphone 262 144, assemblée | 300 s, phases 0,12 à 0,41 | huit gros plans ×8 à 0,25 s d'écart : la lueur du pouls monte vers le haut à gauche, dans le sens du débit net (flèche) |
| `img/peau-front.jpg` | `peau-front.mjs`, téléphone 262 144, gros plans ×4, assemblée | 331 à 333 s | une pointe qui pousse dans l'anneau de la cible : ses cellules nées hors des veines, de 0,25 à 1,5 s après leur naissance (12,7 % à 126 % de l'éclat du tissu mûr) |
| `img/peau-kymo-300.jpg` | `peau-kymo.mjs &t=300&lisse=6&zoom=2.2&temps=60&ecart=12`, téléphone 262 144 (réduite) | 300 à 312 s | kymographe du tronc (temps vers le bas) : à gauche la luminance, à droite ce qui bouge ; les traits descendent vers la droite, le sens du flux |

La planche complète des trois profils (60, 180, 300, 420, 577 s ; gros plans du tronc, d'un grain, du front, d'un cordon et du
creux du pouls à 300 et 577 s ; huit phases du tronc à 300 s), faite par `peau-planche.mjs`, est dans le dossier du projet
(`plasmode-v2/peau3/final/`, noms `planche-<profil>-<agents>-<t>[-cadrage].jpg`), avec les images de la dentelle
(`dentelle-v1-*`, `dentelle-v2-*`, `comparaison-v1-v2-*`), de la suite du pouls, du front, des kymographes et `INDEX-passe4.txt`,
qui les décrit.

![v1 et v2 à la même définition (téléphone, toile 823 × 707) ; en dessous, le cadre bleu agrandi ×2](img/peau-v1-v2-telephone.jpg)
![Un grain à 577 s, gros plan ×4 : la teinte verte et les cristaux sous la dentelle](img/peau-telephone-262k-577-grain.jpg)
![Huit gros plans à 0,25 s d'écart pendant la systole : la lueur du pouls descend le flux](img/peau-suite-pouls-300.jpg)
![Une pointe qui pousse, 0,25 à 1,5 s après la naissance de ses cellules](img/peau-front.jpg)
![Kymographe du tronc à 300 s : deux battements, une rangée par pas de peau](img/peau-kymo-300.jpg)

## Limites connues

- **C3 n'est pas tenu au creux du pouls à 420 s.** Dans chacun des quatre essais, à la phase 0,75 ou 0,8, une ou deux cellules de
  tissu sur une centaine n'ont aucun pixel doré sur l'image entière (97,96 à 98,98 %) ; ce sont des cellules de faible biomasse affichée (0,26 à
  0,45, un indice seulement : la biomasse n'entre pas dans la matière), et une cellule née au tic même de la mesure. La cause n'est
  pas établie. Sur la matière seule, le tissu est à 100 % dans deux essais sur quatre. Les
  essais diffèrent parce que le hasard des agents change d'un passage à l'autre.
- **C5 n'est pas tenu partout.** À 300 s, phase 0,75, un tronc se voit 1,34 fois plus large que la moyenne de tous les capillaires
  (1,51 à 1,61 aux trois autres phases, 1,51 à 2,15 à 577 s). Les capillaires couchés contre un tronc ou un grain prennent la largeur
  vue de leur voisin ; les capillaires isolés se voient 2,6 à 3,9 fois plus fins qu'un tronc.
- **C6 n'est pas tenu.** Le long d'un tronc, la luminance lissée sur une cellule varie de 1 à 1,9 (300 s), jusqu'à 3,3 (577 s), au
  lieu de 1,6 : la dentelle des agents libres a des trous, et la mesure les voit. La passe 3 tenait C6 parce que ses troncs étaient
  un lit lisse peint, ce que la consigne exclut. Les réglages essayés n'y font rien (série à 577 s, phase 0,8, toile 823 × 707,
  233dbbf : 2,25 par défaut ; biais de cap 0,6 : 2,43 ; 1 : 6,59 ; biais 0,6 et élan 0,8 : 2,64). La dentelle voulue et C6 se
  contredisent : c'est à décider.
- **La dentelle du tissu reste en deçà de la meilleure v1.** Part des trous du tissu au téléphone : 0,04 à 0,08, contre 0,06 à 0,22
  pour la v1 ; à la systole, le tout et les troncs sont juste sous les 2/3 du meilleur essai de la v1 (voir le tableau).
- **Les brins sont plus fins que les parois de la v1, et le halo plus faible.** La courbe de tons et le halo sont ceux de la v1 ;
  la matière de la v2, plus mince, en allume moins (comparaison côte à côte). Le halo de l'ordinateur ne passe 1,5 cellule de la
  matière qu'entre les deux troncs parallèles du bord, à la systole de 577 s (0,57 % des pixels dorés), et sur un arc de l'anneau
  d'un grain à 300 s (la frange de l'aberration chromatique du profil ordinateur sur l'anneau blanc).
- **Le sens du flux ne se mesure qu'en gros plan.** Sur la vue entière, la dérive de la dentelle (environ 6 unités/s) fait moins
  d'un pixel en 0,05 s : le kymographe n'y voit rien ; cadré ×2,2 et filtré, il la voit à trois instants. La crête du pouls
  (22 unités/s) se suit à l'œil sur la suite de gros plans ; aucune vidéo n'a été regardée.
- **C7 repose sur une seule poussée** (331 s : 5 cellules nées hors des veines, 17 cellules de référence).
- **La population est estimée, pas comptée**, et elle n'a pas été recomptée à la passe 4.
- Mesures faites sur une seule carte de bureau ; le téléphone y est simulé, aucun vrai téléphone n'a été mesuré. Les scènes de
  comparaison du coût, v1 (niveau 7) et v2 (neuf grains), ne sont pas les mêmes : on compare des scènes chargées de même ordre. La
  v1 n'a été mesurée qu'une fois au cran bas et à l'ordinateur.

## Suite

- Trancher entre la dentelle et C6 (par exemple mesurer l'uniformité d'un tronc à l'échelle de sa largeur plutôt qu'à celle d'une
  cellule), puis régler les troncs en conséquence.
- C3 au creux : comprendre pourquoi ces cellules de tissu restent pâles (peu de voisines vivantes, un masque étroit, peu de
  passages d'agents ?) et y faire naître plus d'agents, puis remesurer à 420 s.
- Rapprocher l'épaisseur des brins et l'éclat du halo de ceux de la v1 (mesurer la largeur des brins en pixels dans les deux
  versions, puis régler la densité et le dépôt).
- Mesurer sur de vrais téléphones (cadence, échauffement) et régler les crans selon l'appareil.
- Écrire l'adaptateur du corps porté (`src/logique/`) et donner à chaque organisme sa peau (et sa palette).
- Compter les agents par une lecture différée et rare (hors logique) pour recaler le modèle de population.
