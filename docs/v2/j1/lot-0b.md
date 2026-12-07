# Jalon 1, lot 0b « règles du lieu » : rapport

Branche `j1-corps`, à partir de `d0171ce` (fin du lot 0a). Cahier du jalon 1, § 7.4 : tâches 3, 4, 6, 7 et 10 dans cet
ordre, puis le reste de la tâche 9, la fusion de la correction d'allocation que le cahier place avant la tâche 12, les
tâches 11, 12 et 13, et les restes du contrôle des structures. Chaque test d'une règle nouvelle a été écrit avant son
code et vu échouer, sauf deux qui fixent un comportement que le lot garde (le gisement épuisé, et l'essai de partie des
démentis, qui ne trouve aucune contradiction avant ni après la correction : section 2.11) ; un commit par tâche. Chaque chiffre de ce rapport sort d'une commande exécutée pendant le lot (section 9) ; ceux du lot 0a
sont cités de son rapport et le disent.

## 1. En bref

- Toutes les tâches du lot sont faites et commitées (section 2).
- Critères portés :
  - **J1-06 manqué** : A4 de 0,713 à 0,965 sur les graines 1 à 10 à 3 000 tics, pour 0,15 au plus (section 3) ; la
    décision revient au directeur ;
  - **J1-06b** : A8 baisse de 64,2 % avec le cap continu, mais la livraison au cœur de 360 à 420 s perd 46,8 % (5 % au
    plus) : selon la règle du critère, **la croix est acceptée**, le cap continu reste éteint, A8 devient un critère
    d'image (J1-20) ;
  - **J1-09 tenu** : le Fragment est annoncé 51 tics après chaque coupe, graines 1 à 5, et c'est le morceau de 130
    cellules après la coupe B ;
  - **J1-13b tenu en médiane et au meilleur essai**, à charge basse, en essais entrelacés contre `v2` (section 5.3) ;
    zéro allocation par passe exigée par l'essai, chauffe au démarrage.
- `npm test`, état final : **388 essais, 381 réussis, 6 échecs, 1 « à faire »** (section 6). `npm run verifier` est
  correct.
  - Quatre échecs sont des six de l'arbitrage du lot 0a (coupe de tronc contournée, exploration sans cible, famine des
    graines 1 à 5, trésor à deux nutriments). Les deux autres de ces six passent désormais : la coupe d'une boucle et
    l'allocation du tic.
  - **Deux échecs viennent du lot** : la tâche 6 applique deux règles du cahier (pointes servies par tic de naissance,
    morts en deux phases) qui font manquer deux essais d'avant le lot, le contact de deux organismes (graine 2) et le
    cordon (section 6.2, écart 1). Ils échouent tels quels : aucun seuil n'a bougé.
  - « npm test au vert », lu hors des six de l'arbitrage, **n'est donc pas tenu**.

## 2. Tâches, tests, commits, preuves

| Tâche | Commit | Tests écrits d'abord | Vus échouer avant le code |
|---|---|---|---|
| 3. Pénombre et taches floues | `391d5eb` | tests/penombre.test.mjs (6 essais) | à l'import, puis sous trois mutations : rayon 65, coins ignorés, prime sans révélation |
| 4. Jetons, Appel, remplacer, verrou | `51a6446` | tests/jetons.test.mjs (6 essais) ; commandes.test.mjs récrit pour les épingles | les 6, avant le code |
| 6. Ordre du tic, rotation, croissance et morts en deux phases | `dca19e5` | tests/ordre.test.mjs (10 essais) | sur `51a6446` |
| 7. A4, A8, cap continu | `a7664ab` | tests/troncons.test.mjs (4 essais) ; ordre.test.mjs (+5) | avant le code |
| 10. Notions fermées et refus | `c4b1dbc` | commandes.test.mjs (+3 essais ; regler récrit sans retirer de cas), monde.test.mjs, etat.test.mjs | avant le code |
| Fusion de la correction d'allocation | `163621c` | (aucun : fusion de v2-prerequis à `bf4918f`) | — |
| 9, reste. État déclaré complet, instantané | `092556e` | etat.test.mjs (+4 essais) | la scène de tous les champs : 43 champs ne changeaient pas sur une scène à deux organismes seulement |
| 11. Fragment (J1-09) | `f455753` | tests/fragment.test.mjs (2 essais) | après la coupe B, le Fragment annoncé était le morceau de 55 cellules qui porte le cœur |
| 12. Chauffe et zéro allocation (J1-13b) | `7b74fba` | structures-moteur.test.mjs (zéro octet après la 300e passe), tic.test.mjs (passe comprise, +1 essai) | 15 passes, 6 640 octets, après la 300e |
| 13. Sursis selon D5 | `4d11445`, correction `9302e80` | structures-suivi.test.mjs (+4 essais, et l'essai du sursis par type récrit) ; tic.test.mjs (partie graine 8) | une avancée devenait latente à la 5e passe, un tronc tranché restait visible ; `reprendre` désoptimisé au tic 2 200 |
| Restes du contrôle des structures | `925eb75`, `73e1f8d`, `2c6bfca` | structures-suivi.test.mjs (+1), structures-parties.test.mjs (+1 essai par graine, 7 à 9), structures.test.mjs (+1) | essai dessiné des démentis : 5 et 2 passes en contradiction avant la correction ; l'essai de partie et celui du gisement épuisé passent d'emblée |
| Rapport | (ce commit) | — | — |

### 2.1 Tâche 3 (`391d5eb`)

- **sol.js** : champ d'organisme `revele` (Uint8) ; `revelerAutour(monde, org, i)` au crochet de naissance : recherche
  bornée à 60 (12 cellules) depuis la cellule née, que seuls les murs arrêtent, diagonale fermée par un mur de coin ;
  Dial à b = 0, Dijkstra à tas indexé sinon, tableaux remis à zéro cellule touchée par cellule touchée.
  `monde.etat.gisementsReveles` (un bit par organisme) ; `gisementRevele { gisement, org }` publié une fois, aussi à la
  pose d'un gisement sur des cellules déjà révélées ; `tache(monde, numero, sortie)` pure.
- **pointes.js** : la prime wNourriture ne vaut que pour une voisine posée sur un gisement révélé à l'organisme et non vide.
- **Preuve** : la dynamique du corps ne change pas ; listes de cellules et biomasses identiques au bit près à la base
  après 1 500 tics (partie de référence et son joueur, graines 7 et 8, b = 0,15). Seuls s'ajoutent les `gisementRevele`.

### 2.2 Tâche 4 (`51a6446`)

- **intention.js** : épingles `{ n, x, y, type, t0 }` ; `org.etat.jetons`, chacun `{ etat, fin, x, y, type }` (0 libre,
  1 pris, 2 immobilisé, jamais au J1, 3 verrouillé) ; deux jetons à l'acte I.
  - Un Appel prend un jeton ; atteint aussitôt, le jeton reste libre au même tic.
  - Rappeler verrouille le jeton 60 tics ; rappeler tout annule aussi les cibles en attente.
  - Remplacer garde la cible sur le jeton verrouillé ; elle se pose à la fin du verrou (étape `jetons`, à chaque tic
    avant les commandes), son atteinte vérifiée à la pose.
- **commandes.js** : `appeler { typeAppel }` ('gisement' exige un gisement révélé), refus « aucun jeton » ;
  `remplacer { epingle, x, y }` ; `rappeler { epingle }` ou `{ tout }`. **parametres.js** : intentionsMax retiré
  (remplacé par les jetons, § 7.2 du cahier).

### 2.3 Tâche 6 (`dca19e5`)

- Ordre du tic : jetons, commandes, pouls, pointes, transport, veines, tissu, croissance, morts, enterrer, morceaux (une
  fois par seconde), cœurs, mucus, gisements et intentions (une fois par seconde), structures dues, passe des structures
  de l'organisme o aux tics ≡ 2o − 1 (mod 10), bilans.
- Rotation : le a-ième servi est `organismes[1 + (t + a) mod n]` ; aucun résultat n'en dépend (brûlé versé par numéro
  croissant, `verserBrule` ; annonces rangées par organisme, `rangerAnnonces` ; cœurs rassemblés par numéro).
- Croissance en deux phases : chaque pointe demande une cellule libre, la plus forte valeur min_k chantier_k / comp_k
  gagne, à égalité exacte la cellule reste vide ; une pointe qui perd remet son front à 0. Pointes servies quand
  (tic − ne0) ≡ 0 (mod 4), ne0 le tic de naissance.
- Morts en deux phases : les mourantes sont marquées d'abord, une voisine mourante ne reçoit rien ; une isolée verse au
  sol (richesse au moins richesseDetritus) et laisse du mucus 1. La plaie d'une coupe laisse du mucus 1, la matière va au
  sol.
- **Essais** : miroir (b = 0, bruit nul, solveur à 1e-12) symétrique à 1e-9, naissance disputée et partage d'une morte ;
  rotation inversée ou décalée : empreinte identique au bit près sur 600 s (deux organismes, b = 0,15).
- **Coût** (tools/perf.mjs entrelacé, `51a6446` contre `dca19e5`) : partie de référence, moyenne médiane 0,637 → 0,497 ms,
  p99 2,182 → 1,626, pire médiane 8,752 → 7,142 ; disque de 2 000 cellules 1,978 → 1,756 ms, pire 5,230 → 2,210.
- Deux essais d'avant le lot échouent depuis cette tâche : section 6.2.

### 2.4 Tâche 7 (`a7664ab`)

- **structures/troncons.js** : `couperTroncons` découpe chaque segment du squelette de L cellules (L ≥ longueurMin) en
  p = ⌊L/8⌋ tronçons de 8 à 15 cellules (moins de 8 : entier), gardés si leur D moyen ≥ Dmin ; `anisotropie` rend A4,
  A8 (angles quadruples et octuples des cordes, pondérés par la longueur) et le rapport axes/diagonales.
- **Cap continu** (pointes.js, croissance.js, corps.js ; interrupteur `capContinu`, 0 par défaut) : cap entier de norme
  256 et écart entier par cellule ; le cap tourne d'un quart vers la direction des meilleures voisines ; la pointe
  retient la voisine devant le cap qui garde l'écart au trait le plus petit ; plus d'inertie.
- **Outils** : tools/anisotropie.mjs réécrit (tronçons, A4, A8, axes/diagonales, `--cap`, `--images`) ;
  tools/convergence.mjs : `--graines a-b`, `--json`.
- **Coût** : monde.js déclare ses champs par `Object.defineProperty` (avec `monde[nom] = …`, ses 73 propriétés le
  faisaient passer en dictionnaire et le tic perdait 5 %) ; tools/perf.mjs --partie, 9 essais entrelacés : moyenne
  0,454 → 0,416 ms.
- Mesures et décision : section 3.

### 2.5 Tâche 10 (`c4b1dbc`)

- `monde.notions` (option `notions` de `creerMonde` et de `sceneReference` ; null : celles du J1) ; NOTIONS_J1 = appel,
  coupe, cran, curiosite, visee ; garde, phaseRelais, deplacerCoeur et les Appels « soin » et « route » fermés. Une
  commande d'une notion fermée : refus « notion fermée », avant tout autre refus, état intact.
- `soumettre` ne lève plus : une commande sans exécuteur ou sans type entre au journal et publie le refus « commande
  inconnue » (code 4) à son rang. Refus `{ commande, org, raison, code, epingle }` aux codes du § 3.6.
- `regler { parametre, valeur }` : cran kc ∈ {1, 2, 4} (pompe 0,15·kc, aspiration kc, modulationCoeur min(1 ; 0,5·kc)) ;
  curiosite 0, 1, 2 ; verrou de 300 tics par paramètre.
- **Coût** (temps processeur, 7 essais entrelacés, tics 1 000 à 6 000 de la partie de référence) : 0,539 → 0,504 ms.

### 2.6 Fusion de la correction d'allocation (`163621c`)

- `v2-prerequis` à `bf4918f` (commits `d960adb` et `bf4918f`, d'une autre branche, acceptés au contrôle) entre dans
  `j1-corps` avant la tâche 12, comme le cahier le prévoit. `calculer` est une méthode du calculateur de distances ; les
  essais du lot l'appellent par `calc.calculer`. Résultats du jeu inchangés : suite entière rejouée sur `a7664ab`, mêmes
  essais en échec, mêmes valeurs.

### 2.7 Tâche 9, reste (`092556e`)

- Aucun changement de src/ : les champs que nomme le cahier étaient déjà déclarés ; l'essai le prouve.
- etat.test.mjs : état déclaré du lot 0b (revele, intentions, jetons, ne0, capX/capY/ecart, cran, curiosite, garde,
  verrous, entretien1, débordements, masque des veines, pistes du suivi), à sa place et à sa taille ; hystérésis du masque
  vue sur six passes ; scène où chaque champ déclaré change au moins une fois en 2 000 tics, les exclus listés avec leur
  raison ; 22 instantanés aux 60 tics qui précèdent 1 200 et 1 800 tics, chacun repris pour 200 tics identiques (témoin :
  deux reprises abîmées de 1e-9 divergent).

### 2.8 Tâche 11 (`f455753`)

- Une composante du corps qui porte un élément de coeurs[] n'est pas un Fragment ; toutes les autres le sont, à partir de
  fragmentTaille cellules. Un corps sans aucun cœur garde l'ancienne lecture (sa plus grande composante tient lieu de
  corps).
- Scène `barre` (`sceneBarre`, § 2.2 du cahier).
- **Preuve (J1-09)** : coupes A (colonne 44) et B (colonne 22) au tic 100 par le journal, graines 1 à 5, 600 tics :
  Fragment annoncé au tic 151 sur chaque graine, empreinte = le morceau de 20 cellules (A) ou de 130 (B).
- **Coût** (6 000 tics de la partie de référence, temps processeur, 5 essais entrelacés contre `092556e`) : 0,520 →
  0,502 ms par tic.

### 2.9 Tâche 12 (`7b74fba`)

Détail : docs/v2/structures.md, § 10.3, « Lot 0b, tâche 12 ».

- La chauffe complète le monde dessiné et rode la passe 5 000 fois sur un petit monde fixe (boucle, pont, tissu à
  empreinte, avancée qui naît et meurt, branche en équerre dont l'éperon est élagué) ; corrections de la passe :
  visibilité des pistes lue une fois (`X.visibles`), moyennes de coordonnées par `X.quot`, annonces sans passes d'essai,
  événements écrits d'un tenant, branches rares sans court-circuit, `visee` entière.
- **Mesure de l'essai** (partie neuve, graine 7, 1 000 passes ; six exécutions, deux à la fois) : 897 des 899 passes sans
  événement à 0 octet (médiane 0), aucune passe non nulle après la 300e, 640 octets sur les 300 premières. L'essai exige
  désormais médiane nulle et zéro octet après la 300e passe.
- Aucune désoptimisation des structures après le tic 0 : partie de référence graine 7 (10 000 tics), croissance graine 5,
  partie graine 1, exploration graine 8 (avec un appel au tic 3 000).
- Tic seul, 5 000 tics après 2 000 de chauffe, passe comprise (`tools/alloc.mjs --structures`) : 69 672 octets pour 213
  événements, dont 86 des structures (partie graine 1) ; avant la tâche, 322 656 octets sur le code d'avant.
- Chauffe : 0,83 s en médiane (0,68 à 0,97 s, sept essais entrelacés) contre 0,27 s pour `v2` (`80bce8e`).

### 2.10 Tâche 13 (`4d11445`, correction `9302e80`)

- Sursis de 10 passes pour tous les types ; latente jusqu'à 25 passes (55 pour Pont et Charnière), puis finie ; fin
  immédiate d'une structure absente si une cellule de son empreinte est morte (`P_VIVANTES`) ou si une arête entre deux de
  ses cellules a été coupée depuis sa dernière observation ; toute fin datée de la dernière observation ; démentis gardés.
- **Essais** : tronc tranché (et son pont) hors de la liste à la passe suivante, fins datées ; diagonale fermée par un
  rival ; avancée absente 10 passes visible, latente à la 11e, finie à la 26e ; pont absent 55 passes latent, fini à la
  56e. Chacune des deux parties de la fin immédiate est nécessaire : sans les cellules, l'essai du tronc tranché échoue ;
  sans les arêtes, celui de la diagonale.
- **Correction `9302e80`** : la chauffe ne fait plus de reprise d'identité, et la première reprise d'une partie
  désoptimisait `reprendre` (partie graine 8, tic 2 200) ; compte et choix écrits sans branche ; tic.test.mjs joue la
  partie graine 8 et échouait avant. Balayage ensuite : aucune désoptimisation dans les fonctions de la passe (partie
  graines 1 à 12, exploration 1 à 5 et 7 à 9, deux organismes, deux nutriments, gélose, réseau, obstacle 7 à 9).

### 2.11 Restes du contrôle des structures (`925eb75`, `73e1f8d`, `2c6bfca`)

Détail : docs/v2/structures.md, § 10.3 « Lot 0b, restes du contrôle », § 10.4 et § 10.5.

- **Démentis par le nœud entier** (important) : `assembler` chaîne les cellules de chaque nœud (`ncTete`, `ncSuiv`) ;
  `etendre` fait valoir à une cellule de nœud le disque de son site, ses jonctions absorbées et ses segments internes.
  - Essai dessiné d'après la reproduction du contrôle : avant, 5 passes de contradiction (charnière en sursis) et 2
    (boucle en sursis) ; après, aucune.
  - Essai de partie demandé (obstacle, graines 7 à 9, 600 s) : aucune paire en contradiction, avant comme après ; le même
    critère trouve les 2 passes du contrôle sur `738c4e9`.
- **Allocations de mailles.js, tableau.js, analyse.js et suivi.js** : retirées par la tâche 12 (section 2.9).
- **Gisement épuisé** : il reste un site et son amas ne change pas (essai, structures.md § 2 et § 11, sans prétendre que
  le site est le grain du prototype).
- **Retours par vie, lecture stricte** (nom repris moins de 30 s après la sortie de la liste visible), graines 7 à 9,
  600 s :

  | scène | Troncs | Ponts | Charnières |
  |---|---|---|---|
  | obstacle | 0,04 | 0,22 | 0,22 |
  | partie de référence | 0,32 | 0,14 | 0,22 |

  Sur le code de la tâche 12 (`7b74fba`, même outil) : obstacle identique, partie 0,32, 0,19 et 0,22.
  tools/stabilite-structures.mjs ne gardait que les événements des tics multiples de 10 et ne voyait plus aucune annonce
  depuis la tâche 6 (passe aux tics ≡ 1) : corrigé.
- **Coût** : section 5.3.

## 3. A4, A8 et le cap continu (J1-06, J1-06b)

**J1-06** (`node tools/anisotropie.mjs --scene reference --b 0.15 --graines 1-10 --duree 3000`, règle retenue, cap 0 ;
rejoué sur l'état final, mêmes valeurs qu'à la tâche 7) :

| graine | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| A4 | 0,867 | 0,819 | 0,802 | 0,899 | 0,943 | 0,713 | 0,852 | 0,965 | 0,798 | 0,748 |
| A8 | 0,687 | 0,576 | 0,434 | 0,651 | 0,785 | 0,731 | 0,593 | 0,866 | 0,596 | 0,472 |
| tronçons | 8 | 7 | 8 | 9 | 8 | 9 | 9 | 7 | 9 | 10 |

- A4 moyen 0,841, A8 moyen 0,639, rapport axes/diagonales moyen 0,06 : à 300 s, les troncs de la partie de référence
  suivent les diagonales. **J1-06 manqué.**
- Le cap continu ne le tient pas non plus (A4 de 0,559 à 0,787). À 6 000 tics, A4 va de 0,066 à 0,428 (3 graines sur 10
  sous 0,15).
- Une partie de 3 000 tics n'a que 7 à 10 tronçons : un réseau sans direction préférée de 8 tronçons égaux donne A4 =
  0,316 en moyenne, et les 10 graines sous 0,15 avec une probabilité de 9·10⁻⁹ (tirage de 200 000 réseaux). Le seuil ne
  peut pas être tenu à cette taille, quelle que soit la règle. Le cahier fait échouer le jalon quand A4 dépasse 0,15 :
  **la décision revient au directeur.**

**J1-06b** (graines 1 à 20 appariées, cap 0 contre cap 1 ; modele.md § 3.2) :

| grandeur | cap 0 | cap 1 | écart | seuil |
|---|---|---|---|---|
| A8 moyen (anisotropie.mjs, 3 000 tics) | 0,664 [0,434 ; 0,900] | 0,238 [0,028 ; 0,551] | −64,2 % | baisse d'au moins 30 % : tenu |
| A4 moyen | 0,812 | 0,698 | | |
| cordon : une seule veine (convergence.mjs) | 91 s | 91 s | 0 % | 5 % : tenu |
| cordon encore : largeur à 60 s | 5 | 5 cellules | 0 % | tenu |
| famine : moitié perdue | 162,2 s | 159,6 s | −1,6 % | tenu |
| livraison au cœur de 360 à 420 s | 2,210 S/s | 1,176 S/s | **−46,8 %** | **hors des 5 %** |

Le cordon n'explore pas et ne voit pas la règle des pointes ; dans la partie, les pointes au cap tournent d'un quart par
note vers l'attrait et le suivent moins vite, et le réseau touche moins de gisements à 360 s (graines 1 à 10 : 9,00
gisements touchés en moyenne contre 7,30). **Décision : la croix est acceptée, le cap continu reste éteint** ;
l'interrupteur reste dans le code avec ses essais ; A8 devient un critère d'image (J1-20). Écrite dans modele.md, § 3.2.

## 4. Changements d'API

Exports ajoutés ou changés de src/logique (diff des déclarations `export` entre `d0171ce` et l'état final) :

- **sol.js** : `revelerAutour(monde, org, i)` (révèle à `org` les cellules à distance ≤ 60 de i, publie les
  `gisementRevele` ; ne rend rien) ; `gisementRevele(monde, numero, org)` → booléen ; `tache(monde, numero, sortie = {})`
  → `sortie` rempli de `{ cx, cy, rayon, classe }` ; `RAYON_REVELATION = 60`.
- **intention.js** :
  - `appelerEpingle(monde, org, x, y, type)` → numéro de l'épingle, ou −1 sans jeton libre (rien ne change) ;
  - `leverEpingle(monde, org, n)` → false si l'épingle n'existe pas ; `leverTout(monde, org)` ;
  - `remplacerEpingle(monde, org, n, x, y)` → false si l'épingle n'existe pas, true sinon ;
  - `finirVerrous(monde)` (étape `jetons`) ; `jetonDans(org, etat)` → indice du premier jeton dans cet état, −1 sinon ;
    `rangEpingle(org, n)` → rang, −1 sinon ; `typeDeCible(monde, org, x, y)` → 1 (gisement révélé) ou 2 (étendue) ;
    `nouveauJeton()` → `{ etat: LIBRE, fin: -1, x: -1, y: -1, type: 0 }` ;
  - constantes `JETONS_ACTE_I = 2`, `LIBRE = 0, PRIS = 1, IMMOBILISE = 2, VERROUILLE = 3`, `TYPE_GISEMENT = 1,
    TYPE_ETENDUE = 2`, `VERROU_JETON = 60` ;
  - retirés : `poserIntention`, `rappelerIntention`, `rappelerIntentions`, `limiterIntentions`.
- **commandes.js** : `notionOuverte(monde, notion)` → booléen ; `NOTIONS_J1`, `RAISONS`, `COMMANDES` (appeler 1,
  remplacer 2, rappeler 3, couper 4, regler 5, deplacerCoeur 6) ; commandes `appeler { org, x, y, typeAppel? }`,
  `remplacer { org, epingle, x, y }`, `rappeler { org, epingle }` ou `{ org, tout }`, `regler { org, parametre, valeur }` ;
  refus `{ commande, org, raison, code, epingle }`.
- **parametres.js** : `appliquerReglage(P, parametre, valeur, entretien1)` ; `REGLAGES`, `REGLE_PAR`,
  `VERROU_REGLAGE = 300` ; `REGLABLES` devient `BORNES` ; `refusReglage` et intentionsMax retirés ; paramètre
  `capContinu` (0).
- **monde.js** : `creerMonde({ largeur, hauteur, graine = 1, nutriments = 1, dt = 0.1, bruitLongueur = 0, notions = null })`
  ; `rangerAnnonces(monde, e0)` ; `A_LA_DEMANDE`, `REFUS_COMMANDE_INCONNUE = 4` ; `soumettre` ne lève plus.
- **corps.js** : `verserBrule(monde)`. **coupe.js** : `couperSegment(monde, org, x0, y0, x1, y1, rayon = org.P.rayonCoupe,
  mucus = 1, tMax = Infinity)` (mucus 0 → 1 par défaut).
- **scenes.js** : `sceneBarre({ graine = 1, surcharges = {}, regles = {} } = {})` → `{ monde, org }` ;
  `sceneReference({ …, notions = null })` ; `sceneDeuxOrganismes({ …, bruitLongueur = 0 })`.
- **structures/troncons.js** : `creerTroncons(capacite)` → `{ n, deborde, seg, deb, fin, D }` ;
  `couperTroncons(squelette, sortie, { longueurMin = 0, Dmin = 0 } = {})` → n, le nombre de tronçons ;
  `anisotropie(squelette, troncons, sortie = {})` → `sortie` rempli de `{ n, longueur, A4, A8, axesDiagonales, c4, s4,
  c8, s8, axes, diagonales }`.
- **structures/installation.js** : `passeDuTic(monde)` (étape du tic : la passe de chaque organisme o dont c'est le tic,
  par numéro croissant). **structures/chauffe.js** : `chauffeFinie()` → booléen.
- **structures** (réglages et registre) : `finImmediate` (1 ; 0 rend la règle du prototype), sursis de 10 passes pour
  tous les types ; `sursisCourt` et `TYPES[].eclipses` retirés ; champ de piste `P_VIVANTES`.
- Internes (non exportés) : `etendre(X, z)` et `compacter(monde, X, org)` (suivi.js) ; tableaux de travail `ncTete`,
  `ncSuiv`, `etendus`, `visibles`, `quot` ; `siteFin` retiré.

## 5. Coûts

### 5.1 Le tic, avant et après le lot

`tools/perf.mjs` (corps seul, comme l'outil le fait par défaut), 5 essais de chaque, entrelacés, `d0171ce` contre l'état
final (`node <scratch>/entrelace.mjs --base <arbre de d0171ce> --mode partie|disque --essais 5`) ; médiane des essais et
pire des essais :

| scène | charge | version | moyenne (ms) | p99 | pire tic |
|---|---|---|---|---|---|
| partie de référence, graine 7, 6 000 tics | 1,11–1,18 | `d0171ce` | 0,505 (pire 0,574) | 1,616 (2,420) | 11,2 (28,3) |
| | | final | 0,402 (0,571) | 1,379 (2,070) | 6,63 (10,2) |
| — après le 1 000e tic | | `d0171ce` | 0,572 (0,647) | 1,632 (2,459) | 5,11 (28,3) |
| | | final | 0,449 (0,654) | 1,396 (2,089) | 6,02 (10,2) |
| disque de 2 000 cellules, 1 nutriment | 0,98–1,06 | `d0171ce` | 1,950 (2,251) | | 7,71 (18,5) |
| | | final | 1,894 (2,468) | | 2,95 (4,79) |

Les parties ne sont pas les mêmes : les règles de la tâche 6 changent le jeu (957 cellules à la fin de la partie sur
`d0171ce`, 1 024 sur l'état final ; disque : 1 896 et 1 926).

### 5.2 Par tâche

Mesures entrelacées de chaque commit contre le précédent (section 2) : tâche 6, partie 0,637 → 0,497 ms ; tâche 7,
0,454 → 0,416 ms ; tâche 10, 0,539 → 0,504 ms ; tâche 11, 0,520 → 0,502 ms. La chauffe des structures coûte 0,83 s au
chargement contre 0,27 s pour `v2`.

### 5.3 La passe des structures (J1-13b)

`node tools/cout-entrelace.mjs --base <arbre de 80bce8e> --scene maille|gelose --essais 7` puis `--scene jeu --essais 5` :
`v2` (`80bce8e`, sans les lots 0a et 0b) contre `73e1f8d` (code de la passe identique à l'état final). Médiane des
essais, entre parenthèses le meilleur essai, puis le pire des essais (structures.md, § 10.5) :

| scène | charge | version | moyenne (ms) | 99e centile | pire passe | ramassages par essai |
|---|---|---|---|---|---|---|
| graphe maillé, pas 5, 300 passes (9 845 cellules) | 0,27–0,56 | v2 | 3,96 (3,78) | 8,90 (6,76) | 11,2 (9,03) ; 13,3 | 1 à 3 |
| | | lot 0b | 3,76 (2,93) | 8,51 (5,73) | 9,20 (5,92) ; 12,0 | 0 |
| disque sur gélose, 2 225 cellules | 0,54–1,13 | v2 | 0,954 (0,881) | 1,89 (1,73) | 1,89 (1,73) ; 3,48 | 0 à 1 |
| | | lot 0b | 0,837 (0,793) | 1,54 (1,16) | 1,54 (1,16) ; 3,28 | 0 à 1 |
| partie de référence, graine 7, 600 s | 0,25–0,78 | v2 | 0,310 (0,292) | 0,724 (0,673) | 0,954 (0,864) ; 5,80 | 0 |
| | | lot 0b | 0,269 (0,253) | 0,584 (0,553) | 0,801 (0,785) ; 2,07 | 0 |

- Vers 2 000 cellules : moyenne ≤ 1,5 ms tenue (0,964 au pire des 7 essais) ; pire ≤ 5 ms tenu dans chacun des 7 essais
  (3,28 au plus).
- Graphe maillé : 99e centile ≤ 10 ms tenu en médiane, au meilleur essai et dans chacun des 7 essais (9,55 au plus) ;
  moyenne ≤ 4 ms tenue en médiane et au meilleur essai, 4 essais sur 7 sous 4 ms (les autres de 4,15 à 4,20), comme
  `v2` (4 sur 7, les autres de 4,38 à 4,50).
- Zéro allocation par passe : exigée par structures-moteur.test.mjs (section 2.9), qui passe dans la suite finale.
- À charge basse : la mesure du contrôle sous charge (99e centile de 8,6 à 12,3 ms, médiane 10,3) n'est pas refaite.

## 6. Les essais en échec à la fin du lot

### 6.1 Les six de l'arbitrage du lot 0a

Le lot n'a changé aucun de leurs seuils. Valeurs à la fin du lot 0a citées de son rapport (section 7.1) :

| essai | fin du lot 0a (rapport du lot 0a) | fin du lot 0b |
|---|---|---|
| coupe de tronc contournée | graine 1 : livraison/témoin 1,000 / 1,457 / 0,998 / 0,954, seuil 0,97 | **échoue** : graine 1, à 420 s, une veine doublée mais aucun pont (le cas de l'essai manque) ; graines 2, 4, 5 tenues ; graine 3 : 1,003 / 1,004 / 0,999 / 0,966 |
| coupe d'une boucle | graine 3, 510 s : 0,85 du témoin, seuil 0,9 | **passe** : boucle contournée sur les 5 graines (livraison de 0,991 à 1,001 du témoin), chaque pont échoue au critère |
| exploration sans cible | graine 2, 300 s : 57 cellules (prototype 76), couverture 0,0103 | **échoue** : graine 2, 300 s, 57 cellules et couverture 0,0103 (comme à la fin du lot 0a), intérieures 0,018, densité 0,093 |
| famine, graines 1 à 5 | graine 1 : lointain 0,397, proche 0,395 | **échoue** : graine 2, 0,425 contre 0,391 (aussi graines 4 et 5 ; moyennes 0,371 et 0,373) |
| allocation du tic | 17 160 octets pour 162 événements, seuil 16 384 | **passe** : 13 160 octets pour 127 événements (partie graine 1), 128 octets pour 3 (exploration graine 8) |
| trésor à deux nutriments | g1 10,41 et 346,74 (seuil 5,4 et 404,1) | **échoue** : g1 0,50 et 236,74 |

Famine sur 20 graines (l'essai « à faire » du lot 0a, mesure publiée) : moyennes 0,385 (lointain) et 0,383 (proche),
graines où le lointain dépasse le proche : 2, 4, 5, 8, 9, 13, 14, 16, 19 et 20 (lot 0a : 0,379 et 0,400, 7 graines).

### 6.2 Les deux nés de la tâche 6

| essai | valeur | seuil | cause, établie par mutation |
|---|---|---|---|
| deux organismes au contact (organismes.test.mjs), graines 1 à 5 | graine 2 : contact maximal 9 cellules (graines 1, 3, 4, 5 : 23, 16, 24, 41) | au moins 10 | le cœur de l'organisme 2 meurt au tic 271 : sa cellule, maigre (m de 0,105 à 0,109, née au tic 26 ou 44 selon le cas examiné), meurt 30 tics plus tard (m ≤ mMort = 0,08), sans faim du cœur qui le ferait migrer. Sur les graines 1 à 12, à `092556e` : graines 2, 6, 9, 11 et 12 sous 10. Avec l'ancienne règle des pointes (rang dans la liste) : 12 graines sur 12 au moins à 10, aucun cœur perdu avant 789 tics ; avec l'ancienne règle des morts, comme l'état final |
| le tissu inutile se résorbe (cordon, emergence.test.mjs) | graine 7 : une seule veine à 91 s, largeur 3,667, 177 cellules | 90 s et 3,5 au plus | morts en deux phases : avec l'ancienne règle des morts (cascade), 81 s et 3,333 ; le décalage de ne0 aux cellules semées n'y change rien (aucune pointe servie) |

Ni l'un ni l'autre n'a été corrigé : les deux règles sont celles du cahier (tâche 6), et l'essai ne s'affaiblit pas.
Appliquer aux cellules semées le décalage du § 4.3 (ne0 = tic − (i mod 4)) ne corrige pas le contact (graines 3 et 6
sous 10 sur 12 graines). Le choix entre la règle et l'essai revient au directeur.

## 7. Écarts au cahier

1. **Deux essais d'avant le lot échouent sous les règles de la tâche 6** (section 6.2) : le « npm test au vert » du lot
   n'est pas tenu.
2. **Deux des six essais de l'arbitrage ont été touchés dans leur mise en place, pas dans leurs seuils.**
   - Coupe de tronc contournée et coupe d'une boucle (tâche 10) : `regler` ne règle plus rayonCoupe (cran et curiosite
     seuls) ; le rayon est posé dans les paramètres avant le tic de la coupe, comme la commande le faisait au début de ce
     tic.
   - Famine (tâche 6) : la distance se mesure depuis le cœur le plus proche (tous les éléments de coeurs[]) et non depuis
     le cœur de départ seul : graine 16, un corps coupé du cœur de départ à 331 s avait reçu un cœur provisoire, et ses
     583 cellules étaient hors d'atteinte (tiers lointain vide, survie NaN). Graines 1 à 5 : un seul cœur à 420 s sur
     chacune (mesuré), donc les valeurs de l'essai des graines 1 à 5 ne changent pas.
3. **Allocation avec la passe des structures** (nouvel essai de tic.test.mjs) : l'arbitrage 4 compte 100 octets par
   événement ; un événement des structures en coûte de 0,4 à 0,8 Kio (deux objets, leurs nombres en boîte, son nom), et
   l'essai compte 1 Kio par événement des structures, 100 octets par événement du corps : seuil 16 384 + 100 ×
   (événements du corps) + 1 024 × (événements des structures).
4. **L'essai de l'allocation du tic** (un des six) garde son seuil de 16 Ko : le lot n'y touche pas ; le seuil de
   l'arbitrage 4 (16 384 + 100 × événements) reste à poser par le correcteur du corps. Il passe tel quel.
5. **L'essai du sursis par type** (structures-suivi.test.mjs) est récrit pour D5 : il vérifiait les 4 passes des types
   « à éclipses », que D5 retire.
6. **sursisCourt et le drapeau eclipses du registre sont retirés ; le réglage finImmediate est ajouté** (1 par défaut,
   0 pour la parité avec le prototype).
7. **La fin immédiate ne vaut que pour une structure absente** (révision 3 : « fin immédiate d'une structure absente
   coupée ou morte ») : un tronc tranché dont un morceau reste assez long est apparié à ce morceau et continue sous son
   nom.
8. **Un gisement épuisé reste un site** (décision du directeur), écart avec le prototype, écrit dans structures.md.
9. **L'essai de la cellule disputée** (organismes.test.mjs) et **l'essai de la coupe** (mucus 1, matière au sol) sont
   récrits : la tâche 6 change ces règles.

## 8. Limites

- **J1-06 manqué** (section 3) ; décision au directeur.
- **Désoptimisations hors de la passe**, présentes aussi sans elle (corps seul), après le 1 000e tic : `enterrer`
  (exploration graine 7, tic 2 200), `coeursProvisoires` (deux organismes, tic 5 500 ; réseau, tic 4 600, avec
  `surGisement`).
- **Scène de croissance** : dans deux exécutions sur six, de 15 à 16 Kio de plus sur une vingtaine de passes pendant que
  le corps meurt, sans désoptimisation et sans que la fonction en cause soit trouvée.
- **Allocation des 300 premières passes** : 640 octets en tout (deux passes de la première centaine).
- **tools/alloc-structures.mjs reste bruité** (relevé à vide mal étalonné) ; la mesure de l'essai tranche.
- **Chauffe** : 0,83 s au chargement (0,27 s pour `v2`).
- **Tronc coupé en jeu** : dans la partie de référence (graines 7 à 9, coupe de 6 cellules au tic 3 000), le morceau du
  côté du cœur est apparié et le tronc reste visible 22 à 23 passes après la coupe.
- **La squelettisation ne lit pas les diagonales qu'un rival ferme** : un tronc dont une diagonale est fermée par un
  rival reste observé, et la fin immédiate, qui ne vaut que pour une structure absente, ne joue pas.
- **Retours des troncs dans la partie** : 0,32 par vie dans la lecture stricte (graines 7 à 9), au-dessus du 0,2 visé
  par le réglage du sursis ; déjà 0,32 sur le code de la tâche 12.
- **L'essai de partie des démentis ne peut pas échouer sur le code du lot** (aucune contradiction avant ni après la
  correction) ; l'essai dessiné garde le cas.
- **Coût mesuré à charge basse** (section 5.3).
- **tools/perf.mjs refuse `--structures`** : son analyse des options ne connaît pas l'option que son en-tête annonce ; le
  tic passe comprise n'a pas été mesuré avec cet outil (la passe l'est par tools/cout-entrelace.mjs). Hors du lot.
- **L'exigence du directeur du 07/12 (6 h 50)** — rejouer 30 fois sous charge l'essai qui exige zéro octet — revient au
  contradicteur ; le lot l'a joué six fois, deux à la fois, à la tâche 12, puis dans chaque suite entière.

## 9. Commandes

- `npm test` : `nice -n 10 node --test --test-reporter=tap <fichiers>`, les 43 fichiers de tests/ rangés par nom et
  partagés en trois groupes (rang ≡ 1, 2, 0 modulo 3) : 100 essais (99 réussis), 114 (113), 174 (169, et l'« à faire ») ;
  39 s, 53 s, 52 s. `npm run verifier`.
- Valeurs des essais de coupe : une copie de tests/coupe.test.mjs qui imprime les rapports au lieu de s'arrêter au
  premier échec. Cœurs à 420 s : partie de référence et son joueur, graines 1 à 5 et 16. Contact par graine : scène à
  deux organismes, 600 s. Allocation du tic : `node --expose-gc tools/alloc.mjs --scene partie|explo --graine 1|8
  --chauffe 2000 --tics 5000 --profil 0`.
- J1-06 : `node tools/anisotropie.mjs --scene reference --b 0.15 --graines 1-10 --duree 3000`.
- Coûts : section 5.
