# La peau de la v2

La matière lumineuse de la v1 (la traînée d'agents Physarum calculée sur la carte graphique) habille le corps logique de la v2. La
logique (`src/v2/reseau.js`, déterministe, sur le processeur) décide de tout ; la peau ne fait que la montrer. Le corps de la page
d'essai est celui du prototype « morphologie » dans sa version finale ; `tests/reseau.test.mjs` vérifie qu'il en rejoue les
empreintes (partie de référence, graine 7, joueur scripté, une coupe à 300 s, la famine à 480 s).

Ce texte décrit la passe 5. Le code de la peau (`src/v2/peau.js`, `src/sim.js`, `src/render.js`, `src/v2/demo.js`) est celui de
`beb9df8` (branche v2-peau) ; les commits suivants ne touchent que ce texte et ses images. Toutes les mesures citées ont été faites
sur ce code, au banc de la carte graphique, sauf trois passages de C7 et de C8 faits à `c938b0e` : la matière seule, que ces deux
mesures lisent, n'a pas changé depuis (les deux commits suivants ne touchent que le halo de l'image entière), et un passage de
chacune à `beb9df8` redonne exactement les mêmes chiffres. Chaque chiffre est une fourchette sur trois passages au moins (le pire et
le meilleur), sauf là où le texte dit « un passage ».

**Ce qui a changé depuis la passe 4.** Consigne du 6 décembre, 23 h : « la nature de la dentelle est juste ; son échelle et sa
lumière ne le sont pas ». La dentelle se compare à la v1 par la mesure du second contradicteur, versionnée dans `tools/banc/` et
rejouée ici ; C3 et C6 sont redéfinis. La passe 5 a changé cinq choses dans la peau :

1. **L'échelle de la v1, à l'écran.** La piste prend, à l'écran, le texel de la v1 du même cran : 904 × 678 texels au téléphone
   262 144 (0,94 texel par unité de monde), 603 × 452 au cran bas, 1710 × 1283 à l'ordinateur (la passe 4 avait 1927 × 1445
   partout). Les agents ont la vitesse et la portée de capteur de la v1 mesurées en pixels d'écran, multipliées par 0,47 et 0,45
   (vitesse 29 et capteur 5, en unités de la v1, au lieu de 62 et 11) ; la diffusion vaut 0,1 (0,42 en v1), la densité 0,25 agent
   par texel. Les ombres de la composition reprennent les décalages de la v1, ramenés à l'écran de la v2. Ces réglages viennent
   d'essais sur un corps figé (`__v2.figer`, listes b à d de `tools/banc/peau-essais.json`), mesurés par la mesure du second
   contradicteur.
2. **Le bord du masque.** Ce que lit un capteur hors du masque passe de −60 (un mur qu'on fuit de loin) à −0,3 (un vide qu'on
   longe) : les agents tapissent le bord du corps et les cellules de tissu du bord portent de la matière (C3, essais j et k).
3. **L'attrait et l'élargissement des troncs.** La bande d'attrait est plus plate (plateau 0,8 au lieu de 0,6) : la matière gagne
   le flanc des troncs (C3, essais l). L'élargissement du masque le long des veines suit une courbe de leur niveau, nulle sous 0,08
   et pleine à 0,6 (`masque.seuils`) : les capillaires ne s'élargissent plus, les troncs de 300 s presque tout de suite (C5,
   essais m).
4. **Le front.** Un agent né sur une cellule jeune dépose jusqu'à 4 fois plus pendant 1,2 s (`eclatFront` 3, `dureeFront` 1,2) :
   avec des agents trois fois plus rapides, la pointe qui pousse ne montait plus qu'à 0,72 à 0,76 de l'éclat du tissu mûr en 1 s
   (C7).
5. **Le halo borné.** La diffusion porte, dans le canal B de la piste, la proximité du corps : 1 dans le masque, puis décroissante
   au-dehors jusqu'à 0 à une cellule du masque (`halo` 1). La composition l'écrit dans l'alpha de la scène et l'étalonnage final y
   multiplie le halo ; les sprites de la v2 (grains, cible) n'écrivent plus l'alpha. La v1 n'est pas touchée (`uProche` 0, les
   sprites s'ajoutent comme avant).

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
boudins), plus l'attrait des veines (plus bas) ; hors du masque, −0,3. Il dépose un point par pas ; la piste se mêle pour 10 % à sa
moyenne 3 × 3 (la diffusion) et s'évapore (× 0,90 par pas, l'évaporation de la v1).

**L'échelle.** À la même définition, la v1 montre son monde à z1 pixels par unité, la v2 le sien à z2 (sa boîte ronde remplit la
toile) : 0,786 contre 0,987 au téléphone (toile 823 × 707), 0,735 contre 0,873 à l'ordinateur (toile 1264 × 625). `ECH` = z1 / z2
(0,796 et 0,842, `src/v2/demo.js`) convertit une longueur de la v1 en unités de la v2 qui font les mêmes pixels. La piste a la
finesse de la v1 du même cran divisée par `ECH` : 0,75 / 0,796 = 0,94 texel par unité au téléphone 262 144, 0,5 / 0,796 = 0,63 au
cran bas, 1,5 / 0,842 = 1,78 à l'ordinateur ; c'est le texel de la v1 à l'écran. Le pilote multiplie la vitesse et la portée du
capteur, données en unités de la v1, par `ECH`. Réglages (`REGLAGES_PEAU`) : vitesse 29 (× 0,85 à 1,15 selon la place), capteur 5,
angle 0,55 rad, virage 0,42 rad, agitation 0,12, saturation 1,3, vie 6 s (× 0,6 à 1,4), dépôt 0,15 × saturation par pas, densité
0,25. Au téléphone, un agent fait 23 pixels par seconde et son capteur porte à 3,9 pixels ; en v1, 49 et 8,6. La v1 telle quelle
(vitesse 62, capteur 11, diffusion 0,42) remplit les veines de la v2, larges de 1 à 4 cellules, d'un boudin plein (essais c et d :
les trous des troncs font 4,6 % de leur enveloppe contre 6,5 % avec les réglages retenus, le tissu a 0,54 de luminance contre 0,59) ;
d'où un capteur et une vitesse de moitié, et une diffusion de 0,1.

### Les trois usages de la logique

Le pilote décrit le corps dans cinq petites textures ; une passe « champ », une fois par tic logique (`SimPeau.faireChamp`), en
tire trois choses dans le plan affiché, à 4 texels par cellule.

1. **Le masque, dur.** L'union de disques de rayon 0,45 cellule autour des cellules vivantes et de bandes de demi-largeur 0,4
   entre deux cellules vivantes voisines (diagonales comprises), élargies le long des veines de 1,6 cellule × e, où e vaut 0 sous
   le niveau 0,08 de la veine, 1 au-dessus de 0,6, et passe de l'un à l'autre en douceur (`masque.seuils`) ; le rayon est borné à
   1,95 cellule (`RMAX`) : le masque ne déborde jamais de plus de 1,45 cellule du carré d'une cellule vivante. Hors du masque, un
   capteur lit −0,3 : un agent longe le bord comme un vide, sans le fuir de loin. Il ne le franchit pas : il reste sur place et
   repart dans une direction tirée au sort (les murs de la v1). Si le corps se retire de sous un agent, sa place se libère sans rien
   déposer ; hors du masque la piste est effacée à chaque pas (`hors` 0). Les agents naissent dans le corps et seulement là : chaque
   place libre tire un point dans la boîte englobante du corps et n'y naît que selon le poids de naissance du point, nul hors du
   masque.
2. **L'attrait, invisible.** Une colline basse le long de l'axe de chaque veine, dont la hauteur croît avec D : 0 pour la veine la
   plus fine (D = 3), 1 pour un tronc franc (D ≥ 1 500), selon D^(1/4) (le niveau de la veine). Sa demi-largeur vaut 0,55 + 1,6 ×
   e cellules ; son profil est plat sur 80 % de la demi-largeur puis tombe vite : une bande où les agents restent sans converger sur
   l'axe, jusqu'au bord du masque. Il entre dans ce que flaire un agent avec le poids 0,6 (la piste y vaut au plus
   log(1 + 1,3) ≈ 0,83). Le poids de naissance suit la même bande : 2,2 sur le tissu, jusqu'à 6 sur la bande d'un tronc franc (la
   veine la plus fine garde le poids du tissu) ; 0,25 agent par texel de piste là où il vaut 1. Rien de l'attrait n'est dessiné.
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

Rien d'autre du corps n'entre dans la matière : la biomasse ne compte ni dans le masque ni dans les naissances ; la composition lit
en plus la satisfaction (le gris de la faim) et les grains.

**Le front.** Une cellule née depuis moins de 12 tics est jeune (jeunesse 1 à la naissance, 0 au bout de 12 tics) ; une place libre
y naît jusqu'à 61 fois plus volontiers (`sursautNaissance` 60). Un agent né sur une cellule jeune porte un drapeau ; tant qu'il a
moins de 1,2 s, il dépose (1 + 3 × (1 − âge / 1,2 s)) fois plus (`eclatFront` 3, `dureeFront` 1,2). La pointe qui pousse atteint
81 à 89 % de l'éclat du tissu mûr en 0,5 s (C7 plus bas).

### La composition

Une seule passe, avec l'ombrage de la v1 tel quel, puis la suite commune aux deux versions (`_suite` : sprites, obscurité, halo,
étalonnage). Pour chaque pixel :

- la matière est la piste, rien d'autre : densité d = 1 − exp(−0,9 × piste), la même rampe de couleur que la v1 (l'or profond,
  moyen et chaud), le même relief humide tiré de la piste sur trois texels, le même reflet, la même ombre douce (les décalages de la
  v1, (4, 6) et (9, 13) unités, × `ECH` : les mêmes pixels à l'écran). L'éclat vaut 0,35 + 0,5 d + 1,5 × crête × d : la pulsation
  de la v1, ici la crête de l'onde du pouls. Là où la piste est nulle, rien n'est peint : le fond reste la gélose de la v1 ;
- une cellule affamée (satisfaction de la logique sous 0,12, pleine couleur à 0,5) vire au gris, comme la v1 ;
- les grains se voient au travers de la matière (le corps est translucide : un lobe posé sur un grain prend sa teinte verte, ses
  cristaux y scintillent) ; la cible posée est un anneau froid d'au moins 1,6 pixel, par-dessus la matière ;
- le halo (le flou lumineux de la v1, 6 niveaux, × 0,55) s'arrête au verre de la boîte ronde, et à une cellule du masque :
  l'alpha de la scène porte la proximité du corps (canal B de la piste : une dilatation du masque d'un texel par pas, en octogone,
  qui perd 1 / (halo × cellule × finesse) par texel), et l'étalonnage final multiplie le halo par cet alpha.

![Téléphone, 262 144 places, gros plan ×4 sur le plus gros tronc à 300 s : un filet de mailles, plus serré et plus clair sur le grain ; deux capillaires en brins](img/peau-telephone-262k-300-tronc.jpg)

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

Les appels sont ceux des passes précédentes. Le constructeur prend une option de plus, `ech` (1 par défaut : les longueurs des
agents sont alors en unités de la v2).

```js
import { Peau, REGLAGES_PEAU } from './src/v2/peau.js';
const peau = new Peau({ W, H, cell: 8, agents: sim.N, finesse: sim.finesse, graine: 1, ech: ECH }, reglages);   // reglages : surcharge de REGLAGES_PEAU
peau.tic(corps, net = false);   // après chaque tic logique : relit le corps, refait les textures (net : sans lissage, après un saut)
const P = peau.pas();           // à chaque pas de peau (60 par seconde) : avance le pouls et son onde, rend les nombres du pas
sim.televerser(peau);           // si peau.version a changé : envoie les cinq textures (texSubImage2D) et refait le champ
sim.step(P);                    // agents, dépôt, diffusion (et la proximité du corps, pour le halo)
sim.preparerImage();            // avant une image (drawPeau l'appelle) : ne fait rien, la composition lit la piste telle quelle
ren.drawPeau(sim, temps, E);    // la composition ; E : les nombres de P qu'elle lit (pulsation, pulsK, ondes, matiere, trait), la boîte, la cible, voir
peau.regler({ ... });           // change des réglages en cours de route (recalcule P, et les ondes si elles changent)
peau.versLogique(x, y);         // le point logique que montre le point affiché (x, y), unités de monde
peau.versEcran(x, y);           // l'inverse : où s'affiche le point logique (x, y)
```

`SimPeau` prend en plus, dans sa description de la maille, `finesse` (texels de piste par unité de monde) ; sans elle, la piste a le
budget de texels de la v1 pour la finesse R, comme avant.

### Le corps vu par la peau

Le pilote ne lit que ces champs de `corps` (inchangés) :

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

Une sixième, `forme` (RGBA8), porte depuis le lot P du jalon 2 la souche de chaque cellule : R le numéro de l'organisme (champ 3
de la trame, 0 hors du corps), G sa souche (champ 23 : 1 joueur, 2 Azur), étendus de deux cellules autour du corps pour que la
marge du masque garde la palette de son organisme ; B et A restent à 128 (la forme du corps reste analytique : les ondes). Une arête n'est pas montrée comme une veine
si D < `Dvis`, ou si ses deux bouts touchent, à une cellule près, une veine 50 fois plus forte (la gaine d'un tronc).

Sur la carte graphique : le **champ** (RGBA16F, deux cibles de 480 × 360 texels, refaites à chaque tic) porte en cible 0 le masque,
l'attrait (× masque), le poids de naissance et la jeunesse, en cible 1 le flux net dans le plan affiché (la direction logique
ramenée à l'écran par l'inverse du jacobien de `logique`), la distance de l'onde et l'intensité ; la **piste** (RGBA16F : R la
piste, G le masque, pour les outils, B la proximité du corps, pour le halo) ; les **agents** (deux textures RGBA32F : position,
cap ; état, drapeau, âge, tempérament).

### Les nombres du pas (`peau.P`, des `Float32Array` envoyés en uniformes)

`boite` (la boîte englobante du corps, élargie de deux cellules), `naitre` (probabilité de naissance par place libre et par pas,
sursaut au front), `actifs` (places traitées), `pouls` (battement, systole), `ondes`, `masque`, `elargi` (les seuils de
l'élargissement), `attrait`, `poids`, `agent` (vitesse et capteur déjà multipliés par `ech`), `agent2` (agitation, saturation, vie,
ce que lit un capteur hors du masque), `courant` (biais de cap, élan), `pulsation` (l'onde du pouls : nombre d'onde, phase, netteté,
amplitude), `pulsK` (surcroît de dépôt, éclat), `dep` (dépôt, surcroît au plein débit, surcroît et durée du front), `decay`, `diff`,
`hors`, `halo` (portée du halo hors du masque, en cellules), `trait`, `secours` (le trait de secours, bouton « Veines »), `matiere`
(`ech` pour les ombres ; mode de composition des outils).

### La population

Le pilote ne lit jamais la carte graphique : il ne compte pas les agents, il les estime (`peau.est`, un modèle en boucle ouverte).
La demande est de 0,25 agent par texel de piste là où le poids de naissance vaut 1, intégrée sur le corps. Chaque place libre tire
un point dans la boîte englobante et y naît avec une probabilité k × poids ; k est réglé pour que les naissances compensent les
morts (vie 6 s) et comblent un manque en 0,6 s. La fenêtre active (les lignes de la texture d'agents que SimPeau traite) suit la
demande × 1,25 plus 0,4 % des places ; elle s'élargit aussitôt et ne rétrécit qu'au-delà de 15 %. Si la demande dépasse 90 % des
places, elle est réduite et le pilote le dit (`peau.mesures.echelle` < 1) : aucun plafond muet. Le réglage `pleine` (banc seulement)
rend toutes les places actives et règle les naissances pour elles : la population reste celle de la partie, le coût est le pire.

Comptés au banc au pire moment (577 s, toutes les places actives, `__v2.compter`, trois passages) : 76 451 à 76 754 agents en vie au
téléphone 262 144, 34 473 à 34 557 au cran bas, 290 632 à 290 668 à l'ordinateur ; 39 à 42 % d'entre eux sont dans des cellules
mortes, c'est-à-dire dans la marge du masque autour des cellules vivantes (voir les limites).

## La page d'essai

`v2.html` (module `src/v2/demo.js`) : scénario des neuf grains (boîte ronde de 42 cellules de rayon, maille 120 × 90, corps semé
au centre), la logique à 10 tics par seconde, la peau à 60 pas par seconde.

- Un clic pose la cible de croissance ; clic droit ou Maj + clic : couper ; molette : zoom. Boutons : Joueur scripté (A), Couper
  (X), Veines (V, le trait de secours), Matière (M), Pause (Espace).
- Adresse : `?auto` (le joueur scripté), `&touch` (profil téléphone), `&f=0` (cran bas), `&dpr=…`, `&t=…`, `&pause`,
  `&toile=823x707` (impose la définition de la toile, pour comparer à la v1), `&aw=…&ah=…` (agents), `&fin=…` (texels de piste par
  unité), `&ech=…` (une autre échelle de la v1), `&tirage=n` (une autre suite de hasard des agents : même corps, même affichage),
  `&mute`.
- Profils (`src/quality.js`, communs à la v1 et inchangés) : ordinateur 2 097 152 places ; téléphone 262 144 ; téléphone, cran
  bas, 131 072. La finesse de la piste de la v2 est celle du profil de la v1 divisée par `ECH` (plus haut).

## Mesures

**Le banc.** Chrome sans fenêtre (`tools/banc.ps1`), une carte graphique de bureau, par ANGLE/Direct3D 11. Toutes les mesures
citées ici ont été faites là. Le profil téléphone y est simulé (fenêtre 839 × 802, densité 2,6) : il compte le travail, pas la
vitesse d'un vrai téléphone. Toutes les mesures prennent la définition de la v1 sur le même écran : toile 823 × 707 au téléphone
(0,987 pixel par unité de monde ; 1,5 cellule = 11,8 pixels), 1264 × 625 à l'ordinateur (0,873 pixel par unité ; 10,5 pixels).
Toutes viennent de la partie de référence (joueur scripté).

Commande : `powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\<script> -Page v2.html -Requete "<requête>" -Largeur 839 -Hauteur 802`.
Requêtes : téléphone 262 144 `mute&touch&dpr=2.6&toile=823x707` ; cran bas 131 072 la même avec `&f=0` ; ordinateur
`mute&toile=1264x625`, avec `-Largeur 1280 -Hauteur 720`. La v1 se mesure de même avec `-Page index.html` (requête `mute&touch` au
téléphone, `mute` à l'ordinateur). Les options des scripts passent par la requête (`&instants=300`, `&t=420`…).

**Passages.** Les critères, la dentelle et le halo sont rejoués avec `&tirage=0`, `1` et `2` (trois suites de hasard des agents sur
le même corps) ; le coût, le front et le kymographe, par trois passages de la même commande (au banc, la peau tourne en temps réel :
deux passages ne font pas exactement les mêmes pas). « Le pire » est le pire des passages. Les critères non plus ne se rejouent
pas au chiffre près : la même commande redonne des valeurs voisines, pas les mêmes, et un quatrième tirage est sorti des
fourchettes ci-dessous au troisième contrôle (C3, C4, C5 et C8 à 577 s : voir « Contrôle du 07/12 et décision »).

**Instants.** « t s » veut dire : la logique est jouée jusqu'au tic 10 t, la peau repart de zéro et s'installe pendant que la
logique continue, puis attend au plus un battement (60 tics) pour chaque phase demandée. `peau-criteres.mjs`, `dentelle-court.mjs`,
`peau-halo.mjs`, `peau-planche.mjs`, `peau-suite.mjs` : 4 s d'installation ; `peau-kymo.mjs` : 120 tics à partir du tic 10 t + 40 ;
`peau-ondes.mjs` : tic 10 t + 20 ; `peau-front.mjs` : naissances à partir du tic 3310 ; `peau-cout.mjs` : tic 5830 (960 cellules).
Les chiffres bruts (JSON, sans le nom de la carte) sont à côté de la planche finale, dans le dossier du projet
(`plasmode-v2/peau3/final/mesures/passe5-*.jsonl`).

| critère | mesure | résultat (fourchette sur les passages) | tenu | script, requête |
|---|---|---|---|---|
| C1 la maille ne se lit pas | part du gradient de luminance de la matière seule (pondéré par son carré) à moins de 7,5° d'un axe ou d'une diagonale de la maille ; 1/3 pour des directions quelconques ; seuil 0,37 ; phase 0,25. Et les courses droites de 5 pas (voir « Les ondes ») | 262 144 : 0,317 à 0,340 (300 s), 0,333 à 0,350 (420 s), 0,334 à 0,347 (577 s). 131 072 : 0,332 à 0,357, 0,330 à 0,350, 0,325 à 0,352. Courses : la plus droite à 0,262 cellule de sa corde (19 080 courses) | oui | `peau-criteres.mjs &instants=180,300,420,577&crit=C1,C3,C5,C6&phasesC3=0.25,0.5,0.75,0.8,0.85&court&tirage=0..2`, téléphone 262 144 et 131 072 ; `npm test` |
| C2 la dentelle de la v1 | la mesure du second contradicteur (plus bas) | lumière : oui partout ; trous : non (moins nombreux et plus petits qu'en v1) ; parois : l'image entière au téléphone seulement | non | `dentelle-court.mjs &tirage=0..2`, téléphone 262 144 et ordinateur |
| C3 (redéfini) aucune cellule vivante sans matière | une cellule vivante porte de la matière si un pixel doré (R − B > 0,10 et R > 0,12) la montre, ou si tous ses pixels non dorés sont dans des trous de la dentelle (composantes de pixels non dorés entourées de matière) d'au plus 6 cellules ; tissu (aucune veine montrée ne la touche) et veines à part ; image entière, image entière hors grains et cible, matière seule ; phases 0,25 / 0,5 / 0,75 / 0,8 / 0,85 ; 180, 300, 420, 577 s ; seuil 99 % de chaque classe. Et la distance de chaque cellule vivante au pixel doré le plus proche ; seuil 1,5 cellule | pire de chaque classe : 262 144, tissu 97,0 %, veines 97,7 % ; 131 072, tissu 95,4 % (hors grains), veines 97,4 % (détail plus bas). Distance : au plus 0,96 cellule (262 144), 1,02 (131 072) | non (la distance, oui) | idem |
| C4 rien hors du corps | pixels de matière (luminance > 0,06, matière seule) à plus de 1,5 cellule du carré de toute cellule vivante ; pixels dorés sur le verre ; aux instants et phases de C3 | part des pixels de matière : 0 à 0,023 % (262 144), 0,014 à 0,073 % (131 072) ; le plus loin à 1,51 à 1,55 cellule (262 144, 420 et 577 s, phases 0,25 et 0,8, un passage), 1,57 à 1,61 (131 072, 300 et 577 s, un passage). Verre : 0 | presque : une frange d'un dixième de cellule au plus (0 à la passe 4) | idem ; `&crit=C3&phasesC3=0.25,0.8` sans `&court` pour les distances |
| halo | pixels dorés de l'image finale, dans la boîte ronde, à plus de 1,5 cellule (distance euclidienne exacte) de tout pixel de matière ; 300 et 577 s, phases 0,25 et 0,8 | téléphone 262 144 : 0 à 300 s et à 577 s phase 0,8 ; 4 à 10 pixels à 577 s phase 0,25 (0,005 à 0,012 % des 82 000 pixels dorés), le plus loin à 1,61 à 1,72 cellule. Ordinateur : 13 à 43 pixels par état (au plus 0,08 %), 0 à 577 s phase 0,8 ; vus en gros plan, ce sont des arcs clairs des anneaux des grains et de la cible (un sprite dont la frange colorée passe le test de l'or), le plus loin l'anneau de la cible à 6,9 cellules. Avant la borne (`c938b0e`, un passage) : 269 pixels à 577 s au téléphone, jusqu'à 2,2 cellules | presque | `peau-halo.mjs &tirage=0..2`, téléphone 262 144 et ordinateur |
| C5 tronc / capillaire | largeur vue, en unités de monde (points d'un profil en travers au-dessus de la mi-hauteur ; image affichée, halo compris), au milieu des 24 plus grosses veines et de 24 capillaires (D de 1,5 à 4 fois le seuil des veines montrées) ; phases 0 / 0,25 / 0,5 / 0,75 ; 300 et 577 s ; seuil 1,5 | pire des quatre phases : 262 144, 1,23 à 1,30 à 300 s (toutes phases : 1,23 à 1,71), 1,77 à 1,91 à 577 s (jusqu'à 2,20) ; 131 072, 1,16 à 1,21 à 300 s (jusqu'à 1,68), 1,83 à 1,91 à 577 s (jusqu'à 2,22) | non à 300 s ; oui à 577 s | `peau-criteres.mjs` (C5), idem |
| C6 (redéfini) pas de chapelet | le long des 5 plus gros troncs, luminance de la matière seule moyennée en travers sur ±0,6 cellule, lissée le long sur la largeur affichée du tronc (médiane de la largeur de matière en travers ; au moins 2 cellules) ; max / min hors carrefours (la fenêtre ne touche aucune cellule où se croisent trois veines montrées) et à plus de 2 cellules des grains ; phases 0,75 / 0,8 / 0,85 ; seuil 1,6. Et le pic d'autocorrélation du profil sans sa dérive (0 : aucun motif ; vers 1 : des grains régulièrement espacés) | pire des trois phases : 262 144, 1,10 à 1,25 (300 s), 1,11 à 1,23 (420 s), 1,13 à 1,62 (577 s : 1,624 une fois, phase 0,75) ; 131 072, 1,12 à 1,40, 1,12 à 1,27, 1,22 à 1,50. Une valeur sur 54 (instant, phase, passage) dépasse 1,6. Troncs mesurables : 2 sur 5 à 300 et 420 s, 3 à 577 s. Pic d'autocorrélation : 0,04 à 0,82. Suite de huit gros plans au creux (577 s, phases 0,75 à 0,85) : pas de grains clairs régulièrement espacés | presque | `peau-criteres.mjs` (C6) ; `peau-suite.mjs &t=577&phase=0.75&pas=5&n=8&zoom=4&nom=peau-creux` |
| C7 le front s'allume | cellules nées en 0,5 s à partir de 331 s, hors des veines (5 sur 8) : luminance moyenne (matière seule) rapportée à celle de 17 cellules de tissu mûr prise une fois avant la poussée ; seuil 80 % en 1 s | 0,46 à 0,48 à 0,25 s ; 0,81 à 0,89 à 0,5 s ; 0,91 à 1,00 à 0,75 s ; 0,94 à 1,04 à 1 s ; 0,78 à 0,90 à 1,25 s ; 0,60 à 0,75 à 1,5 s ; 0,37 à 0,50 à 2 s ; 0,34 à 0,36 à 3 s. Sans le surcroît du front (`eclatFront` 0, un passage) : 0,76 au plus | oui (à 80 % dès 0,5 s) | `peau-front.mjs`, téléphone 262 144 |
| C8 le sens du flux se voit | kymographe le long du plus long des cinq plus gros troncs, vue entière (0,987 pixel par unité : la définition du téléphone), une rangée par pas de peau pendant 12 s (deux battements) ; passe-haut le long du chemin (±12 pixels) ; décalage le plus corrélé entre rangées distantes de 0,05 s ; « accord » : même signe que le flux net de la logique, au moins 2 unités/s, 60 % des paires, aval / amont 1,3 | 300 s (quatre passages, dont un à `beb9df8`) : +15,5 à +16,3 unités/s, flux +, 100 % des 594 à 602 paires dans le sens du flux, aval / amont 3,6 à 4,1 : accord. 577 s (trois passages) : −1,3 à −2,0 unités/s, flux −, 100 % des 47 à 94 paires dans le sens du flux, aval / amont 2,05 : le bon signe, mais sous 2 unités/s. Les trois plus gros troncs de 577 s (un passage chacun) : le bon signe sur les trois, accord sur deux (+8,0 et −8,7 unités/s), pas sur le plus gros (+1,15). Et la suite de huit gros plans à 0,1 s d'écart pendant la systole (300 s) | oui à 300 s ; à 577 s, le signe seulement | `peau-kymo.mjs &t=300` (puis `&t=577`, `&rang=0..2`) ; `peau-suite.mjs &t=300` |
| C9 le grain sous la matière | regardé sur les gros plans des grains et de la cible (planche, 300 et 577 s) | la teinte verte et les cristaux du grain se voient sous la dentelle ; l'anneau de la cible, par-dessus la matière | oui | `peau-planche.mjs &instants=300,577` |
| C10 coût | voir « Coût au pire moment » | v2 / v1 : 0,51 à 0,56 (téléphone 262 144), 0,53 à 0,56 (131 072), 0,56 à 0,64 (ordinateur) ; pilote 0,79 à 0,87 ms par tic ; `echelle` 1 | oui | `peau-cout.mjs`, `peau-6-v1.mjs` |
| C11 rien ne change ailleurs | voir « C11 » | | oui | `npm test`, `npm run verifier`, `fumee.mjs` (v1) |
| C12 carte et pilote d'accord | masque du champ lu par la carte au centre affiché (`versEcran`) de chaque cellule : > 0,9 sur les vivantes, < 0,05 sur les mortes à plus de deux cellules du corps ; témoin : la même lecture au centre logique | trois passages, identiques (le champ ne dépend pas des agents) : 409 / 409, 705 / 705, 957 / 957 vivantes à 300, 420, 577 s, et toutes les mortes loin du corps. Témoin : 94,6 %, 88,1 % et 85,8 % des vivantes seulement. Et `npm test` (versEcran et versLogique inverses à 10⁻⁶ près) | oui | `peau-ondes.mjs &instants=300,420,577&tirage=0..2` |
| agents dans les cellules mortes (consigne : 20 % au plus, ou montrer que le bord de la dentelle en a besoin) | part des agents en vie dont la position (`versLogique`) tombe dans une cellule morte | 0,40 à 0,61 (critères, au pire des phases : 0,59 à 0,61 à 180 s, 0,40 à 0,41 à 577 s) ; au pire moment du coût, 0,39 à 0,42 | non (voir les limites : essais e) | `peau-criteres.mjs`, `peau-cout.mjs` |

**C3, détail.** Le pire des cinq phases et des trois passages, en part des cellules de la classe (tissu ; veines) ; nombre de
cellules : 28 ; 174 à 180 s, 69 ; 346 à 300 s, 94 ; 618 à 420 s, 194 ; 754 à 577 s.

| agents | instant | image entière | hors grains et cible | matière seule | distance la plus grande (cellules) |
|---|---|---|---|---|---|
| 262 144 | 180 s | 1 ; 0,977 | 1 ; 1 | 1 ; 0,983 à 0,994 | 0,25 à 0,40 |
| 262 144 | 300 s | 1 ; 0,980 à 0,986 | 1 ; 0,985 à 0,992 | 1 ; 0,991 à 0,994 | 0,52 à 0,57 |
| 262 144 | 420 s | 0,989 à 0,990 ; 0,981 à 0,984 | 0,982 à 0,983 ; 0,986 à 0,993 | 0,989 à 0,990 ; 0,984 à 0,992 | 0,68 à 0,96 |
| 262 144 | 577 s | 0,970 à 0,980 ; 0,983 à 0,988 | 0,977 ; 0,991 à 0,993 | 0,976 à 0,985 ; 0,991 à 0,993 | 0,57 à 0,72 |
| 131 072 | 180 s | 0,964 ; 0,977 à 0,983 | 1 ; 1 | 0,964 à 1 ; 0,983 à 0,994 | 0,36 à 0,68 |
| 131 072 | 300 s | 1 ; 0,974 à 0,980 | 1 ; 0,977 à 0,984 | 1 ; 0,980 à 0,986 | 0,90 à 1,02 |
| 131 072 | 420 s | 0,969 à 1 ; 0,976 à 0,979 | 0,964 à 1 ; 0,986 à 0,990 | 0,980 à 1 ; 0,984 à 0,987 | 0,68 à 0,81 |
| 131 072 | 577 s | 0,966 à 0,975 ; 0,980 | 0,954 à 0,977 ; 0,988 à 0,995 | 0,971 à 0,980 ; 0,985 à 0,988 | 0,63 à 0,90 |

À 180 s, dans les passages de l'auteur, toutes les cellules sans or de l'image entière sont sous un grain ou la cible (hors
grains : 100 % ; le troisième contrôle, avec la même commande, trouve 0,9875 pour les veines hors grains) : la teinte verte du
grain et le froid de l'anneau ne passent plus le test de l'or. Les autres, de près (`peau-vides.mjs &t=300&phase=0.25`, un
passage) : deux cellules de la plus fine des veines (D de 3,9 et 5,2 pour un seuil de 3), de biomasse 0,15, accolées à un tronc à
la sortie d'un grain ; le gros plan y montre quelques agents épars et aucun brin continu, à moins d'une cellule de la dentelle du
tronc.

### La dentelle, v1 et v2 (C2)

La mesure qui compte est celle du second contradicteur, rejouée telle quelle : `tools/banc/dentelle-moi.mjs` (sa fonction `__moi`)
sur l'image finale saisie sans perte dans la page, et son détail par classe (`tools/banc/dentelle-classes.mjs`), assemblés par
`tools/banc/dentelle-court.mjs`. Matière : pixel doré (R − B > 0,10 et R > 0,12) ; trou : composante 4-connexe de pixels non dorés
entourée de matière, de 4 pixels à 10 cellules (au-delà, c'est une boucle du réseau : le fond enfermé entre deux veines) ;
enveloppe : la matière et ses trous. Cinq grandeurs : la luminance moyenne de l'or ; la part des pixels dorés très clairs
(luminance > 0,75) ; l'épaisseur médiane des parois (pixels, distance de chanfrein au fond, médiane sur les pixels dorés) ; la part
des trous (aire des trous / aire de l'enveloppe) ; la taille médiane pondérée des trous (pixels, pondérée par l'aire). En v2, chaque
pixel prend la classe de la cellule qu'il montre, propagée à 1,5 cellule dans la marge du masque : tissu (aucune veine montrée),
veine (D < 200), tronc (D ≥ 200), tronc franc (D ≥ 1 000) ; « tout » est l'image entière.

La v1 : `index.html`, boîte du niveau 0, intro passée, après 5 et 7 s de jeu, quatre passages : huit images par profil
(`dentelle-court.mjs -Page index.html`, requête `mute&touch&durees=5,7` ou `mute&durees=5,7`). Médianes (et étendue) : au téléphone,
luminance 0,640 (0,625 à 0,663), très clairs 0,286 (0,259 à 0,358), parois 10,3 px (6 à 18), part des trous 0,064 (0,032 à 0,102),
taille des trous 259 px (168 à 491) ; à l'ordinateur, 0,590 (0,569 à 0,596), 0,263 (0,232 à 0,285), 2 px (2 à 2), 0,019 (0,004 à
0,026), 149 px (13 à 323).

Cibles de la consigne, contre la médiane de la v1 : part des trous ≥ 2/3 ; taille des trous et épaisseur des parois à moins de
× 1,5 ; luminance ≥ 0,95 × ; part des très clairs ≥ 2/3 ; à 300 et 577 s, phases 0,25 et 0,8, au téléphone et à l'ordinateur,
chaque classe à part. Chaque case : l'étendue des douze mesures de la v2 (trois passages × quatre états) et le nombre qui tiennent la
cible.

Téléphone 262 144, toile 823 × 707 :

| classe | luminance (≥ 0,608) | très clairs (≥ 0,190) | parois, px (6,9 à 15,5) | part des trous (≥ 0,043) | taille des trous, px (172 à 388) |
|---|---|---|---|---|---|
| tout | 0,640 à 0,699 · 12/12 | 0,246 à 0,471 · 12/12 | 7,3 à 12 · 12/12 | 0,013 à 0,038 · 0/12 | 19 à 174 · 1/12 |
| tissu | 0,614 à 0,677 · 12/12 | 0,220 à 0,405 · 12/12 | 4 à 12 · 6/12 | 0,001 à 0,030 · 0/12 | 5 à 210 · 2/12 |
| veines | 0,623 à 0,690 · 12/12 | 0,216 à 0,422 · 12/12 | 6,7 à 8 · 5/12 | 0,009 à 0,056 · 2/12 | 19 à 314 · 2/12 |
| troncs | 0,679 à 0,737 · 12/12 | 0,296 à 0,547 · 12/12 | 12,7 à 19,3 · 6/12 | 0,005 à 0,046 · 1/12 | 14 à 108 · 0/12 |
| troncs francs | 0,690 à 0,778 · 12/12 | 0,331 à 0,715 · 12/12 | 10 à 21,3 · 9/12 | 0 à 0,068 · 3/12 | 0 à 50 · 0/12 |

Ordinateur 2 097 152, toile 1264 × 625 :

| classe | luminance (≥ 0,561) | très clairs (≥ 0,175) | parois, px (1,3 à 3) | part des trous (≥ 0,013) | taille des trous, px (99 à 223) |
|---|---|---|---|---|---|
| tout | 0,628 à 0,676 · 12/12 | 0,268 à 0,452 · 12/12 | 2 à 4,7 · 3/12 | 0,004 à 0,029 · 7/12 | 12 à 255 · 2/12 |
| tissu | 0,586 à 0,667 · 12/12 | 0,238 à 0,418 · 12/12 | 2,7 à 17,3 · 3/12 | 0 à 0,016 · 1/12 | 0 à 42 · 0/12 |
| veines | 0,617 à 0,678 · 12/12 | 0,244 à 0,413 · 12/12 | 4 à 6,7 · 0/12 | 0,008 à 0,047 · 9/12 | 12 à 282 · 2/12 |
| troncs | 0,692 à 0,748 · 12/12 | 0,345 à 0,588 · 12/12 | 14,7 à 24 · 0/12 | 0,001 à 0,028 · 5/12 | 9 à 37 · 0/12 |
| troncs francs | 0,703 à 0,811 · 12/12 | 0,383 à 0,810 · 12/12 | 10 à 28 · 0/12 | 0,001 à 0,056 · 5/12 | 6 à 38 · 0/12 |

Lecture.

- **La lumière tient partout** : luminance et part des très clairs au-dessus des cibles dans les 120 mesures, les troncs plus clairs
  que la v1 (très clairs jusqu'à 0,81 contre 0,29 et 0,26).
- **Les trous ne tiennent pas.** La v2 a moins de trous, et de plus petits, que la v1 : au téléphone, part 0,013 à 0,038 pour
  l'image entière contre 0,064, taille 19 à 174 px contre 259 ; à l'ordinateur, la part passe dans 7 cas sur 12 mais pas la taille
  (2 sur 12). Les troncs et le tissu sont les plus loin du compte. Côte à côte (images plus bas), la v1 a de grands trous ronds de
  15 à 25 pixels dans un corps large ; la v2, de petits trous serrés. Un trou de la taille médiane de la v1 (259 pixels, environ
  18 pixels de diamètre) ferait la moitié de la largeur d'un tronc de la v2 au téléphone (1 à 4 cellules, 8 à 32 pixels) ; il n'y
  tient qu'aux carrefours et sur les grains. C'est mon explication, pas une mesure.
- **Les parois** : au téléphone, l'image entière tient (7,3 à 12 px contre 10,3), mais le tissu et les veines sont plus minces (4 à
  8 px) et les troncs plus épais (13 à 21) ; à l'ordinateur, la v1 a des parois de 2 px et la v2 de 2 à 28 selon la classe : seule
  l'image entière s'en approche (3 cas sur 12).
- Sans plafond de taille, la part des trous de la v2 monte à 0,22 à 0,27 à 577 s : ce sont les boucles du réseau, que le plafond
  de 10 cellules écarte, pour la v1 comme pour la v2.

### Coût au pire moment (C10)

Le pire moment : t = 577 s, le corps le plus grand (960 cellules), la logique jouée depuis le début, la peau installée 6 s, toutes
les places actives (`&pleine`). La v1 est mesurée de la même façon (`peau-6-v1.mjs`, page `index.html`) sur une scène chargée
(niveau 7, 40 s, trois organismes), même toile (823 × 707 au téléphone, 1264 × 625 à l'ordinateur), à son profil (piste de 1290 ×
540 texels au téléphone, 860 × 360 au cran bas, 2580 × 1080 à l'ordinateur). Les deux scripts chauffent la carte 2 s puis font 5
tours de 120 pas et 120 images ; on rend la médiane des tours. Peau par image = un pas + un sixième de champ + une image (la v1 : un
pas + une image). Seuil : 1,3 fois la v1.

| profil | peau par image, v2 (trois passages) | pilote ; logique (ms par tic) | v1 par image (trois passages) | rapport v2 / v1 |
|---|---|---|---|---|
| téléphone 262 144 | 0,155 à 0,159 ms | 0,79 à 0,85 ; 0,36 à 0,37 | 0,283 à 0,305 ms | 0,51 à 0,56 |
| téléphone 131 072 | 0,117 à 0,119 ms | 0,81 à 0,82 ; 0,35 à 0,37 | 0,211 à 0,222 ms | 0,53 à 0,56 |
| ordinateur 2 097 152 | 0,664 à 0,669 ms | 0,84 à 0,87 ; 0,37 à 0,39 | 1,047 à 1,184 ms | 0,56 à 0,64 |

Commandes : `peau-cout.mjs` avec `"mute&touch&dpr=2.6&toile=823x707&pleine"`, la même avec `&f=0` (`-Largeur 839 -Hauteur 802`) et
`"mute&toile=1264x625&pleine"` (`-Largeur 1280 -Hauteur 720`) ; `peau-6-v1.mjs -Page index.html` avec
`"mute&touch&aw=512&ah=512&r=0.75&niveau=7&duree=40"`, `"mute&touch&aw=512&ah=256&r=0.5&niveau=7&duree=40"` (`-Largeur 839
-Hauteur 802`) et `"mute&aw=2048&ah=1024&r=1.5&niveau=7&duree=40"` (`-Largeur 1280 -Hauteur 720`). La page tient 56,5 à 57,2 images
par seconde pendant la mesure ; au pire moment, `echelle` vaut 1 dans tous les passages (aucun plafond muet). La piste de la v2 a
maintenant le texel de la v1 à l'écran : elle coûte deux fois moins que la v1 au téléphone.

### C11 : ce qui ne change pas

- L'interface du pilote côté logique est celle décrite plus haut (il ne lit que `W`, `H`, `tick`, `alive`, `m`, `D`, `Q`, `phi`,
  et s'ils existent `sat` et `food` ; il n'écrit jamais le corps et n'utilise pas WebGL) ; `npm test` passe (20 essais sur 20, dont
  les 8 de `tests/peau.test.mjs` et ceux de `tests/reseau.test.mjs`) et `npm run verifier` est sans erreur.
- Les crochets de banc de `src/v2/demo.js` restent (`__v2.recommencer`, `sauter`, `avancer`, `vue`, `capture`, `reperes`, `info`,
  `peau.phase`) : `peau-planche.mjs` a tourné sans changement aux trois profils.
- `src/v2/reseau.js` et `src/v2/scenario.js` n'ont pas changé ; aucune lecture de la carte graphique ne revient à la logique.
- La classe `Sim` de la v1 (`src/sim.js`, lignes 1 à 657) est celle de la branche main, à une fonction près (`setWorldSize`) ;
  `src/quality.js` est celui de main. Les changements de `src/render.js` passent par `uProche`, à 0 pour la v1 (le halo n'y est pas
  multiplié par l'alpha, les sprites s'ajoutent comme avant). `index.html` tourne à `beb9df8` : `fumee.mjs` y joue la boîte I, 57
  images par seconde, sans erreur (capture regardée), et le coût et la dentelle de la v1 ci-dessus en viennent.

## Captures

Les scripts écrivent leurs captures dans `shots/` sur la machine du banc (hors du dépôt). Copies dans `docs/v2/img/` ; chacune a
été regardée. Toutes viennent du banc de la carte graphique, sur le code de peau `beb9df8`.

| fichier | script, profil | instant | ce qu'elle montre |
|---|---|---|---|
| `img/peau-telephone-262k-577.jpg` | `peau-planche.mjs`, téléphone 262 144 | 577 s, phase 0,25 | les neuf grains reliés : troncs en dentelle large, capillaires en brins fins, grains verts sous la matière dans leurs anneaux ; halo serré, rien sur le verre |
| `img/peau-telephone-262k-300-tronc.jpg` | idem, gros plan ×4 | 300 s | le plus gros tronc : un filet de mailles, plus serré et plus clair sur le grain ; deux capillaires en brins |
| `img/peau-telephone-262k-577-grain.jpg` | idem, gros plan ×4 | 577 s | un grain où arrivent cinq veines : sa teinte verte et ses cristaux se voient sous la dentelle (C9) ; autour, des mailles de 5 à 10 pixels |
| `img/peau-telephone-131k-577.jpg` | `peau-planche.mjs`, cran bas 131 072 | 577 s | le même corps à 131 072 places : mailles plus grosses, la hiérarchie se lit encore |
| `img/peau-ordinateur-577.jpg` | `peau-planche.mjs`, ordinateur 2 097 152 | 577 s | toile 1264 × 625 : la même dentelle, plus petite à l'écran ; nutriments en points dans la gélose |
| `img/peau-ordinateur-577-tronc.jpg` | idem, gros plan ×4 | 577 s | les deux troncs le long du verre : dentelle dense et claire, son halo serré ; un grain traversé par une veine à droite |
| `img/peau-v1-v2-telephone.jpg` | `dentelle-court.mjs` (v1 : `index.html`, niveau 0, 7 s de jeu ; v2 : téléphone 262 144, `&tirage=0`), assemblée par `tools/banc/dentelle-cote.py` | v2 : 577 s, phase 0,25 | v1 et v2 à la même définition (823 × 707), le cadre bleu agrandi ×2 : grands trous ronds dans une tête large en v1 ; petits trous serrés et brins plus fins en v2, la même lumière |
| `img/peau-v1-v2-ordinateur.jpg` | idem, ordinateur (v1 : `mute&durees=5,7` ; v2 `mute&toile=1264x625&tirage=0`) | v2 : 577 s, phase 0,25 | la v1 au-dessus, la v2 en dessous, les deux cadres agrandis ×2 en bas : les grands trous du cou de la v1 contre les mailles serrées d'un carrefour de la v2 |
| `img/peau-creux-577.jpg` | `peau-suite.mjs &t=577&phase=0.75&pas=5&n=8&zoom=4&nom=peau-creux`, assemblée | 577 s, phases 0,75 à 0,85 | huit gros plans du plus gros tronc au creux du pouls : une dentelle égale, pas de grains clairs espacés régulièrement (C6) |
| `img/peau-suite-pouls-300.jpg` | `peau-suite.mjs &t=300`, assemblée | 300 s, phases 0,12 à 0,24 | huit gros plans ×4 à 0,1 s d'écart pendant la systole, autour d'un grain du plus gros tronc |
| `img/peau-front.jpg` | `peau-front.mjs`, gros plans ×4, assemblée | 331 à 333 s | une pointe qui pousse dans l'anneau de la cible : ses mailles neuves sont dorées dès 0,5 s après la naissance de ses cellules (C7) |
| `img/peau-kymo-300.jpg` | `peau-kymo.mjs &t=300`, téléphone 262 144 (réduite de moitié) | 300 à 312 s | kymographe du tronc sur la vue entière (temps vers le bas) : à gauche la luminance, à droite ce qui bouge ; les traits descendent vers la droite, le sens du flux |

La planche de la passe 5 est dans le dossier du projet (`plasmode-v2/peau3/final/`, noms `passe5-*.jpg`, décrits par
`INDEX-passe5.txt`) : les trois profils à 300 et 577 s avec leurs gros plans (tronc, grain, front, cordon, creux), les images de la
dentelle (v1 et v2, phases 0,25 et 0,8), les deux côte à côte, les suites du creux, du pouls et du front, les kymographes, les
cellules de C3 vues de près et la v1 de `fumee.mjs`.

![v1 et v2 à la même définition (téléphone, toile 823 × 707) ; en dessous, le cadre bleu agrandi ×2](img/peau-v1-v2-telephone.jpg)
![v1 (en haut) et v2 (au milieu) à la même définition (ordinateur, toile 1264 × 625) ; en bas, les cadres bleus agrandis ×2](img/peau-v1-v2-ordinateur.jpg)
![Un grain à 577 s, gros plan ×4 : la teinte verte et les cristaux sous la dentelle](img/peau-telephone-262k-577-grain.jpg)
![Le plus gros tronc au creux du pouls, huit gros plans de la phase 0,75 à 0,85](img/peau-creux-577.jpg)
![Une pointe qui pousse, 0,25 à 1,5 s après la naissance de ses cellules](img/peau-front.jpg)
![Kymographe du tronc à 300 s sur la vue entière : deux battements, une rangée par pas de peau](img/peau-kymo-300.jpg)

## Contrôle du 07/12 et décision

**Le troisième contrôle** (au banc de la carte graphique, 19 passages, 37 captures regardées avec la v1 côte à côte) a refusé
la passe 5. Ses chiffres, là où ils sortent des fourchettes ci-dessus ou les précisent :
- **C2** : au téléphone 262 144, part des trous de l'image entière de 0,0154 à 0,0342 (v1 : 0,064 dans la mesure de l'auteur,
  0,042 sur quatre autres images), taille pondérée de 21 à 195 px (v1 : 259, ou 138), part des trous du tissu de 0,0033 à
  0,0232. À l'ordinateur, part de 0,005 à 0,028, taille de 19 à 101 px, parois des troncs de 15 à 23 px contre 2 px en v1.
  Lumière : or à 0,639–0,699 au téléphone et 0,632–0,675 à l'ordinateur, mais très clairs jusqu'à 0,47 (v1 : 0,26 à 0,33) :
  des taches blanches surexposées effacent la dentelle des gros troncs. À l'œil, la v2 est organique, plus belle que les
  passes 2 à 4, et moins belle que la v1 : mailles petites et serrées, grain d'éponge, stries droites au gros plan, marches
  de texel au cran bas, troncs en rubans à l'ordinateur.
- **C3** : au pire, 96,4 % du tissu (131 072, 180 s) et 97,2 % des veines (180 s, aux deux crans) ; distance la plus grande
  1,08 cellule.
- **C4** : 0,006 à 0,029 % des pixels de matière au-delà de 1,5 cellule au téléphone, 0,044 à 0,051 % au cran bas (0 à la
  passe 4) ; halo : 5 pixels dorés à 1,62 cellule (577 s, phase 0,25).
- **C5** : au pire des phases, 1,22 et 1,31 à 300 s ; 1,77 et 1,53 à 577 s sur deux tirages (la marge à 577 s n'est que de
  0,03).
- **C6** : 1,05 à 1,26, mais seuls 2 ou 3 des 5 plus gros troncs sont mesurés ; les trois plus gros de 300 s ne le sont jamais.
- **C7** : tenu (0,997 à 1 s), puis la pointe pâlit : 0,73 à 1,5 s, 0,47 à 2 s, 0,36 à 3 s.
- **C8** : à 577 s, −0,7 unité/s, sous 2 : pas d'accord, et le kymographe ne montre pas de sens lisible.
- **Agents hors des cellules vivantes** : 41 à 59 % (17 % à la passe 2, 28 % à la passe 4).
- **Tenus** : C1 (0,323 à 0,343), C9, C10 (téléphone 0,155 ms par image contre 0,291 pour la v1, soit 0,53 ; ordinateur 0,56 ;
  pilote 0,84 à 0,85 ms par tic), C11, C12.

**Décision du directeur (07/12, 2 h).** La peau entre dans la v2 pour le jalon 1 malgré ce refus, le quatrième. Ce qui la
fait entrer : C1, C9, C10, C11 et C12 tiennent, elle coûte la moitié de la v1, et sa matière est organique. Ce qui manque est
une dette datée, à reprendre après la page du jalon 1 et avant la fin du jalon 2, mesurée avec les mêmes outils et jugée par
un nouveau contrôle :
- la dentelle de la v1 (C2) : de grands trous ronds et des parois fines, troncs de l'ordinateur compris ;
- la surexposition des gros troncs, les stries droites et les marches de texel ;
- C3 à 99 %, C4 à 0, C5 à 1,5 dès 300 s avec une marge à 577 s, C6 sur les cinq plus gros troncs, C8 à 577 s ;
- les agents hors des cellules vivantes ramenés à 20 %, ou la preuve sur plusieurs tirages que la dentelle en a besoin ;
- la pointe qui pâlit après 1,5 s (C7) ;
- des fourchettes sur au moins cinq tirages pour les critères proches de leur seuil.

## Lot P du jalon 2 (branche j2-peau)

Le cahier du J2 (§ 7.8, critères J2-61, J2-63b, J2-70 à J2-79) reprend la dette datée du 07/12. Le rapport complet, avec chaque
commande, est docs/v2/j2/lot-p.md. Ce que le lot change dans la peau :

**Peau par souche (J2-61b).** L'adaptateur (`src/peau/adaptateur.js`) ne pose plus « vivant = propriétaire 1 » : `alive[i]` est
le numéro de l'organisme (1 à 4, champ 3), et le corps porte `souche[o]`, `periode[o]` et `phase[o]` par organisme, lus dans le
champ 23 (`disposition(W, H).parties.souches`, en attendant que le lot I expose `vue.souches`). Le pilote en tire, par organisme :

| nombre du pas | sens |
|---|---|
| `P.battements[o]`, `P.systoles[o]` | le battement et la systole de l'organisme o + 1, calés sur sa période et sa phase (sans souches : le battement du J1) |
| `P.souches[o]` | sa souche (1 joueur : l'or ; 2 Azur : le bleu) ; la composition choisit la palette par la texture `forme` |
| `P.stries[o]`, `P.strie` | la force des stries fines d'Azur (0 pour les autres souches) ; le pas (cellules) et l'angle des stries |
| `P.tons` | le genou des tons (ci-dessous) |

Réglages nouveaux de `REGLAGES_PEAU` : `stries: { azur: 1, pas: 0.6, angle: 22.5, force: 0.35 }` ; `tonGenou: 0.55`,
`tonPente: 0.25`, `tonVeine: [0.1, 0.25]`. Les agents dérivent encore au seul pouls de l'organisme 1 (le champ des agents n'a
qu'une onde) ; la matière d'un autre organisme bat par la composition.

**Genou des tons (J2-71).** Au-dessus de `tonGenou`, la lumière de la matière est comprimée de pente `tonPente`, sur les seules
veines fortes (poids de 0 à 1 entre les forces de veine `tonVeine`) : le tissu garde ses très clairs, les gros troncs ne
blanchissent plus.

**Pointe (J2-76).** `jeune` 40 tics (12 avant), `eclatFront` 1,5 (3 avant), `dureeFront` 6 s (1,2 avant) : la pointe garde sa
lumière jusqu'à 3 s au lieu de pâlir après 1,5 s.

**Halo (J2-73).** `halo` 0,8 cellule (1 avant) : plus aucun pixel doré au-delà de 1,5 cellule. L'élargissement des troncs reste
à 1,6 (1,4 tenait mieux C4 mais faisait tomber C5 à 577 s ; essai de `b4bfdc4`, retiré par `c454c7d`).

**Page d'essai.** `v2.html?partie=disque|contact|reference&graine=n` joue une partie de la logique (`src/v2/partie-peau.js`) au lieu
des neuf grains ; `&regler=cle:valeur,…` (clés pointées admises) change un réglage pour les outils de banc. Les outils de mesure
purs (fourchettes, jugement de la pointe, chapelet avec repli, Pearson, densité par cellule) sont dans `src/v2/peau-mesures.js`,
réexportés par `tools/banc/peau-mesures.mjs` (le serveur de banc ne sert pas les `.mjs` en module). Outils nouveaux :
`tools/banc/peau-fourchettes.mjs` (crit, dent, front : fourchettes sur 5 tirages et verdict au seuil),
`tools/banc/peau-souches.mjs` (ce que lit et écrit le pilote par souche, budget du pilote, captures),
`tools/banc/correlation.mjs` (J2-61a).

**Mesures de fin du lot** (banc du PC, 5 tirages, fourchette min à max ; détail et commandes dans lot-p.md) :

| critère | téléphone 262 144 | ordinateur | cran bas | seuil | base 1b9b754 (téléphone) |
|---|---|---|---|---|---|
| J2-71 très clairs, pire classe | 0,135 à 0,348 | 0,125 à 0,380 | 0,110 à 0,353 | ≤ 0,429 (ord. 0,395) | 0,218 à 0,741 |
| C2 part des trous, tout | 0,016 à 0,041 | 0,009 à 0,036 | 0,015 à 0,042 | ≥ 0,043 (ord. 0,013) | 0,015 à 0,035 |
| C3 tissu / veines, 577 s | 0,952–0,985 / 0,980–0,992 | 0,954–0,975 / 0,983–0,988 | 0,970–0,981 / 0,976–0,987 | ≥ 0,99 | 0,981–0,995 / 0,991–0,997 |
| C4 matière au-delà de 1,5 cellule | 0,0001 à 0,0002 | 0 à 0,0003 | 0,0002 à 0,0007 | 0 | 0 à 0,0002 |
| halo au-delà de 1,5 cellule | 0 pixel (distance ≤ 0,99) | | | 0 | jusqu'à 16 px, 1,79 |
| C5 300 s / 577 s | 1,10–1,32 / 1,51–1,69 | 1,21–1,26 / 1,47–1,55 | 1,04–1,21 / 1,44–1,66 | 1,5 / 1,6 | 1,20–1,34 / 1,91–2,24 |
| C6 pire (troncs mesurés) | ≤ 1,425 (2 et 3 sur 5) | ≤ 1,211 (2 et 3) | ≤ 1,562 (2 et 3) | ≤ 1,6, 5 sur 5 | ≤ 1,358 (2 et 3) |
| C7 allumée à 1 s ; garde 1,5–3 s | 20 poussées sur 20 ; garde ≥ 0,767 | | | 80 % ; ≥ 0,8 | garde 0,33 à 0,40 |
| C8 accord 300 / 577 s | oui (8,6 à 13,7) / non (−0,35 à 0) | | | ≥ 2 unités/s | oui / non |
| agents hors des cellules vivantes | 0,53–0,54 (300 s), 0,39–0,40 (577 s) | 0,51–0,53 / 0,39–0,40 | 0,53–0,54 / 0,40 | ≤ 0,2 | mêmes valeurs |
| C1 | 0,333 à 0,345 | 0,327 à 0,345 | 0,314 à 0,349 | ≤ 0,37 | 0,319 à 0,348 |
| C10 peau par image | 0,160 ms (v1 0,277 : 0,58) | 0,671 ms (v1 1,257 : 0,53) | | ≤ 1,3 × v1 | |
| C12 carte et pilote | 409/409, 705/705, 957/957 vivantes ; toutes les mortes | | | | idem |
| J2-63b pilote par tic, disque 2 000 cellules | 0,871 à 0,911 ms (1 985 à 2 056 cellules) ; Premier contact (scène contact) 0,087 à 0,097 ms | | | ≤ 1 ms | |
| J2-61a Pearson, graines 1 à 3 | −0,26 à 0,20 | | | ≥ 0,8 | (outil nouveau) |

Captures du nouveau contrôle : `docs/v2/j2/captures/peau-<critère>-<profil>-<instant>.png` (16, la v1 à droite sauf pour la
pointe et la scène contact). Celles de Premier contact attendent la fusion du lot L (`tools/banc/peau-lieu.mjs` n'est pas écrit).

## Limites connues

- **C2 : les trous ne sont pas à l'échelle de la v1.** La lumière tient partout ; la part et la taille des trous non (au téléphone,
  part 0,013 à 0,038 contre 0,064, taille 19 à 174 px contre 259). Les réglages essayés pour agrandir les mailles (capteur et vitesse
  de la v1 tels quels, diffusion de la v1, rails d'attrait, densité plus faible : essais a à d) remplissent les veines étroites de
  la v2 au lieu d'y ouvrir de grands trous. Ce qui pourrait marcher, non essayé : des veines affichées plus larges que la maille, ou
  une dentelle propre aux carrefours et aux grains, là où le corps est large.
- **C3 n'atteint pas 99 %.** Au pire, 97,0 % du tissu et 97,7 % des veines au téléphone 262 144, 95,4 % et 97,4 % au cran bas ;
  aucune cellule vivante n'est à plus de 1,02 cellule de la matière. Les manques : des cellules sous un grain ou la cible (la teinte
  du grain ne passe plus le test de l'or), et des cellules des plus fines veines collées à un tronc, où ne passent que quelques
  agents épars (vu de près à 300 s, un passage).
- **C4 : une frange au-delà de 1,5 cellule.** 0 à 0,023 % des pixels de matière au téléphone 262 144, 0,014 à 0,073 % au cran bas, à
  1,61 cellule au plus ; la passe 4 n'en avait aucun. Le masque s'arrête à 1,45 cellule ; la frange vient de son bord adouci et de la
  taille du texel de la piste (0,13 cellule au téléphone, 0,2 au cran bas), que les agents qui longent le bord (mur −0,3) atteignent
  désormais. Un `RMAX` de 1,83 la supprimerait sans doute, au prix des troncs les plus larges : non essayé. Halo : 4 à 10 pixels à
  1,72 cellule au plus au téléphone ; à l'ordinateur, les pixels lointains sont les arcs clairs des anneaux.
- **C5 n'est pas tenu à 300 s** : 1,23 à 1,30 au téléphone 262 144, 1,16 à 1,21 au cran bas (au pire des quatre phases), contre 1,5 ;
  tenu à 577 s (1,77 à 1,91). La mesure lit l'image affichée : le halo borné a aminci les troncs vus. Les troncs de 300 s ont un
  niveau de 0,4 à 0,6 et ne font pas encore leur pleine largeur.
- **C6 : une valeur au-dessus de 1,6** (1,624 à 577 s, phase 0,75, un passage sur trois ; les 53 autres de 1,03 à 1,50). Seuls 2 à 3
  des 5 plus gros troncs ont, hors des carrefours et des grains, un tronçon assez long pour une fenêtre de leur largeur. Un tronc de
  577 s a un pic d'autocorrélation de 0,82 à une phase : je ne l'ai pas regardé de près ; la suite au creux ne montre pas de grains
  réguliers.
- **Les agents dans les cellules mortes : 39 à 61 %, au lieu de 20 %.** Ce sont ceux de la marge du masque (jusqu'à 1,45 cellule
  autour des cellules vivantes), là où les troncs s'élargissent. Essais e (corps figé à 300 s, un passage par réglage, `103dd9c`) :
  élargissement des troncs 1,6 : 47 % d'agents hors des cellules vivantes, C5 1,52 ; 1,2 : 41 %, 1,37 ; 0,8 : 30 %, 1,22 ; 0,4 :
  20 %, 0,91 ; 0 : 8 %, 0,89. Descendre à 20 % coûte la hiérarchie des largeurs (C5 sous 1), sans que C4 en ait besoin : le masque
  borne déjà tout à 1,45 cellule.
- **C7 : la pointe pâlit après 1,5 s** : 0,37 à 0,50 du tissu mûr à 2 s, 0,34 à 0,36 à 3 s (la passe 4 restait au-dessus de 1).
  Sans le surcroît du front, c'est pareil (0,36 à 3 s) : ce n'est pas le surcroît qui retombe. Mon hypothèse, non vérifiée : la
  pointe étroite garde moins de piste que le tissu large de la référence, avec des agents trois fois plus rapides. C7 repose sur une
  seule poussée (331 s : 5 cellules).
- **C8 à 577 s** : le kymographe a le bon signe (100 % des paires) mais la dentelle y dérive à 1,3 à 2 unités/s, sous le seuil de 2 ;
  sur les trois plus gros troncs, deux sont en accord. La suite de gros plans montre l'éclat du pouls autour d'un grain ; le sens du
  flux s'y lit mal à l'œil, c'est le kymographe qui le mesure. Aucune vidéo n'a été regardée.
- Chiffres d'un seul passage : les essais de réglages (a à m), les distances les plus grandes de C4, les cellules de C3 vues de près,
  les trois troncs de C8 à 577 s, le front sans surcroît.
- Mesures faites sur une seule carte de bureau ; le téléphone y est simulé, aucun vrai téléphone n'a été mesuré. Les scènes de
  comparaison du coût, v1 (niveau 7) et v2 (neuf grains), ne sont pas les mêmes : on compare des scènes chargées de même ordre.

## Suite

- C2 : donner à la dentelle de grands trous là où le corps est large (carrefours, grains), ou afficher les troncs plus larges que la
  maille, puis remesurer avec la mesure du second contradicteur.
- C5 à 300 s : élargir plus tôt les troncs de niveau 0,4 à 0,6 (seuils de l'élargissement), en surveillant C3 et les agents hors
  des cellules vivantes.
- C4 : essayer `RMAX` 1,83 (ou une borne qui retranche le texel de la piste) et remesurer C4, C5 et C3.
- C3 : faire naître un peu plus d'agents sur les plus fines veines collées à un tronc ; compter à part les cellules sous les grains
  par une teinte « grain » dans le test de l'or.
- C7 : comprendre pourquoi la pointe pâlit après 1,5 s (luminance des cellules de la pointe et de la référence, nombre d'agents).
- Mesurer sur de vrais téléphones (cadence, échauffement) et régler les crans selon l'appareil.
- Écrire l'adaptateur du corps porté (`src/logique/`) et donner à chaque organisme sa peau (et sa palette).
