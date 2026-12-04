# Notes du portage du corps (première passe)

Ces notes disent comment la physique du corps du prototype « morphologie » a été portée dans `src/logique/`, ce qui est
fait, ce qui reste à la seconde passe et où le portage s'écarte du prototype. La référence est la **version finale** du
prototype (LISEZMOI du 04/12/2026, recopiée avec `cp -r` dans `/tmp/proto-final`, dossier par défaut de
`tools/parite.mjs` et de `tools/perf.mjs --contre`) ; la première passe s'était faite sur l'instantané de 16 h 59, puis le
portage a été aligné (consignes 1 et 8), puis corrigé selon le verdict du contradicteur du prototype (consigne 10 :
solveur convergé et matière sûre, zéro allocation, pire tic, murs en diagonale, mesures sur plusieurs graines ; voir
« Verdict du contradicteur »). Les règles telles qu'elles sont codées seront décrites dans `docs/v2/modele.md` (seconde
passe).

## Découpage

| Fichier | Rôle |
|---|---|
| `parametres.js` | `org.P` : valeurs par défaut (unité et effet de chacune), `parametres(surcharges, K)` ; un paramètre par nutriment est un tableau de longueur K. |
| `sol.js` | champs du sol (`reserve[k]`, `richesse[k]`, `odeur`, `mucus`, `gisement`), `poserGisement`, `deposerDetritus`, `solNourricier`, `effacerMucus` ; compte `sol`. |
| `corps.js` | champs de la cellule et de ses arêtes, `naitre`, `mourir` (matière aux voisines, ou au sol sans voisine), `mourirAuSol` (matière au sol), `creerCorps`, état d'organisme (`org.etat`), comptes `mobile`, `provisions`, `chantiers`, `tissus`, `tresors`. |
| `pouls.js` | forme de l'onde, battement du cœur, avance de l'onde (le front se relit dans `tFeu`). |
| `pointes.js` | note des voisines libres d'une pointe (un quart des cellules par tic), bruit fixe par époque, blocs. |
| `transport.js` | arêtes de l'organisme (cellules dans l'ordre de la maille), élection des exploratrices (prime à la jeunesse), assemblage implicite, gradient conjugué préconditionné par un Cholesky incomplet (DIC) à départ extrapolé, transferts locaux, contenu mobile C·φ* puis une correction par organisme, absorption (et son barycentre), épaississement (loi du minimum), chantiers inutiles rendus. |
| `veines.js` | flux des arêtes tirés des concentrations de fin de transport, adaptation des veines (Tero à saturation), empreinte, volume, usage, plus grosse veine et plus forte empreinte par cellule. |
| `tissu.js` | biomasse visée (usage, gaine, veine épaisse, empreinte, nourriture), résorption (recyclage), autodigestion. |
| `croissance.js` | bourgeonnement ; morts de maigreur en deux étapes, le relevé (`releverMorts`, sans branche) puis l'enterrement (`enterrer`). |
| `coeur.js` | placer, replacer, déplacer le cœur affamé (règles 3, 2, 1, 0 de `coeurMobile`) ; trésor (`crediterTresor`, `depenser`). |
| `intention.js` | champ `attrait` de chaque organisme, calculé à partir de cellules cibles (`calculerAttrait`, `viserCellule`). |
| `coupe.js` | `couperSegment` : la matière des cellules coupées reste au sol ; la plaie ne laisse pas de mucus. |
| `regles.js` | `installerRegles(monde, options)` : champs, comptes, tableaux de travail, étapes dans l'ordre du tic. |
| `scenes.js` | scène de référence du prototype (boîte ronde, 9 grains), `semer`, commande de scène `viser`, joueur scripté. |
| `distances.js`, `monde.js`, `alea.js` | étendus : distances à pas pondérés, géométrie des arêtes (`bruitLongueur`), pas ouvert ou fermé par un mur en diagonale (`ouverte`, `pasX`, `pasY`), `puissance` à tout multiple de 1/8, `hache`, `bruit`. |

Ordre du tic (après les commandes) : pouls, pointes, transport, veines, tissu, croissance, morts, enterrer ; une fois par seconde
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
- **Correction par le résidu** (φ + r·dt/C) : remplacée (consigne 10 a) par un schéma qui ne peut pas diverger (voir
  les écarts, 1).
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
`tauBarycentre`, `tol` → `tolerance` (critère d'arrêt différent : écarts, 11), `maxIt` → `iterationsMax`, `extrap` →
`departExtrapole` ; `D0`, `Dmin`, `Dmax`,
`Qh`, `mu`, `tauOubli`, `kGaine`, `qGaine`, `mMort`, `kFaim`, `wOdeur`, `wBruit`, `wInertie`, `wJeune`, `ageJeune`,
`pompe`, `coutPompe`, `coeurMobile`, `faimCoeur` gardent leur nom. Nouveaux : `tresorMax[k]`, `perte[k]` (périssable),
`poidsFlux[k]`, `tauRevenu`, `intentionsMax`, `porteeIntention`, `rayonCoupe`, `preconditionneur`, et les options des règles
`richesseDetritus`, `effacementMucus`. Paramètre du monde : `bruitLongueur` (consigne 7, 0 par défaut).

## Écarts au prototype, et pourquoi

1. **Schéma qui ne diverge pas** (consigne 10 a) : des concentrations φ* du solveur on tire chaque transfert local
   (entretien, appétits, réserve, pompe, cœur, absorption), un transfert qui sort d'une réserve ou d'un chantier étant
   borné par leur contenu ; le contenu mobile de chaque cellule devient C·φ* (négatif mis à zéro), puis une seule
   correction par organisme et par nutriment, au prorata du contenu, rend exact le total attendu. Le prototype rend le
   résidu à chaque cellule (φ + r·dt/C), ce qui amplifie l'erreur d'une résolution inachevée d'un facteur de l'ordre de
   dt·g/C : avec un plafond de 8 itérations, l'ancienne forme de flux du portage (qui lui était équivalente) donnait
   φ = −2e31 et 7,7e18 de matière créée ; il tronque et compte la matière créée dans `aRogne`, qui a disparu.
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
10. **Ordre des sommes** différent (arêtes rangées dans l'ordre de la maille de leur cellule de départ, organismes,
    nutriments) : au bit près, les deux modèles divergent vite (dynamique chaotique) ; la parité se mesure donc en
    moyenne, minimum et maximum sur plusieurs graines.
11. **Solveur** (consigne 10 a) : arrêt quand le résidu rᵀD⁻¹r passe sous tol² fois celui des concentrations d'avant le
    pas (ce qui change en un tic), au lieu de tol² fois bᵀD⁻¹b ; préconditionneur de Cholesky incomplet sur la diagonale
    (DIC), cellules dans l'ordre de la maille, au lieu de Jacobi ; tolérance 1e-3. Le prototype, à son 1e-3 rapporté à
    b, n'a pas convergé (le contradicteur) : la parité le lance à 1e-5 (voir « Parité »).
12. **Murs en diagonale** (consigne 10 d) : une arête diagonale est fermée si l'une de ses deux cellules de coin est un
    mur (`ouverte`, `monde.js`). Le prototype laisse passer le transport et la croissance par les coins.

La pompe (consigne 4) est portée telle quelle, à 0,15 comme la version finale (elle n'est plus un essai) : elle ne
complique pas la matière comptée, sa part brûlée va à `cumul.pompe`.

## Verdict du contradicteur (consigne 10)

Chaque point a son test dans `tests/` ; chaque chiffre vient de la commande citée, lancée sur la version finale du
portage. Machine à 4 cœurs partagée : des rendus de la peau (« chrome-headless », priorité 19) y occupent jusqu'à deux
cœurs pendant les mesures ; la charge (moyenne sur une minute d'`uptime`, et processus les plus actifs) est notée avec
chaque mesure de temps faite après la consigne 11 ; les mesures contre le prototype sont entrelacées et répétées cinq
fois (médiane et pire cas).

### a) Solveur convergé et matière sûre

**Critère d'arrêt.** Le second membre est dominé par C/dt·φ : rapporté à b, un résidu relatif de 1e-3 valait une
bonne part du changement d'un tic. Le critère porte maintenant sur ce qui change : rᵀD⁻¹r ≤ tol² fois le résidu des
concentrations d'avant le pas (D : diagonale de la matrice, quel que soit le préconditionneur), avec un plancher pour
le cas où plus rien ne change (`gradientConjugue`, `transport.js`).

**Convergence** (`node tools/convergence.mjs --tolerances 1e-2,1e-3,1e-4 --graines 1,2,3,4,5,6,7,8,9,10` ; cordon :
expérience 1a du prototype, instant à partir duquel une seule veine épaisse traverse le cordon, et sa largeur à 60 s ;
livraison : prélèvement du cœur de 360 à 420 s de
la partie de référence ; famine : moitié des cellules perdue après la disparition de la nourriture à 420 s) :

| indicateur (10 graines, moyenne [min, max]) | tol 1e-2 | tol 1e-3 (livrée) | tol 1e-4 | 1e-3 → 1e-4 |
|---|---|---|---|---|
| cordon : une seule veine dès (s) | 76 [76, 76] | 81 [81, 81] | 81 [81, 81] | 0,0 % |
| cordon : largeur à 60 s | 5,00 | 5,00 | 5,00 | 0,0 % |
| livraison au cœur à 420 s | 2,08 [1,90, 2,38] | 1,91 [0,76, 2,21] | 2,06 [1,88, 2,22] | 7,5 % |
| famine : moitié perdue en (s) | 175 [162, 184] | 178 [166, 184] | 177 [168, 186] | −0,7 % |

La livraison à 1e-3 est tirée vers le bas par une seule graine : graine 1, 0,76, dont le corps se coupe en deux à 266 s
et laisse le cœur sur un morceau de 35 cellules (voir f) ; graine par graine (script de mesure lancé sur
`tools/convergence.mjs`, fonction `partie`), les neuf autres font 2,04 en moyenne à 1e-3 contre 2,06 à 1e-4 (−0,6 %).
Sur 20 graines (`--tolerances 1e-3,1e-4 --graines 1,…,20`) : cordon 81 / 81 s, largeur 5,00 / 5,00, livraison
1,98 [0,76, 2,21] / 2,04 [1,85, 2,22] (2,9 %), famine 177 / 177 s (−0,4 %). À 1e-2, la résorption du cordon avance
de 81 à 76 s (6,6 %) : c'est elle qui impose 1e-3. Test : `tests/convergence.test.mjs` (cordon à la tolérance livrée
et divisée par 10, à 5 % près).

**Schéma qui ne diverge pas** (écarts, 1). Plafond forcé sur la partie de référence (graine 7, 600 s ; script de mesure
qui joue la partie avec `iterationsMax` 4 ou 8) : sans plafond, φ minimal 0,144, matière à 3,6e-14 près, 65 / 409 /
989 cellules à 60, 300 et 600 s ; plafond 8, identique (le DIC converge toujours en moins de 8 itérations) ; plafond 4,
φ minimal 0,144, matière à 7,7e-14 près, 65 / 413 / 949 cellules, au plus 1,03 fois la partie non plafonnée. Test :
`tests/plafond.test.mjs` (plafond 4 puis 8 pendant 600 s : ni NaN ni φ négatif après chaque tic, matière à 1e-12 près en
relatif, jamais plus de deux fois les cellules de la partie non plafonnée).

**Préconditionneur.** Essais sur une copie du portage (Jacobi, Cholesky incomplet sur la diagonale dans l'ordre de la
liste des cellules, le même dans l'ordre de la maille, et sa version modifiée MIC(0) à ω = 0,95), puis le DIC dans
l'ordre de la maille porté dans `transport.js` (paramètre `preconditionneur`, 0 pour Jacobi) :

- partie de référence, graine 1, tics 1 000 à 4 000, à 1e-2 : Jacobi 14,15 itérations par résolution ; DIC dans l'ordre
  de la liste 5,09 ; dans l'ordre de la maille 3,86 ; MIC(0) 4,28, et un tic plus cher (0,273 ms contre 0,211) ;
- étape du transport sur la gélose (`node tools/perf.mjs --etapes --rayons 25,50`, trois exécutions entrelacées, 1e-2) :
  Jacobi 0,579 à 0,589 ms (2 079 cellules) et 2,35 à 2,70 ms (8 075) ; DIC dans l'ordre de la maille 0,560 à 0,572 et
  2,24 à 2,36 ; DIC dans l'ordre de la liste 0,617 à 0,716 et 2,46 à 2,66. Le gradient conjugué (copie chronométrée,
  8 075 cellules) : 1,75 à 1,79 ms pour 12,2 itérations avec Jacobi, 1,37 à 1,44 ms pour 3,5 itérations avec le DIC ;
  une itération du DIC, factorisation comprise, coûte environ 2,8 fois une itération de Jacobi (descente et remontée,
  deux passes d'arêtes dont chaque pas dépend du précédent) ;
- à tolérance égale, le DIC gagne peu de temps ; il gagne la convergence : à 1e-3, il coûte ce que coûte Jacobi à 1e-2
  (mesures entrelacées de ce point faites avant la consigne 11, sans relevé de charge ; la dernière, contre le
  prototype, est refaite selon elle).
  Partie de référence, graine 1 (script de mesure, tics 1 000 à 4 000, deux exécutions) : Jacobi 1e-2, 14,15
  itérations, 0,185 et 0,188 ms par tic ; DIC 1e-3, 5,95 itérations, 0,180 et 0,221 ms. Disque (`node tools/perf.mjs --tailles 2000,8000 --nutriments 1
  --param …`, deux exécutions entrelacées) : Jacobi 1e-2, 1,253 et 1,250 ms à 2 000 cellules, 5,32 et 5,02 ms à 8 000
  (13,8 et 14,1 itérations par tic) ; DIC 1e-3, 1,196 et 1,233 ms, 5,12 et 5,27 ms (5,8 et 6,5 itérations). À deux
  nutriments et 2 000 cellules : 2,139 ms dans les deux cas (32,2 itérations par tic contre 15,1). Contre le prototype à
  1e-5 (`--contre --rayons 25,50 --essais 5 --proto tol=1e-5`, cinq exécutions de chaque réglage, alternées ; charge
  0,96 à 1,91, un rendu à 99 % d'un cœur avant trois des dix exécutions) : DIC 1e-3, rapport médian 1,071 (pire 1,147)
  à 2 021 cellules, 1,015 (pire 1,043) à 7 967 ; Jacobi 1e-2, 1,083 (pire 1,151) et 1,044 (pire 1,064). Temps médians
  du portage : 1,089 ms et 4,456 ms avec le DIC, 1,101 ms et 4,484 ms avec Jacobi.

Gardé : le DIC dans l'ordre de la maille à 1e-3 (tolérance dix fois plus serrée au même prix, 2,2 à 2,4 fois moins
d'itérations). Le DIC existe toujours : pour cette M-matrice à diagonale strictement dominante, δ_v ≥ dg_v + Σ des
conductances vers les cellules suivantes (`factoriser`). Tests : `tests/solveur.test.mjs` (DIC et Jacobi contre une
élimination de Gauss, DIC en moins d'itérations que Jacobi sur dix corps tirés au sort, 1/δ entre 0 et 1/dg). Le départ
extrapolé sert encore, moins (`tests/coeur.test.mjs` : 22,2 itérations par tic contre 23,4 avec Jacobi à 1e-3, 6,15
contre 6,31 avec le DIC).

### b) Zéro allocation, mesurée

`tools/alloc.mjs` (profil d'échantillonnage du tas par le module `inspector`, et compte des ramassages) mesure, après
2 000 tics de chauffe, deux fois 2 000 tics. `node --expose-gc tools/alloc.mjs --scene gelose --rayon 35 --chauffe 2000
--tics 2000` : de 5 052 à 5 561 cellules, 1 199 naissances et 757 morts puis 1 098 et 1 031 ; **aucun ramassage** ;
24,1 octets par tic, rien par cellule (veinesOrganisme 16,2, deplacerCoeurs 6,1, adapterVeines 1,9 : de l'ordre d'un
objet de 16 octets par tic). Partie de référence, graine 1 (`--scene partie --graine 1`, de 231 à 765 cellules, 609
naissances et 225 morts puis 783 et 638) : aucun ramassage, 220 à 223 octets par tic sur deux exécutions (mourir 184 à
186, deplacerCoeurs 20,5) ; appelées peu souvent, ces deux fonctions tournent encore dans l'interpréteur, qui met les
nombres à virgule en boîte ; sur la gélose, où les morts sont nombreuses, mourir n'apparaît plus dans le profil. Le
prototype : environ 9 octets par cellule et par tic (37 ramassages pour 2 000 tics à 3 620 cellules, le contradicteur).
Test : `tests/tic.test.mjs` (aucun ramassage, moins de 1 000 octets par tic sur la partie de référence).

### c) Le pire tic

Fonctions courtes à types stables : l'étape des morts est coupée en un relevé sans branche et un enterrement ; le
battement du cœur, l'autodigestion, l'onde du pouls et la note des pointes sont écrits sans branche jamais prise (une
version optimisée qui rencontre un cas jamais vu repasse par l'interpréteur) ; la mort sans voisine passe par le même
chemin que les autres (au bit près : empreintes identiques avant et après sur la partie de référence, la scène à deux
nutriments, la gélose de rayon 35 et une exploration jusqu'à sa mort). `node tools/desopt.mjs` (relance sous
`node --trace-deopt`) : **aucune désoptimisation après le 1 000e tic** sur 6 000 tics, partie de référence graines 1 à
5, exploration sans cible graines 1 à 5 et 8, gélose de rayons 35 et 50, réseau de rayon 35. Test : `tests/tic.test.mjs`
(partie graine 1, exploration graine 8).

Pire tic (`node tools/perf.mjs --partie --graines 1,2,3,4,5 --essais 3`, 6 000 tics, meilleur de trois au p99), deux
mesures (la première avant la consigne 11, charge non relevée, entre 1,5 et 2,7 d'après les relevés qui l'encadrent ;
la seconde à 1,9 puis 2,5, avec deux rendus à 95 %) :

| graine | cellules (moyenne, fin) | moyenne (ms) | p99 / moyenne | pire (ms) | après le 1 000e tic : p99 / moyenne | pire après le 1 000e tic (ms) |
|---|---|---|---|---|---|---|
| 1 | 412, 760 | 0,230 ; 0,216 | 2,9 ; 2,4 | 4,40 ; 2,85 | 2,6 ; 2,1 | 4,40 ; 0,79 |
| 2 | 440, 982 | 0,292 ; 0,264 | 3,1 ; 3,6 | 5,46 ; 1,14 | 2,7 ; 3,0 | 5,46 ; 1,14 |
| 3 | 453, 974 | 0,266 ; 0,296 | 3,2 ; 2,6 | 4,04 ; 3,22 | 2,8 ; 2,3 | 4,04 ; 2,08 |
| 4 | 456, 975 | 0,298 ; 0,251 | 3,0 ; 2,3 | 4,63 ; 2,14 | 2,6 ; 2,0 | 4,63 ; 2,14 |
| 5 | 457, 963 | 0,289 ; 0,259 | 3,3 ; 3,4 | 1,99 ; 3,10 | 2,9 ; 2,9 | 1,99 ; 3,10 |

Sur ces petits corps (450 cellules en moyenne, 0,22 à 0,30 ms par tic), le p99 vaut 2,3 à 3,6 fois la moyenne sur tous
les tics et 2,0 à 3,0 fois après le 1 000e tic, et le rapport change d'une mesure à l'autre ; les tics des étapes d'une fois par seconde n'en sont pas la cause (graine 2, tics 1 000
à 6 000 : 0,350 ms en moyenne contre 0,332 pour les autres). Vers 2 000 cellules (`--partie --scene gelose --rayons 22
--essais 3`, deux mesures, charge non relevée puis 3,15) : 2 188 cellules en moyenne, 1,538 et 1,573 ms, p99 2,53 et
2,63 ms (1,6 et 1,7 fois la moyenne), pire 8,86 et 5,46 ms : dans la cible. À 3 003 cellules (rayon 25, trois mesures,
charge non relevée, 3,2, puis 3,2 à 4,0) : 2,16 à 2,28 ms, p99 4,06 à 4,22 ms (1,8 à 1,9 fois), pire 4,64, 11,6 et 13,7 ms. Ces
pires tics sont des pics de la machine : la simulation est déterministe, et les tics les plus longs de deux exécutions
(script de mesure, 6 000 tics, charge 3,8 et 3,6) ne reviennent pas au même tic, hormis les tout premiers (compilation) :
tic 93 (16,3 ms) dans l'une, tic 1 435 (13,5 ms) dans l'autre.

### d) Murs en diagonale

`ouverte(monde, i, d)` : le pas d de i est ouvert si la voisine et les deux cellules de coin (`pasX`, `pasY`) ne sont
pas des murs. La règle vaut pour le transport (arêtes du système), la croissance (voisines notées par une pointe : une
diagonale fermée n'est pas notée, ni son odeur ni son mucus, champs par cellule), l'attrait et toute distance
(`distances.js`), l'onde du pouls, le partage de la matière d'une morte et les règles du cœur. La coupe tue les cellules
proches d'un segment, sans arête. Mur x + y = 90 d'une cellule d'épaisseur, corps d'un côté, grain de l'autre, joueur
qui vise le grain, 600 s (script de mesure repris du contradicteur) : avant la règle, première cellule au-delà à 49,7 s,
216 cellules au-delà, 926 de sucre pris au sol au-delà ; avec la règle, 157 cellules à 600 s, aucune au-delà, sol
au-delà intact (1 740), diagonale du système au moins 0,165, conductances au moins 0,035. Test : `tests/murs.test.mjs`
(pas fermés, distances, 600 s sans cellule ni matière au-delà, diagonale strictement positive et conductances positives
ou nulles à chaque tic : la matrice, symétrique par construction, est définie positive).

### e) Plusieurs graines

`tools/parite.mjs --graines …` donne pour chaque modèle la moyenne puis le minimum et le maximum ; `--proto tol=…`
lance le prototype à une autre tolérance. Les deux critères ne mesurent pas la même chose : « même tolérance » se lit
« même convergence ». Le prototype est convergé à 1e-5 : sur 5 graines, de 1e-5 à 1e-6, ses indicateurs bougent de
moins de 3,5 % (à 600 s : cellules 984 / 994, extrait 6 805 / 6 801, cœur 678 / 666, livraison 1,47 / 1,42, longueur
des veines épaisses 614 / 627), sauf le nombre de boucles (3,4 / 2,6, petits nombres). Résultats dans « Parité ».

### f) Cœur délié, morceaux, mort avec du sucre au sol (mesuré, règles inchangées)

`node tools/morceaux.mjs --scene partie|explo --graines … --secondes …` : chaque seconde, morceaux du corps (composantes
connexes par des pas ouverts), grains reliés au cœur (une cellule du grain dans le morceau du cœur), sucre au sol ; le
cœur est « délié » quand il est relié à moins de la moitié des grains, compté après le premier instant où il l'a été à
la moitié au moins.

- Partie de référence, graines 1 à 5, 600 s : graine 1, délié 315 s (relié à un seul grain au plus bas), jusqu'à 5
  morceaux, 335 s à plus d'un morceau (de 266 à 600 s), vivante (760 cellules) ; graines 2 à 5, délié 0 s, au plus 2
  morceaux, 0 à 3 s à plus d'un morceau, 963 à 982 cellules. Le prototype : délié 62 s (graine 1, le contradicteur).
- Exploration sans cible, graines 1 à 5 et 8, 1 200 s : jusqu'à 5 à 8 morceaux, 364 à 1 020 s à plus d'un morceau ;
  graine 3 **morte à 706 s avec 9 577 de sucre au sol** (8 grains intacts) ; les autres vivantes (234 à 657 cellules).
  Le prototype : graine 8 morte à 702 s avec 9 560 de sucre au sol.

Causes (scripts de suivi seconde par seconde) :

- **Cœur délié** (graine 1) : à 266 s, la jonction entre la région du cœur et le reste meurt ; le corps passe de 1 à
  2 morceaux, 35 et 302 cellules, le cœur dans le petit, posé sur son grain. Nourri (φ = 0,72 au cœur, au-dessus de
  `phiCoeur` + `faimCoeur` = 0,65), il n'est pas affamé et ne bouge pas : il reste délié tant que les morceaux ne se
  rejoignent pas.
- **Mort avec du sucre** (exploration, graine 3) : le corps reste petit (au plus 58 cellules) sur un grain ; le cœur
  prélève tant que φ dépasse `phiCoeur` et ne rend jamais : trésor 68 à 60 s, 341 à 360 s, 502 à 540 s, 511 ensuite,
  quand le corps n'a jamais tenu plus de 74 de sucre. Le grain s'épuise vers 540 s (le sucre au sol cesse de baisser) ;
  le corps n'atteint pas d'autre grain et meurt de faim avec 511 dans son trésor.

Corrections proposées (non appliquées : la première ne touche que les cas où le corps se coupe, mais c'est une règle
nouvelle qui revient au réglage du jalon 1 ; la seconde change à coup sûr l'indicateur de famine, un cas stable) :

1. Une fois par seconde, si le morceau du cœur a moins de la moitié des cellules du corps, replacer le cœur dans le
   plus grand morceau (comme à sa mort, `replacerCoeur`) ; un parcours des cellules par seconde.
2. Faire du trésor une banque plutôt qu'un puits : sous `phiCoeur`, le cœur rend au stock mobile (le même terme
   linéaire, de source le trésor, borné par son contenu) ; ou ne prélever qu'une part du surplus quand le corps n'a pas
   d'intention.

## Parité (cahier des charges, § 7)

Commandes : `node tools/parite.mjs --proto tol=1e-5` (graine 7, images côte à côte `shots/parite-defaut.png`) ;
`node tools/parite.mjs --graines 1,2,3,4,5,6,7,8,9,10 --secondes 360,600 --proto tol=1e-5` (moyenne, minimum,
maximum) ; `node tools/parite.mjs --coupe 200,53,42,57,38 --proto tol=1e-5` (même coupe dans les deux modèles,
`shots/parite-coupe-defaut.png`). Le prototype est lancé à 1e-5 (consigne 10 e).

| à 600 s, 10 graines : moyenne [min, max] | prototype (1e-5) | portage |
|---|---|---|
| cellules | 982 [941, 1 041] | 944 [760, 989] |
| biomasse | 511,6 [490, 553] | 509,3 [414, 542] |
| extrait | 6 741 [6 321, 7 012] | 6 612 [5 346, 6 975] |
| prélevé par le cœur | 678 [612, 797] | 652 [388, 757] |
| livraison des 60 dernières secondes | 1,53 [1,34, 1,74] | 1,34 [0,24, 1,67] |
| grains reliés au cœur | 9,0 | 9,0 |
| veines épaisses (D ≥ 20) : longueur, volume | 615, 6 119 | 602, 6 159 |
| boucles, part des ponts, L/ACM | 2,9, 0,87, 3,22 | 2,6, 0,85, 3,16 |
| itérations du solveur par tic | 31 [28, 35] | 6 [5, 8] |
| cœur à … cases de son départ | 13,8 | 11,8 [1, 16,3] |

À 360 s : cellules 536 / 542, extrait 2 886 / 2 900, livraison 1,74 / 1,68 [0,80, 2,11], grains reliés 9,0 / 8,2
[1, 9], boucles 0,9 / 0,6. Les minimums du portage (760 cellules, extrait 5 346, livraison 0,24, un seul grain relié à
360 s, cœur à une case de son départ) sont tous la graine 1 (`--graines 1`), dont le corps s'est coupé à 266 s (f) ; le
prototype y fait 975 cellules, 6 813 d'extrait, 1,34 de livraison. Sur les graines 2 à 10 (moyennes recalculées à partir
des sorties des deux commandes) : cellules 983 / 964 (−1,9 %), extrait 6 733 / 6 753 (+0,3 %), prélevé par le cœur
671 / 681 (+1,5 %), livraison 1,55 / 1,46 (−5,7 %), longueur des veines épaisses 611 / 615, volume 6 110 / 6 316. Sur
les graines 1 à 5 seules : cellules 984 / 931, livraison 1,47 / 1,22, extrait 6 805 / 6 486, longueur 614 / 604,
boucles 3,4 / 2,4. Graine 7 à 600 s : cellules 985 / 989, extrait 6 797 / 6 975,
livraison 1,68 / 1,52, longueur 630 / 637, boucles 3 / 2 ; champ d'attrait de la première intention identique.

Même coupe à 200 s (graine 7, 5 cellules tuées dans chaque modèle) : grains reliés au cœur 5 → 6 (+50 s prototype,
+40 s portage) → 7 (+90 s, +70 s) → 8 (+120 s, +110 s) → 9 (+140 s, +130 s) ; la livraison au cœur s'effondre (0,20 /
0,31 à +20 s) puis revient (2,03 / 2,23 à +180 s). Les images montrent les mêmes troncs, deltas, exploration clairsemée
et la même repousse.

## Matière, déterminisme, performance

- Matière : écart relatif au plus 3,6e-14 par tic sur 6 000 tics de la partie de référence, 4,5e-16 et 3,6e-16 sur
  3 000 tics à deux organismes et deux nutriments (script de mesure ; le test exige 1e-9 à chaque tic).
- Déterminisme : empreintes identiques d'une partie à l'autre, instantané restauré (passé par JSON) qui continue à
  l'identique, rejeu du journal.
- **Contre le prototype à la même convergence** (consigne 10 ; protocole de la consigne 11) : `node tools/perf.mjs
  --contre /tmp/proto-final --rayons 25,50 --essais 5 --proto tol=1e-5`, cinq exécutions (scènes de son expérience 6,
  recopiées ; tours entrelacés, meilleur tour de chaque modèle), charge 0,96 à 1,91. Rapports portage / prototype : à
  2 021 cellules, 1,026, 1,113, 0,997, 1,147, 1,071 (médiane 1,071, pire 1,147 ; portage 1,089 ms en médiane, prototype
  1,019 ms) ; à 7 967 cellules, 1,013, 1,043, 1,020, 0,983, 1,015 (médiane 1,015, pire 1,043 ; 4,456 ms contre 4,324 ms).
  Le portage fait 5,5 itérations par résolution, le prototype 19,7 à 20,7. Vers 2 000 cellules, la taille du jalon 1, il
  est sous l'objectif de 2 ms en moyenne.
- Répartition par étape (`node tools/perf.mjs --etapes --rayons 25,50`, deux mesures, charge 2,1 à 2,7 puis 3,3) : à
  2 079 cellules (1,090 et 1,162 ms), transport 60 %, veines 31 à 32 %, tissu 4,5 %, pointes 2,1 %, le reste sous 1 % ; à
  8 076 cellules (4,526 et 4,473 ms), transport 61 %, veines 32 %, tissu 4,3 %, pointes 1,8 %.
- Scène « disque » du cahier des charges (`node tools/perf.mjs --nutriments 1 --essais 2`, deux mesures, charge 2,1 à
  2,7 puis 3,3) : à un nutriment, 1,22 et 1,45 ms à 2 000 cellules, 3,19 et 3,76 ms à 5 000, 6,10 et 5,22 ms à 8 000, 7,11 et
  6,44 ms à 10 000, 13,4 et 15,3 ms à 20 000 ; à deux nutriments (`--nutriments 2 --tailles 2000,5000,8000,10000`,
  charge 2,1 à 2,7), 2,14 ms (3,37 dans une première mesure) à 2 000, 5,30 à 5 000, 9,82 et 10,5 à 8 000, 11,6 à
  10 000. L'objectif du § 5 (1 ms à 8 000 cellules) n'est pas attendu de ce lot ; le Worker et le pas multiple
  viendront ensuite.
- Fait à résultats identiques au bit près : gradient conjugué à trois passes par itération, flux des arêtes dans
  l'étape des veines, chemins à un nutriment, paramètres en propriétés rapides, tic sans branche jamais prise. Écarté
  par principe (règle 9) : plafond d'itérations, tolérance relâchée, simple précision, veines adaptées un tic sur deux.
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

Du verdict du contradicteur, il reste :

- le choix des deux corrections proposées en f (cœur délié, trésor qui ne rend pas), à régler au jalon 1 ;
- les quelques centaines d'octets par tic des fonctions rarement appelées et donc interprétées (`mourir`,
  `deplacerCoeurs`) : aucun ramassage, mais pas zéro ;
- le coût d'une itération du DIC (environ 2,8 fois une itération de Jacobi, factorisation comprise) : l'astuce d'Eisenstat ferait l'économie du produit
  A·p à chaque itération (gain estimé à quelques pour cent du tic), une liste d'arêtes tenue à jour aux naissances et aux
  morts celle du tri et de la reconstruction à chaque tic ;
- la sensibilité des indicateurs de comportement à une seule graine (le corps qui se coupe) : 10 graines au moins pour
  une mesure de convergence ou de parité, 20 quand un écart de 5 % est en jeu.
