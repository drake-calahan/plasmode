# Notes du portage du corps (première passe)

Ces notes disent comment la physique du corps du prototype « morphologie » a été portée dans `src/logique/`, ce qui est
fait, ce qui reste à la seconde passe et où le portage s'écarte du prototype. La référence est la **version finale** du
prototype (LISEZMOI du 04/12/2026, recopiée avec `cp -r` dans `/tmp/proto-final`, dossier par défaut de
`tools/parite.mjs` et de `tools/perf.mjs --contre`) ; la première passe s'était faite sur l'instantané de 16 h 59, puis le
portage a été aligné (consignes 1 et 8). Les règles telles qu'elles sont codées seront décrites dans `docs/v2/modele.md`
(seconde passe).

## Découpage

| Fichier | Rôle |
|---|---|
| `parametres.js` | `org.P` : valeurs par défaut (unité et effet de chacune), `parametres(surcharges, K)` ; un paramètre par nutriment est un tableau de longueur K. |
| `sol.js` | champs du sol (`reserve[k]`, `richesse[k]`, `odeur`, `mucus`, `gisement`), `poserGisement`, `deposerDetritus`, `solNourricier`, `effacerMucus` ; compte `sol`. |
| `corps.js` | champs de la cellule et de ses arêtes, `naitre`, `mourir` (matière aux voisines), `mourirAuSol` (matière au sol), `creerCorps`, état d'organisme (`org.etat`), comptes `mobile`, `provisions`, `chantiers`, `tissus`, `tresors`. |
| `pouls.js` | forme de l'onde, battement du cœur, avance de l'onde (le front se relit dans `tFeu`). |
| `pointes.js` | note des voisines libres d'une pointe (un quart des cellules par tic), bruit fixe par époque, blocs. |
| `transport.js` | arêtes de l'organisme, élection des exploratrices (prime à la jeunesse), assemblage implicite, gradient conjugué préconditionné à départ extrapolé, mise à jour en forme de flux, absorption (et son barycentre), épaississement (loi du minimum), chantiers inutiles rendus. |
| `veines.js` | flux des arêtes tirés des concentrations de fin de transport, adaptation des veines (Tero à saturation), empreinte, volume, usage, plus grosse veine et plus forte empreinte par cellule. |
| `tissu.js` | biomasse visée (usage, gaine, veine épaisse, empreinte, nourriture), résorption (recyclage), autodigestion. |
| `croissance.js` | bourgeonnement, morts de maigreur. |
| `coeur.js` | placer, replacer, déplacer le cœur affamé (règles 3, 2, 1, 0 de `coeurMobile`) ; trésor (`crediterTresor`, `depenser`). |
| `intention.js` | champ `attrait` de chaque organisme, calculé à partir de cellules cibles (`calculerAttrait`, `viserCellule`). |
| `coupe.js` | `couperSegment` : la matière des cellules coupées reste au sol ; la plaie ne laisse pas de mucus. |
| `regles.js` | `installerRegles(monde, options)` : champs, comptes, tableaux de travail, étapes dans l'ordre du tic. |
| `scenes.js` | scène de référence du prototype (boîte ronde, 9 grains), `semer`, commande de scène `viser`, joueur scripté. |
| `distances.js`, `monde.js`, `alea.js` | étendus : distances à pas pondérés, géométrie des arêtes (`bruitLongueur`), `puissance` à tout multiple de 1/8, `hache`, `bruit`. |

Ordre du tic (après les commandes) : pouls, pointes, transport, veines, tissu, croissance, morts ; une fois par seconde
(tic de reste 9) : mucus, cœurs. Chaque étape traite tous les organismes dans l'ordre de `ordre(monde)` (tourne d'un cran
par tic). Les tableaux de travail (`monde.travail`) ne portent rien d'un tic à l'autre : ils sont écrits puis lus dans le
même tic (`phiFin`, `sK`, `usageAvant`, `volA` : du transport aux veines et au tissu ; `sup`, `dmx`, `imx` : des veines au
tissu). Ce qui sert au tic suivant est déclaré (`elu`, `usage`, `Qm`, `tFeu`, `solution`, `variation`…) ou dans
`org.etat` (`smax`, `phiMoy`, `baryPoids`, `baryX`, `baryY`…), donc dans l'instantané.

Une règle nouvelle s'ajoute sans toucher aux autres (consigne 6) : ses paramètres dans `parametres.js` (valeur, unité,
effet), ses champs déclarés (`champ`, `champOrganisme` : sauvegardés, remis à leur valeur à la mort d'une cellule), son
étape (`etape(monde, nom, fonction, { periode, phase })` dans `regles.js`) ou son crochet de naissance
(`aLaNaissance`). Les règles de la version finale sont entrées ainsi.

## Alignement sur la version finale (consignes 1 et 8)

`diff` de `reseau.mjs` entre l'instantané (`/tmp/proto-corps`) et la version finale, et ce qu'en fait le portage.

Valeurs par défaut changées (instantané → finale ; toutes reprises) : `tauUp` 4 → 2, `tauDown` 8 → 4, `Dimp` 50 → 150,
`Dprot` 8 → 25, `DprotH` 30 → 90, `phiX` 0,7 → 0,4, `blocX` 10 → 16, `wBruit` 1,5 → 1, `wInertie` 1 → 2, `epoque`
300 → 1 200, `pompe` 0,25 → 0,15, `aspire` 1,5 → 1, `coeurMobile` 1 → 3, `tol` 1e-4 → 1e-3. Le seuil des veines
épaisses des mesures passe de 8 à 20 (`SEUIL` de `rendu.mjs`) : `tools/parite.mjs`, `voir.mjs` et `anisotropie.mjs`
le suivent.

Règles nouvelles (toutes portées, à la valeur par défaut de la version finale) :

- **L'empreinte protège le tissu** : biomasse visée au moins `pEmpreinte` (pI, 0,6) × la plus forte empreinte des arêtes
  de la cellule (`imx`, faite par les veines).
- **Prime à la jeunesse** dans l'élection de l'exploratrice d'un bloc (`wJeune` 3, `ageJeune` 200 tics).
- **Cœur affamé vers le barycentre lissé de l'absorption** (`coeurMobile` 3, `tauBarycentre` 20 s : moments lissés
  `baryPoids`, `baryX`, `baryY` dans `org.etat`). Variantes : 1 = vers la voisine d'où vient le plus fort flux net
  entrant (`Qm`), 2 = vers la voisine la plus riche (l'ancienne règle), 0 = fixe.
- **Départ extrapolé du gradient conjugué** (`departExtrapole` 1) : φ + la variation de la solution d'un tic à l'autre
  (champs `solution[k]`, `variation[k]`).
- **Correction par le résidu** (φ + r·dt/C) : la forme de flux du portage la fait déjà, transfert par transfert.
- **Prélèvement du cœur lu sur la concentration du solveur, avant correction** : c'est déjà ce que lit le portage.
- **Flux des veines tirés des concentrations corrigées** : le portage les tire des concentrations de fin de transport
  (`T.phiFin`, dans l'étape des veines). Avec les flux des transferts, les veines épaisses étaient 20 % moins
  volumineuses que celles du prototype (mesuré par `tools/parite.mjs`) : à la tolérance 1e-3, l'écart compte.
- **Plaie sans mucus** : `couperSegment(…, mucus = 0)` par défaut.
- Compteur de la matière recyclée (`aRecycle` → `cumul.recycle`) ; gradient conjugué à trois passes par itération
  (même calcul, que le portage fait aussi).

Options d'optimisation de la version finale **non portées** : `demiVeines` (chaque arête adaptée un tic sur deux, pas
doublé) et `f32` (vecteurs du solveur en simple précision). Elles sont éteintes par défaut dans le prototype et la
consigne 9 les écarte : elles changent une règle ou la précision.

## Correspondance des noms (prototype → portage)

Champs : `alive` → `proprio` (≠ 0) ; `list`, `n` → `org.liste`, `org.n` ; `wall` → `mur` ; `food`, `foodP` →
`reserve[k]`, `richesse[k]` ; `slime` → `mucus` ; `res` → `provision[k]` ; `G` → `chantier[k]` ; `mC` → `cible` ;
`use` → `usage` ; `imp` → `empreinte` ; `Qm` → `Qm[k]` ; `ne0` → `ne` ; `pref` → `org.attrait` ; `phiS`, `dphi` →
`solution[k]`, `variation[k]` ; `coeur` → `org.etat.coeur` (et `tissu[i] = 1`) ; `bx`, `by`, `bw` → `org.etat.baryX`,
`baryY`, `baryPoids` ; `uP`, `sup`, `dmx`, `imx` → `monde.travail.usageAvant`, `sup`, `dmx`, `imx` ; `phi`, `m`, `vol`,
`sat`, `front`, `score`, `bdir`, `dirige`, `dir`, `tFeu`, `D`, `Q` gardent leur nom. Le bruit et les blocs ne sont plus
des caches : `bruitPointe(i, graine)` et `blocDe(monde, i, taille)`.

Compteurs : `aExt` → `cumul.extrait` ; `aBrule` → `cumul.entretien` (+ `cumul.pompe`) ; `aPerte` → `cumul.pertes` +
`cumul.faim` ; `aRecycle` → `cumul.recycle` ; `aCoeur` → `cumul.coeur` (et le trésor) ; `livre` →
`etat.prelevement[k]` ; `tips`, `tipsX` → `etat.pointes`, `etat.exploratrices` ; `its` → `etat.iterations` ; `born`,
`dead` → `etat.nees`, `etat.mortes`. Plus de `aRogne` ni de pertes à la coupe : la matière est comptée exactement.

Paramètres (mêmes valeurs) : `cap` → `capacite[k]`, `capV` → `capaciteVeine[k]`, `K` → `demiSaturation[k]`,
`u0` → `entretien[k]`, `u1` → `entretienVeine[k]`, `ext` → `absorption`, `tauUp` → `tauMonte`, `tauDown` → `tauDescend`,
`tauImp` → `tauMarquage`, `kImp` → `kEmpreinte`, `Dimp` → `Dempreinte`, `pI` → `pEmpreinte`, `eM` → `composition[k]`,
`m0` → `mNeuve`, `tauM` → `tauTissu`, `tauQ` → `tauFluxNet`, `use0` → `usage0`, `useH` → `usageDemi`, `pV` → `pVeine`,
`Dprot` → `Dprotege`, `DprotH` → `DprotegeDemi`, `mAlim` → `mNourrie`, `recycle` → `recyclage`, `capR` →
`capaciteReserve[k]`, `tauRin` → `tauRemplissage`, `tauRout` → `tauRestitution`, `sLow` → `sFaim`, `gRate` → `gPointe`,
`phiG` → `phiPointe`, `width0`, `width1` → `largeur0`, `largeur1`, `gX` → `gExploratrice`, `phiX` → `phiExploratrice`,
`blocX` → `bloc`, `sBloc` → `mucusBloquant`, `wFood` → `wNourriture`, `wSlime` → `wMucus`, `epoque` → `epoqueBruit`,
`periode` → `periodePouls`, `refract` → `refractaire`, `vOnde` → `vitesseOnde`, `aspire` → `aspiration`, `mP0`, `mP1` →
`mPompe0`, `mPompe1`, `gCoeur` → `prelevement[k]`, `phiC` → `phiCoeur[k]`, `pCoeur` → `modulationCoeur`, `tauBary` →
`tauBarycentre`, `tol` → `tolerance`, `maxIt` → `iterationsMax`, `extrap` → `departExtrapole` ; `D0`, `Dmin`, `Dmax`,
`Qh`, `mu`, `tauOubli`, `kGaine`, `qGaine`, `mMort`, `kFaim`, `wOdeur`, `wBruit`, `wInertie`, `wJeune`, `ageJeune`,
`pompe`, `coutPompe`, `coeurMobile`, `faimCoeur` gardent leur nom. Nouveaux : `tresorMax[k]`, `perte[k]` (périssable),
`poidsFlux[k]`, `tauRevenu`, `intentionsMax`, `porteeIntention`, `rayonCoupe`, et les options des règles
`richesseDetritus`, `effacementMucus`. Paramètre du monde : `bruitLongueur` (consigne 7, 0 par défaut).

## Écarts au prototype, et pourquoi

1. **Forme de flux** : les stocks sont mis à jour par des transferts tirés des concentrations du solveur, puis
   φ = stock / C. C'est la correction par le résidu de la version finale, écrite transfert par transfert ; un transfert
   qui sort d'une réserve ou d'un chantier est borné par leur contenu, une concentration négative se lit comme zéro
   (le prototype tronque et compte la matière créée dans `aRogne`).
2. **Capacité qui change → concentration qui suit** (épaississement, volume des veines, résorption, partage au bourgeon) :
   le stock mobile reste le même ; le prototype garde φ (il crée ou détruit un peu de matière).
3. **Mort seule ou coupe → détritus au sol** (`reserve`, richesse `richesseDetritus` = 1) au lieu d'une perte. Les
   détritus se voient en vert sombre sur les images ; ils ne comptent pas comme gisement pour les pointes ni pour `mNourrie`.
4. **Construction par chantiers** (un par nutriment, loi du minimum) : l'épaississement passe par le chantier et avance
   de min_k(chantier[k] / composition[k]) ; à un nutriment, même vitesse que le prototype. Un chantier devenu inutile
   retourne au stock mobile (le prototype garde `G`). Une cellule née garde le chantier hérité tant que ses voisines n'ont
   pas été notées (`front` = 2).
5. **Cœur → trésor** (consigne 3) : le prélèvement entre dans `org.etat.tresor[k]`, plafonné par `tresorMax[k]`, le
   trop-plein brûle (`cumul.gaspille`). Le prélèvement est borné à zéro par en bas (le prototype compte une livraison
   négative quand la concentration du cœur passe sous `phiC` pendant le tic).
6. **Départ extrapolé** : une cellule ne reçoit une variation que si elle avait une solution au tic précédent
   (`ne < tic − 1`), et `solution`, `variation` reviennent à zéro à sa mort. Le prototype calcule la variation dès
   `ne0 < tick`, sur un `phiS` laissé par l'occupante précédente de la case (ou nul). Seul le point de départ du solveur
   change, pas la solution au-delà de la tolérance.
7. **Plusieurs nutriments** : le barycentre de l'absorption somme tous les nutriments ; les règles 1 et 2 du cœur lisent
   le nutriment 0 (`Qm[0]`, `phi[0]`). À un nutriment, ce sont les règles du prototype.
8. **Front du pouls relu dans `tFeu`** à chaque tic (le prototype garde une liste) : même onde, rien de caché.
9. **Plusieurs organismes** : étapes en ordre tournant ; la cellule d'un autre organisme est un obstacle ; une cellule
   disputée va au premier servi.
10. **Ordre des sommes** différent (arêtes rangées chez leur cellule de départ, organismes, nutriments) : au bit près, les
    deux modèles divergent vite (dynamique chaotique) ; la parité se mesure donc aussi en moyenne sur plusieurs graines.

La pompe (consigne 4) est portée telle quelle, à 0,15 comme la version finale (elle n'est plus un essai) : elle ne
complique pas la matière comptée, sa part brûlée va à `cumul.pompe`.

## Parité (cahier des charges, § 7)

Commandes : `node tools/parite.mjs` (graine 7, images côte à côte `shots/parite-defaut.png`) ;
`node tools/parite.mjs --graines 1,2,3,4,5,6,7,8` (moyennes) ; `node tools/parite.mjs --coupe 200,53,42,57,38` (même
coupe dans les deux modèles, `shots/parite-coupe-defaut.png`).

Moyennes sur 8 graines à 600 s (prototype / portage) : cellules 937 / 933, biomasse 523,8 / 522,0, extrait
6 900 / 6 993, prélèvement du cœur 605 / 620, livraison des 60 dernières secondes 1,26 / 1,21, grains reliés 9,0 / 9,0,
veines épaisses (D ≥ 20) 583 / 591 cellules de long et 7 803 / 8 040 de volume, boucles 1,6 / 1,5, part des ponts
0,90 / 0,89, L/ACM 3,05 / 3,10, itérations du solveur 13 / 13, cœur à 12,7 / 14,1 cases de son départ. À 360 s :
cellules 508 / 525, extrait 2 883 / 2 962, boucles 0,9 / 0,4.

Même coupe à 200 s (graine 7, 5 cellules tuées dans chaque modèle) : grains reliés au cœur 5 → 6 (+50 s) → 7 (+80 s)
→ 8 (+120 s) → 9 (+140 s) dans les deux modèles ; la livraison au cœur s'effondre (0,04 / 0,09 à +20 s) puis revient
(1,99 / 2,04 à +180 s). Les images montrent les mêmes troncs, deltas, exploration clairsemée et la même repousse.

## Matière, déterminisme, performance

- Matière : écart relatif au plus 5,8e-14 par tic sur les 600 s de la partie de référence, 5,6e-16 et 3,6e-16 sur
  300 s à deux organismes et deux nutriments (le test exige 1e-9 à chaque tic).
- Déterminisme : empreintes identiques d'une partie à l'autre, instantané restauré (passé par JSON) qui continue à
  l'identique, rejeu du journal. Les changements de performance de cette passe gardent les empreintes au bit près
  (partie de référence, et partie à deux nutriments).
- **Contre le prototype** (consigne 9) : `node tools/perf.mjs --contre /tmp/proto-final --rayons 25,50 --essais 3`
  (scènes de son expérience 6, recopiées : disque sur gélose ou nourri par 12 grains ; mesures entrelacées, meilleur de
  trois tours pour chaque modèle). Machine à 4 cœurs partagée (un autre calcul à 100 % d'un cœur pendant la plupart des
  mesures) : d'une exécution à l'autre, le rapport portage / prototype bouge de ± 10 %. Six exécutions sur la gélose :
  à 2 020 cellules, 1,23, 1,19, 1,13, 1,14, 1,17, 0,97 ; à 7 962 cellules, 1,02, 1,17, 1,07, 1,08, 0,95, 1,17. Les
  meilleurs tours de toutes les exécutions donnent 0,842 / 0,949 ms (1,13) et 3,540 / 3,828 ms (1,08) ; une exécution à
  dix tours sur 2 020 cellules donne 1,10 à 1,14 sur ses six tours calmes (1,13 au meilleur). Réseau (`--scene reseau`,
  une exécution) : 1,06 à 1 594 / 1 576 cellules, 1,13 à 6 852 / 6 957 cellules. Le portage est donc sous la limite de
  1,15 à nombre de cellules égal, de justesse à 2 000 cellules ; une exécution isolée sur la machine chargée la dépasse
  (trois sur six à 2 000 cellules, deux sur six à 8 000).
- Répartition par étape (`node tools/perf.mjs --etapes --rayons 25,50`) : à 2 069 cellules, transport 59 % (dont
  gradient conjugué 37 %, lu sur une copie chronométrée), veines 35 %, tissu 2,4 %, pointes 1,5 %, le reste sous 1 % ;
  à 8 067 cellules, transport 61 % (gradient conjugué 39 %), veines 34 %, tissu 2,2 %, pointes 1,3 %.
- Où le portage perd (copies chronométrées des deux modèles, tours entrelacés, 8 000 cellules) : son gradient conjugué
  est plus rapide (1,53 ms contre 1,74, mêmes 13,4 itérations : vecteurs compacts en indices locaux), ses veines aussi
  (1,34 contre 1,39) et son tissu (0,09 contre 0,15) ; mais le reste du transport coûte 0,89 ms contre 0,48 : liste des
  arêtes refaite à chaque tic (0,23 ms ; le prototype tient une liste à jour aux naissances et aux morts), passe par
  cellule (onde, pointes servies, élection : 0,11), transferts des arêtes de la forme de flux (0,085), épaississement à
  part (0,125). À 2 000 cellules, le gradient conjugué fait 0,36 ms contre 0,38 et le reste du transport 0,21 contre
  0,10 : l'écart y pèse plus.
- Fait dans cette passe, à résultats identiques au bit près : gradient conjugué à trois passes par itération ; flux des
  arêtes calculés dans l'étape des veines (une passe d'arêtes de moins dans le transport) ; chemins à un nutriment ;
  paramètres en propriétés rapides, aucune allocation dans un tic. Essayé puis abandonné (gain nul ou dans le bruit de
  ± 2 %) : transferts des arêtes tirés du résidu, liste d'arêtes partagée entre le transport et les veines, construction
  des arêtes déroulée. Écarté par principe (consigne 9) : plafond d'itérations, tolérance relâchée, simple précision,
  veines adaptées un tic sur deux. Piste qui reste : une liste d'arêtes tenue à jour aux naissances et aux morts (comme le
  prototype), au prix d'un état de plus et d'un autre ordre des sommes.
- Scène « disque » du cahier des charges (`node tools/perf.mjs --nutriments 1` puis `--nutriments 2`, meilleur de trois
  essais) : à un nutriment, 1,05 ms par tic à 2 000 cellules, 2,91 ms à 5 000, 4,24 ms à 8 000, 5,10 ms à 10 000,
  10,9 ms à 20 000 ; à deux nutriments, 1,78, 4,67, 7,05, 8,33 et 20,0 ms. L'objectif du § 5 (1 ms à 8 000 cellules)
  n'est pas atteint ; le prototype final ne l'atteint pas non plus (3,6 à 4,4 ms, son LISEZMOI).
- Prêt pour un Worker : aucun état hors de `monde` (voir le découpage), aucune dépendance au navigateur dans
  `src/logique/`, instantané complet (`instantane`, `restaurer`, données simples passées par JSON).

## Crochets pour la seconde passe

- **Intentions** : `org.attrait` (champ par organisme, lu par les pointes) ; `calculerAttrait(monde, org, cibles, n)`
  le calcule pour plusieurs cibles (distance géodésique, portée `porteeIntention`) ; `viserCellule` pour une seule.
  La commande `viser` de `scenes.js` est une commande de scène provisoire (le joueur scripté) : les commandes
  `appeler`, `rappeler` (numéros, `intentionsMax`, intention atteinte) se construisent par-dessus.
- **Coupe** : `couperSegment(monde, org, x0, y0, x1, y1, rayon, mucus = 0)` et `mourirAuSol(monde, org, i, mucus)`
  (toute la matière au sol).
- **Trésor** : `depenser(monde, org, k, quantite)` (rend false sans rien débiter si le trésor ne suffit pas).
- **Bilans** : `org.etat.cumul` (extrait, entretien, pompe, faim, pertes, périssable, recyclé, construit, cœur, gaspillé,
  détritus, dépensé), cumulés depuis le début ; `monde.etat.gisements[numero]` (initial, reste, atteint, épuisé à tenir).
- **Événements** : seul `coeurDeplace` (cause `mort`) est publié ; les autres (gisement atteint ou épuisé, coupe, cœur
  affamé qui se déplace…) restent.
- **Anisotropie** (consigne 7) : `bruitLongueur` est en place (tests de la maille, du solveur et de la matière,
  `tools/anisotropie.mjs`). Mesure sur le modèle aligné (`node tools/anisotropie.mjs`, puis `--bruit 0.3` ; 4 graines,
  600 s) : la part des directions locales des veines épaisses sur les axes et les diagonales vaut 0,687 sans bruit,
  0,689 avec b = 0,15 et 0,668 avec b = 0,3 (0,33 sans direction préférée). Le bruit des longueurs ne réduit pas
  l'anisotropie de ce modèle : la croissance par pointes, avec l'inertie (`wInertie` 2), suit les 8 directions de la
  maille. Images : `shots/anisotropie-reference.png` (b = 0 et b = 0,15), `shots/anisotropie-directions.png`
  (histogrammes).

## Ce qui reste (seconde passe)

Commandes du joueur (`appeler`, `rappeler`, `couper`, `regler`…) et leur validation, événements du sol et comptes rendus
(`bilan.js`), scènes à deux organismes et à deux nutriments (gisements éloignés), tests d'émergence (troncs, deltas,
boucles sous charge fluctuante, rétraction, reroutage), `docs/v2/modele.md`.
