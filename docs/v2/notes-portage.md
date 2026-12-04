# Notes du portage du corps (première passe)

Ces notes disent comment la physique du corps du prototype « morphologie » (instantané du 04/12, 16 h 59) a été portée
dans `src/logique/`, ce qui est fait, ce qui reste à la seconde passe et où le portage s'écarte du prototype. Les
règles telles qu'elles sont codées seront décrites dans `docs/v2/modele.md` (seconde passe).

## Découpage

| Fichier | Rôle |
|---|---|
| `parametres.js` | `org.P` : valeurs par défaut (unité et effet de chacune), `parametres(surcharges, K)` ; un paramètre par nutriment est un tableau de longueur K. |
| `sol.js` | champs du sol (`reserve[k]`, `richesse[k]`, `odeur`, `mucus`, `gisement`), `poserGisement`, `deposerDetritus`, `solNourricier`, `effacerMucus` ; compte `sol`. |
| `corps.js` | champs de la cellule et de ses arêtes, `naitre`, `mourir` (matière aux voisines), `mourirAuSol` (matière au sol), `creerCorps`, état d'organisme (`org.etat`), comptes `mobile`, `provisions`, `chantiers`, `tissus`, `tresors`. |
| `pouls.js` | forme de l'onde, battement du cœur, avance de l'onde (le front se relit dans `tFeu`). |
| `pointes.js` | note des voisines libres d'une pointe (un quart des cellules par tic), bruit fixe par époque, blocs. |
| `transport.js` | arêtes de l'organisme, élection des exploratrices, assemblage implicite, gradient conjugué préconditionné, mise à jour en forme de flux, épaississement (loi du minimum), chantiers inutiles rendus. |
| `veines.js` | adaptation des veines (Tero à saturation), empreinte, volume, usage, plus grosse veine et plus forte empreinte par cellule. |
| `tissu.js` | biomasse visée, résorption (recyclage), autodigestion. |
| `croissance.js` | bourgeonnement, morts de maigreur. |
| `coeur.js` | placer, replacer, déplacer le cœur ; trésor (`crediterTresor`, `depenser`). |
| `intention.js` | champ `attrait` de chaque organisme, calculé à partir de cellules cibles (`calculerAttrait`, `viserCellule`). |
| `coupe.js` | `couperSegment` : la matière des cellules coupées reste au sol. |
| `regles.js` | `installerRegles(monde, options)` : champs, comptes, tableaux de travail, étapes dans l'ordre du tic. |
| `scenes.js` | scène de référence du prototype (boîte ronde, 9 grains), `semer`, commande de scène `viser`, joueur scripté. |
| `distances.js`, `monde.js`, `alea.js` | étendus : distances à pas pondérés, géométrie des arêtes (`bruitLongueur`), `puissance` à tout multiple de 1/8, `hache`, `bruit`. |

Ordre du tic (après les commandes) : pouls, pointes, transport, veines, tissu, croissance, morts ; une fois par seconde
(tic de reste 9) : mucus, cœurs. Chaque étape traite tous les organismes dans l'ordre de `ordre(monde)` (tourne d'un cran
par tic). Les tableaux de travail (`monde.travail`) ne portent rien d'un tic à l'autre : ce qui sert au tic suivant est
déclaré (`elu`, `usage`, `Qm`, `tFeu`, `phi` comme départ du solveur…) ou dans `org.etat` (`smax`, `phiMoy`…).

## Correspondance des noms (prototype → portage)

Champs : `alive` → `proprio` (≠ 0) ; `list`, `n` → `org.liste`, `org.n` ; `wall` → `mur` ; `food`, `foodP` →
`reserve[k]`, `richesse[k]` ; `slime` → `mucus` ; `res` → `provision[k]` ; `G` → `chantier[k]` ; `mC` → `cible` ;
`use` → `usage` ; `imp` → `empreinte` ; `Qm` → `Qm[k]` ; `ne0` → `ne` ; `pref` → `org.attrait` ; `coeur` →
`org.etat.coeur` (et `tissu[i] = 1`) ; `phi`, `m`, `vol`, `sat`, `front`, `score`, `bdir`, `dirige`, `dir`, `tFeu`, `D`,
`Q` gardent leur nom. Le bruit et les blocs ne sont plus des caches : `bruitPointe(i, graine)` et `blocDe(monde, i, taille)`.

Compteurs : `aExt` → `cumul.extrait` ; `aBrule` → `cumul.entretien` (+ `cumul.pompe`) ; `aPerte` → `cumul.pertes` +
`cumul.faim` ; `aRecycle` (version de travail) → `cumul.recycle` ; `aCoeur` → `cumul.coeur` (et le trésor) ; `livre` →
`etat.prelevement[k]` ; `tips`, `tipsX` → `etat.pointes`, `etat.exploratrices` ; `its` → `etat.iterations` ; `born`,
`dead` → `etat.nees`, `etat.mortes`. Plus de `aRogne` ni de pertes à la coupe : la matière est comptée exactement.

Paramètres (même valeur sauf la pompe) : `cap` → `capacite[k]`, `capV` → `capaciteVeine[k]`, `K` → `demiSaturation[k]`,
`u0` → `entretien[k]`, `u1` → `entretienVeine[k]`, `ext` → `absorption`, `tauUp` → `tauMonte`, `tauDown` → `tauDescend`,
`tauImp` → `tauMarquage`, `kImp` → `kEmpreinte`, `Dimp` → `Dempreinte`, `pI` (version de travail) → `pEmpreinte`,
`eM` → `composition[k]`, `m0` → `mNeuve`, `tauM` → `tauTissu`, `tauQ` → `tauFluxNet`, `use0` → `usage0`, `useH` →
`usageDemi`, `pV` → `pVeine`, `Dprot` → `Dprotege`, `DprotH` → `DprotegeDemi`, `mAlim` → `mNourrie`, `recycle` →
`recyclage`, `capR` → `capaciteReserve[k]`, `tauRin` → `tauRemplissage`, `tauRout` → `tauRestitution`, `sLow` → `sFaim`,
`gRate` → `gPointe`, `phiG` → `phiPointe`, `width0`, `width1` → `largeur0`, `largeur1`, `gX` → `gExploratrice`, `phiX` →
`phiExploratrice`, `blocX` → `bloc`, `sBloc` → `mucusBloquant`, `wFood` → `wNourriture`, `wSlime` → `wMucus`, `epoque` →
`epoqueBruit`, `periode` → `periodePouls`, `refract` → `refractaire`, `vOnde` → `vitesseOnde`, `aspire` → `aspiration`,
`mP0`, `mP1` → `mPompe0`, `mPompe1`, `gCoeur` → `prelevement[k]`, `phiC` → `phiCoeur[k]`, `pCoeur` → `modulationCoeur`,
`tol` → `tolerance`, `maxIt` → `iterationsMax` ; `D0`, `Dmin`, `Dmax`, `Qh`, `mu`, `tauOubli`, `kGaine`, `qGaine`,
`mMort`, `kFaim`, `wOdeur`, `wBruit`, `wInertie`, `coutPompe`, `coeurMobile`, `faimCoeur` gardent leur nom. Nouveaux :
`tresorMax[k]`, `perte[k]` (périssable), `poidsFlux[k]`, `tauRevenu`, `intentionsMax`, `porteeIntention`, `rayonCoupe`,
`wJeune`, `ageJeune` (version de travail, éteints), et les options des règles `richesseDetritus`, `effacementMucus`.
Paramètre du monde : `bruitLongueur` (consigne 7, 0 par défaut).

## Écarts au prototype, et pourquoi

1. **Pompe éteinte par défaut** (`pompe` = 0 ; le code de l'instantané a 0,25, son LISEZMOI dit 0) : consigne 4 (essai
   éteint). Elle est portée telle quelle et ne complique pas la matière comptée (sa part brûlée va à `cumul.pompe`). La
   parité est mesurée aux deux valeurs ; les chiffres du LISEZMOI de l'instantané (472 cellules à 360 s) sont ceux de 0,25.
2. **Forme de flux** : les stocks sont mis à jour par des transferts tirés des concentrations du solveur, puis
   φ = stock / C ; le prototype prend φ = solution (défaut de bilan de l'ordre de la tolérance, concentrations rognées).
3. **Capacité qui change → concentration qui suit** (épaississement, volume des veines, résorption, partage au bourgeon) :
   le stock mobile reste le même ; le prototype garde φ (il crée ou détruit un peu de matière).
4. **Mort seule ou coupe → détritus au sol** (`reserve`, richesse `richesseDetritus` = 1) au lieu d'une perte. Les
   détritus se voient en vert sombre sur les images ; ils ne comptent pas comme gisement pour les pointes ni pour `mNourrie`.
5. **Construction par chantiers** (un par nutriment, loi du minimum) : l'épaississement passe par le chantier et avance
   de min_k(chantier[k] / composition[k]) ; à un nutriment, même vitesse que le prototype. Un chantier devenu inutile
   retourne au stock mobile (le prototype garde `G`). Une cellule née garde le chantier hérité tant que ses voisines n'ont
   pas été notées (`front` = 2).
6. **Cœur → trésor** (consigne 3) : le prélèvement entre dans `org.etat.tresor[k]`, plafonné par `tresorMax[k]`, le
   trop-plein brûle (`cumul.gaspille`). Le prélèvement est borné à zéro par en bas (le prototype peut compter un
   prélèvement négatif).
7. **Front du pouls relu dans `tFeu`** à chaque tic (le prototype garde une liste) : même onde, rien de caché.
8. **Plusieurs organismes** : étapes en ordre tournant ; la cellule d'un autre organisme est un obstacle ; une cellule
   disputée va au premier servi.
9. **Ordre des sommes** différent (arêtes rangées chez leur cellule de départ, organismes, nutriments) : au bit près, les
   deux modèles divergent vite (dynamique chaotique) ; la parité se mesure donc aussi en moyenne sur plusieurs graines.

## Parité (cahier des charges, § 7)

Commandes : `node tools/parite.mjs /tmp/proto-corps` (graine 7, images `shots/parite-pompe0.png`,
`shots/parite-pompe0.25.png`) ; `node tools/parite.mjs --pompes 0 --graines 1,2,3,4,5,6,7,8` (moyennes) ;
`node tools/parite.mjs --coupe 200,53,42,57,38 --pompes 0` (même coupe dans les deux modèles, `shots/parite-coupe-pompe0.png`).

Moyennes sur 8 graines, à 600 s (prototype / portage) : pompe 0 — cellules 652 / 652, biomasse 365,4 / 366,5, extrait
5 140 / 5 135, grains reliés 7,9 / 7,9, veines épaisses 546 / 555 cellules, boucles 3,4 / 3,5 ; pompe 0,25 — cellules
704 / 698, biomasse 466,2 / 474,7, extrait 7 093 / 7 069, grains reliés 9,0 / 9,0, veines épaisses 682 / 683, boucles
2,9 / 2,0. Boucles moyennes de 300 à 600 s (31 instants × 8 graines) : 3,58 / 3,89 (pompe 0), 4,14 / 3,60 (pompe 0,25).
Même coupe à 200 s (graine 7, pompe 0) : grains reliés au cœur 1 → 2 (+80 s) → 3 (+130 s) → 4 (+180 s) dans les deux
modèles, livraison au cœur effondrée vers +50 s puis 0,59 / 0,51 à +180 s. Sur 20 graines, le cœur affamé remonte le
courant loin du centre dans 4 parties du prototype et 2 du portage. Les images montrent les mêmes troncs, deltas,
exploration clairsemée et boucles.

## Matière, déterminisme, performance

- Matière : écart relatif au plus 2,4e-14 par tic sur 600 s de partie de référence, 8e-16 sur 300 s à deux organismes
  et deux nutriments (le test exige 1e-9 à chaque tic).
- Déterminisme : empreintes identiques d'une partie à l'autre, instantané restauré (passé par JSON) qui continue à
  l'identique, rejeu du journal.
- Performance (`node tools/perf.mjs`, meilleur de 3 essais, machine partagée) : à un nutriment, 1,1 ms par tic à 2 000
  cellules, 2,8 ms à 5 000, 5,0 ms à 8 000, 5,8 ms à 10 000, 12,4 ms à 20 000 ; à deux nutriments, 1,8 ms à 2 000 et
  7,3 ms à 8 000 (moins du double). Le prototype fait 1,2 ms à 2 000 cellules et 3,7 ms à 8 000 sur la même scène.
  L'objectif (1 ms à 8 000, 3 ms à 20 000) n'est pas atteint. Où part le temps (profil `node --cpu-prof`, 8 000
  cellules) : gradient conjugué 34 % (14 itérations par tic à la tolérance 1e-4 ; 6,7 à 1e-3, celle de la version de
  travail du prototype, et 4,5 ms par tic), reste du transport 30 %, veines 26 % (trois racines et trois divisions par
  arête), tissu 4 %, pointes 2 %. Pistes : préconditionneur meilleur que Jacobi, produit matrice-vecteur par lignes
  (gather) plutôt que par arêtes (scatter), boucles fusionnées, veines adaptées un tic sur deux.
- Allocations dans un tic : les nombres des paramètres (objet dictionnaire) et la valeur de l'onde rendue par une
  fonction étaient mis en boîte à chaque cellule (12 à 23 ko par tic) ; il reste 0,2 ko par tic sur des chemins rares.

## Crochets pour la seconde passe

- **Intentions** : `org.attrait` (champ par organisme, lu par les pointes) ; `calculerAttrait(monde, org, cibles, n)`
  le calcule pour plusieurs cibles (distance géodésique, portée `porteeIntention`) ; `viserCellule` pour une seule.
  La commande `viser` de `scenes.js` est une commande de scène provisoire (le joueur scripté) : les commandes
  `appeler`, `rappeler` (numéros, `intentionsMax`, intention atteinte) se construisent par-dessus.
- **Coupe** : `couperSegment(monde, org, x0, y0, x1, y1, rayon, mucus)` et `mourirAuSol(monde, org, i, mucus)` (toute la
  matière au sol). La version de travail du prototype ne laisse plus de mucus sur une plaie : passer `mucus = 0`.
- **Trésor** : `depenser(monde, org, k, quantite)` (rend false sans rien débiter si le trésor ne suffit pas).
- **Bilans** : `org.etat.cumul` (extrait, entretien, pompe, faim, pertes, périssable, recyclé, construit, cœur, gaspillé,
  détritus, dépensé), cumulés depuis le début ; `monde.etat.gisements[numero]` (initial, reste, atteint, épuisé à tenir).
- **Événements** : seul `coeurDeplace` (cause `mort`) est publié ; les autres (gisement atteint ou épuisé, coupe…) restent.
- **Version de travail du prototype** (consigne 6) : ses règles nouvelles sont déjà là, éteintes ou à leur valeur de
  l'instantané : `pEmpreinte` (pI), `wJeune` et `ageJeune`, `cumul.recycle` (aRecycle), plus grosse empreinte par cellule.
  S'aligner sur elle, c'est surtout changer des valeurs par défaut : `tauMonte` 2, `tauDescend` 4, `pEmpreinte` 0,6,
  `Dempreinte` 150, `Dprotege` 25, `DprotegeDemi` 90, `phiExploratrice` 0,4, `bloc` 16, `wBruit` 1, `wInertie` 2,
  `wJeune` 3, `epoqueBruit` 1 200, `pompe` 0,15 (essai), `aspiration` 1, `tolerance` 1e-3 ; plus le mucus nul des plaies.
  Sa correction du résidu du solveur (rendu au stock mobile) n'a pas d'objet ici : la forme de flux compte déjà exactement.
  La consigne 1 (version finale dans `/mnt/project-files/plasmode-v2/prototype/morphologie/`) reste la référence.
- **Anisotropie** (consigne 7) : `bruitLongueur` est en place (tests, `tools/anisotropie.mjs`). Mesure (4 graines,
  600 s) : la part des directions locales des veines épaisses sur les axes et les diagonales passe de 0,62 à 0,57 avec
  b = 0,15 (0,52 avec b = 0,3 ; 0,33 sans direction préférée) : les diagonales restent dominantes, le bruit des longueurs
  seul ne suffit pas (la croissance par pointes, avec l'inertie, suit aussi les 8 directions de la maille).

## Ce qui reste (seconde passe)

Commandes du joueur (`appeler`, `rappeler`, `couper`, `regler`…) et leur validation, événements du sol et comptes rendus
(`bilan.js`), scènes à deux organismes et à deux nutriments (gisements éloignés), tests d'émergence (troncs, deltas,
boucles sous charge fluctuante, rétraction, reroutage), `docs/v2/modele.md`, outils de mesure (`tools/perf.mjs` existe
déjà en première version), alignement sur la version finale du prototype dès qu'elle paraît.
