# PLASMODE 2.0 : architecture

La v2 inverse l'architecture de la v1. Une **simulation logique** sur le processeur fait autorité : elle décide de tout ce qui compte dans une partie. Les agents sur la carte graphique ne sont plus que la **peau** : ils dessinent ce que la logique a décidé, et rien de ce qu'ils font n'y retourne.

Ce document dit où va chaque chose et quelles règles le code doit respecter. Les règles du corps (transport, veines, croissance) sont décrites dans `docs/v2/modele.md`.

## Les quatre couches

| Dossier | Rôle | Dépend de | Se teste |
|---|---|---|---|
| `src/logique/` | L'état du monde et ses règles : corps, veines, nutriments, squelette et structures, rivales, lieux ; à partir du premier lieu jouable, la trame qu'il publie à chaque tic. Aucun accès au navigateur. | rien | sous Node (`npm test`, arène) |
| `src/peau/` (et le pilote là où `docs/v2/peau.md` le placera, à la fusion de la peau) | Le rendu : agents GPU et veines dessinés depuis les trames. | la trame seule, par le lecteur de trame | sur une vraie carte graphique (`tools/banc.ps1`) |
| `src/interface/` | Les entrées (souris, doigts, clavier), la caméra, le bandeau, les feuilles, le carnet, les lentilles, les textes. | la trame seule, par le lecteur de trame | sous Node pour les gestes, les textes et l'observateur, au banc pour le reste |
| `src/jeu/` | La boucle principale, la partie, la sauvegarde, les modes. | les trois autres | sous Node pour la partie, au banc pour le reste |

`src/logique/` n'importe que `src/logique/`. À partir du premier lieu jouable (jalon 1), la frontière entre la logique et l'écran est une trame en lecture seule, publiée à chaque tic : aucun module de `src/interface/` ni de `src/peau/` n'importe `src/logique/` ou `src/jeu/`, hors du lecteur de trame (`src/interface/lecteur-trame.js`, qui n'importe que la disposition de la trame, `src/logique/trame-format.js`). C'est `src/jeu/` qui assemble les trois autres. Un test des imports (`tests/frontiere.test.mjs`) le vérifie. La trame, ces deux modules et ce test arrivent avec le jalon 1.

## La logique : un état, des fonctions

L'état d'une partie est un seul objet, `monde`, fait de tableaux typés et de données simples. Les règles sont des fonctions qui prennent `monde` et le modifient. Il n'y a ni classe à état caché, ni fermeture qui retient une valeur de jeu : tout ce qui compte est dans `monde`, donc tout se sauvegarde, se compare et se rejoue.

### La maille

- Une grille de `L × H` cellules, 8 voisines par cellule. Le bord de la grille est toujours un mur : aucune boucle ne teste les limites.
- Une cellule a au plus un propriétaire (`proprio[i]`, 0 = libre, 1 à 4 = organisme).
- Chaque cellule possède quatre arêtes : Est, Sud, Sud-Est, Sud-Ouest (`4·i + k`). Les quatre autres appartiennent aux voisines. Une arête n'existe qu'entre deux cellules du même organisme. Sa conductance `D` est la veine.
- Longueur d'une arête : 1 (droite) ou √2 (diagonale), multipliée, si le monde a un `bruitLongueur` b > 0, par un facteur f_e tiré une fois à la graine dans [1 − b, 1 + b] (tables `facteurLongueur`, `inverseLongueur`, `demiLongueur`, recalculées depuis la graine, jamais sauvegardées). Elle sert à la conductance (D / longueur), au volume et donc au coût des veines. b = 0 par défaut (et dans les tests de symétrie et de parité) : longueurs exactes ; 0,15 en jeu.
- Les distances qui contournent les murs se comptent en pas de chanfrein : pas_e = 5·f_e pour un pas droit, 7·f_e pour un pas en diagonale, lus en cellules par d/5 (`distances.js`). Elles servent à l'attrait d'un Appel (`intention.js`) et aux distances entre sites des structures (`structures/sites.js`, qui prend la distance euclidienne quand aucun mur ne coupe la ligne droite) ; la pénombre du premier lieu jouable s'y ajoute au jalon 1. À b = 0 les pas sont entiers et le calcul suit l'algorithme de Dial à 8 seaux ; sinon Dijkstra sur un tas indexé : chaque pas vaut 5 ou 7 fois le facteur de son arête, puis additions et comparaisons, avec un départage par indice, donc au bit près partout. Les murs bloquent, et un pas en diagonale est fermé si une de ses deux cellules de coin bloque. La conception fait bloquer aussi les cellules d'un autre organisme, sauf pour l'attrait d'un Appel, la pénombre et la cible d'une Morsure ; les deux usages d'aujourd'hui ne passent que les murs.
- L'odeur des gisements ne suit pas ces distances : elle est euclidienne et traverse les murs (`sol.js` ; voir l'odeur dans `docs/v2/modele.md`).

### Ce que porte une cellule

| Tableau | Type | Sens |
|---|---|---|
| `mur` | Uint8 | 1 : infranchissable |
| `reserve[k]`, `richesse[k]` | Float64 | gisement du nutriment `k` : quantité restante, concentration qu'il peut imposer |
| `proprio` | Uint8 | organisme propriétaire |
| `m` | Float64 | biomasse de la cellule, de 0 à 1 |
| `phi[k]` | Float64 | concentration du nutriment `k` dans la cellule |
| `tissu` | Uint8 | vocation de la cellule (0 : tissu ordinaire) |
| `D`, `Q` (4 par cellule) | Float64 | conductance et débit de chaque arête |

Les autres tableaux (usage, satisfaction, mucus, empreintes, notes des pointes, tableaux de travail du solveur) sont décrits dans `modele.md`.

### Les organismes

`monde.organismes[id]` porte ce qui n'est pas par cellule : la liste de ses cellules (ordre stable, sauvegardé), ses paramètres de croissance (issus de son génome), ses appels en cours, son pouls, ses structures reconnues, ses statistiques. Le joueur est un organisme comme les autres : une rivale suit exactement les mêmes règles avec d'autres gènes.

### Un tic

`avancer(monde)` fait avancer la partie d'un dixième de seconde, toujours dans le même ordre :

1. appliquer les commandes reçues (joueur, rivales) ;
2. faire évoluer le lieu (aléas, lumière, apports) ;
3. les étapes du corps, dans cet ordre : pouls, pointes, transport de chaque nutriment (avec les bilans locaux et l'épaississement), veines, tissu, croissance, morts (relevé, puis enterrement) ; puis, une fois par seconde (au dernier tic de chaque seconde), l'effacement du mucus, le déplacement des cœurs, le relevé des gisements, les intentions atteintes et les bilans des organismes. Les étapes de pouls à morts, et le déplacement des cœurs, traitent les organismes dans l'ordre que donne `ordre(monde)` : il tourne d'un cran à chaque tic, pour qu'aucun organisme ne soit toujours servi le premier (une cellule disputée va au premier servi). Le détail de chaque étape est dans `modele.md` ;
4. résoudre les contacts entre organismes ;
5. une fois par seconde : reconnaître les structures, mettre à jour les statistiques de la partie, laisser décider les rivales, vérifier les objectifs ;
6. publier les événements du tic.

### Commandes et événements

- Le joueur et les rivales n'écrivent jamais dans `monde`. Ils **soumettent des commandes** (`appeler`, `couper`, `vocation`, `regler`…), datées du tic où elles s'appliquent et gardées dans `monde.journal`. Une partie se rejoue à l'identique à partir de sa graine et de son journal.
- La logique ne parle à l'interface que par des **événements** (`monde.evenements`) : structure reconnue, gisement épuisé, contact, objectif atteint. Le carnet, le son et le HUD les consomment.

### La frontière (jalon 1)

- **Asynchrone dès le jalon 1.** À chaque tic, la logique publie une trame en lecture seule (`src/logique/trame.js`, disposition de `src/logique/trame-format.js`, décrite dans [trame.md](trame.md)) dans 3 ArrayBuffer en rotation. L'interface et la peau ne lisent que la trame, par le lecteur (`src/interface/lecteur-trame.js`), et la trame ne cache rien : tout ce que l'écran montre y est. Au J1, la logique tourne sur le fil principal sans rien lire du navigateur ; le Worker vient au plus tard au J3. Pas de mémoire partagée (GitHub Pages n'envoie pas COOP et COEP) : seulement des transferts.
- **Un seul passage.** `src/jeu/partie.js` est le seul module entre le jeu et la logique : il crée la partie (un lieu ou une scène), reçoit les commandes du joueur (`soumettreJoueur` : effet au prochain tic joué, inscrite au journal avec ce tic), joue les tics (`avancerPartie`), publie et prête les trames (`prendreTrame`, `rendreTrame`), et rend l'état de la partie, le journal et la sauvegarde. Les outils de mesure peuvent lire le monde par `mondeDe(partie)` ; ni `src/interface/` ni `src/peau/` ne l'importent.
- **Les tampons.** Au plus une trame est publiée et non prise. Chaque tic écrit sa trame dans un tampon libre (ni prêté au lecteur, ni porteur de la trame publiée non prise), ou à défaut dans celui de la trame publiée non prise, qui compte alors comme sautée ; ses événements partent en tête de la trame suivante. `prendreTrame` rend toujours la trame du dernier tic joué ; la simulation ne s'arrête jamais faute de tampon, et la peau interpole entre les deux dernières trames reçues.

### Tableaux de travail, instantanés, Worker

- `monde.travail` rassemble les tableaux de travail des règles (système du solveur, concentrations de fin de transport que lisent les veines, plus grosse veine de chaque cellule que lit le tissu…). Ils sont créés avec le monde et ne portent rien d'un tic à l'autre : ce qu'une étape y écrit est lu plus loin dans le même tic. Tout ce qui sert au tic suivant est un champ déclaré (`champ`, `champOrganisme`) ou une donnée simple de `monde.etat` ou `org.etat`.
- `instantane(monde)` rend donc tout l'état en données simples (nombres, textes, booléens, listes et objets, sans tableau typé : il passe tel quel par `JSON.stringify` et `JSON.parse`) et `restaurer(monde, s)` le remet : la partie continue à l'identique, au bit près. `restaurer` vérifie d'abord tout l'instantané (type, longueur et valeurs de chaque champ, listes des organismes) : s'il est faux, il lève une erreur claire et le monde n'a pas changé. (JSON écrit −0 comme 0, ce qui changerait l'empreinte : aucune des quatre scènes de `scenes.js` n'en garde, relevé toutes les 5 s pendant 150 s.)
- Rien de `src/logique/` ne touche au navigateur : la simulation peut tourner dans un Web Worker, qui reçoit les commandes et renvoie les événements et ce que la peau doit dessiner.

## Le déterminisme

Deux machines qui partent de la même graine et du même journal obtiennent le même état, au bit près. C'est ce qui permet les tests, les parties rejouées, la boîte du jour et l'équilibrage par parties automatiques.

Règles pour tout fichier de `src/logique/` (vérifiées par `npm run verifier`) :

- seulement `+ − × ÷`, `Math.sqrt`, `Math.abs`, `Math.min`, `Math.max`, `Math.floor`, `Math.ceil`, `Math.round`, `Math.trunc`, `Math.imul`, `Math.fround` ;
- jamais `Math.random`, `Date`, `performance.now`, ni `exp`, `pow`, `log`, `sin`, `cos`, `hypot`, `atan2`, ni l'opérateur `**` : leur dernier chiffre varie d'un navigateur à l'autre ;
- le hasard vient de `alea.js` (générateur à graine, bruit par cellule) ; une puissance non entière passe par `puissance()` ;
- aucune itération sur un `Map`, un `Set` ou les clés d'un objet dont l'ordre dépendrait de l'histoire de la partie ;
- aucune allocation dans un tic (les tableaux de travail sont créés avec le monde).
- un objet de l'état de la logique ne commence pas par des champs `x`, `y` entiers (décision 42 e du cahier du jalon 2). V8
  range les objets par forme cachée : l'ordre et le type de leurs premiers champs. Un objet de la logique qui commence
  comme les points de l'écran (`{ x, y }` entiers) partage leur forme, et le code de l'écran qui les lit voit alors
  plusieurs formes et alloue à chaque redessin (+192 octets par redessin constatés). Un tel objet met d'abord un autre
  champ (par exemple `deplacement { actif, x, y }` d'un cœur). `tests/formes-etat.test.mjs` garde la règle sur l'état
  vivant de parties du J2, et `tests/ecran-allocations.test.mjs` (l'allocation de l'écran) reste dans `npm test`.
  L'inverse vaut aussi (lot T2b-10) : un point gardé par l'écran s'écrit `new PointEcran()` (camera.js), pas `{ x: 0.5, y: 0.5 }`.
  Écrit au chargement d'un module, cet objet-là donnait sa forme au `depart` des lieux, et la cellule du cœur devenait un nombre
  à virgule : 1,2 Mo alloués en 5 000 tics et une désoptimisation au tic 2 800 (`tests/perf-j2`, `tests/tic`).

`empreinte()` (dans `alea.js`) résume un état en un entier : deux parties identiques ont la même empreinte à chaque tic.

## Rien ne se crée

La matière est comptée. Pour chaque nutriment, la somme « sol (gisements et détritus) + stocks du corps (stock mobile, réserves, chantiers) + matière des tissus + trésors + ce qui a été brûlé − ce que le lieu a apporté » reste constante pendant toute la partie. Ne brûlent que l'entretien, le prix du pouls, la part non recyclée d'un tissu qui se résorbe ou meurt, l'autodigestion, le périssable, le trop-plein du trésor et ses dépenses (la liste et les transferts sont dans `modele.md`). Un test le vérifie à chaque tic de parties entières ; une règle qui crée ou perd de la matière est un bogue.

## Le budget du tic complet (J2-43)

Mesuré par le lot L sur les lieux 2 à 4 joués par le Scripté (graine 1, `tools/perf.mjs --lieu <lieu> --automate
scripte`, `tools/alloc.mjs --lieu`, `tools/desopt.mjs --lieu`), au conteneur, **sous charge**, hors fenêtre P12 : (a) moyenne
0,30 à 0,47 ms, pire 6,0 à 7,6 ms, tous les tics sous 2 000 cellules ; (b) 3,1 à 6,0 Mo alloués sur 5 000 tics après 2 000
de chauffe, pour un seuil de 60 à 85 ko, et 13 à 53 désoptimisations après le tic 1 000. Détail, allocateurs et (e), le
coût d'une partie contre la table du § 2.1 : `docs/v2/j2/batteries.md`, nuit 2.

## Les tests

| Niveau | Outil | Ce qu'il prouve |
|---|---|---|
| Règles | `npm test` (Node, sans dépendance) | solveur exact, matière conservée, déterminisme, chaque règle du modèle |
| Émergence | `npm test` + `node tools/voir.mjs` | sur des cartes de référence, le corps forme bien des troncs, des deltas, des boucles ; les images se relisent dans `shots/` |
| Équilibrage | `node tools/arene.mjs` | parties automatiques (organismes scriptés ou rivales entre elles) : durées, vainqueurs, stratégies dominantes |
| Rendu et interface | `tools/banc.ps1` (Chrome sans fenêtre sur une vraie carte graphique) | le jeu démarre, la peau suit la logique, la cadence tient, les captures sont lisibles |

Un changement de règle s'accompagne de son test. On ne désactive jamais un test pour faire passer une vérification.

## Conventions

- Français partout (noms, commentaires, documents), sans accent dans les identifiants.
- Modules ES natifs, aucune dépendance, aucun outil de compilation.
- Un fichier, une responsabilité ; les boucles chaudes restent compactes, le reste se lit.
- Les unités de la logique : la cellule (longueur), la seconde (temps, 10 tics), l'unité de matière (ce que contient une unité de biomasse d'un nutriment est fixé par les gènes).
