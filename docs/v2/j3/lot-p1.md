# Lot P1 du J3 : les murs à l'écran (décisions 122, 123 et 124, § 0.24)

Branche `j3-murs`, partie de 39a6fc1, dans la copie `/home/user/plasmode-j3m` (décision 124). Ce lot n'a touché ni
`docs/v2/j3/taches.md`, ni `criteres.json`, ni `criteres.md`, ni `batteries/budget.md`, ni `src/logique`. Les lignes que
j'y aurais mises sont au § 9. Toutes les mesures de temps sont prises **sous charge** : machine de 4 cœurs partagés,
`nice -n 19`, au plus deux processus lourds à la fois.

En bref :

- **Les murs se dessinent** (122 a). La peau dessine les murs en rocher, comme la v1, depuis la trame seule. Le masque
  est un calcul pur, éprouvé sous Node : il égale, à la cellule près, le relevé des données de Premier contact, du
  Détour et du Dédale. Il est vide à l'Éveil et à La lampe.
- **On les voit** (122 b). J'ai pris et regardé dix captures au conteneur : cinq lieux, au tic 0 et en jeu au tic
  1 200. Le relevé à l'écran (le dessin avec et sans murs, cellule par cellule) ne laisse aucun écart hors du bord d'un
  mur, sauf quelques facettes sombres de la roche (§ 3.2).
- **La pioche ne passe plus sous la carte de fin** (122 c). La cause est trouvée : `lirePause` faisait lire au contrôle
  la trame d'avant le choix de carte. La correction tient en deux gardes ; une capture la montre.
- **La cible de Déplacer le cœur n'est plus invalide** (122 d). L'aimant ne garde que les cellules que le cœur atteint
  dans son corps. Par gestes, les graines 1 à 10 sont gagnées 10 fois sur 10, avec 0 « refus autres » ; la graine 9
  en avait 1.
- **123 (a)** : les essais de n1 et n2. Y3 et Y4 sont prises.
- **123 (c)** : f68eda0 est dans `EXCEPTIONS_TACHES`.
- **123 (d)** : la règle « mutation invalide » est vérifiée dans les 22 sondes. `mutations-p1.mjs` prend 18 mutations
  sur 18.
- `npm test` : seuls les essais de la dette nommée échouent (§ 9). `npm run verifier` et `npm run verifier-ecran`
  rendent le code 0.

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3-murs`, après 39a6fc1)

| Commit | Genre | Objet |
|---|---|---|
| dc4eccb | essais seuls, vus en échec | 122 (a) : murs-peau P1 (1) à (3) (le masque, sa pureté, l'appel) |
| 0f2b3a3 | code | 122 (a, b) : `src/peau/murs.js`, `SimPeau.setMurs`, la roche dans `COMPOSE_PEAU_FS`, `principal.js`, `releveMurs`, `tools/banc/murs-p1.mjs`, dix captures |
| b2821d7 | essais seuls, vus en échec | 122 (c) : ecran-j2, la pioche sous la carte de fin ; le texte de `lirePause` |
| 8a1096f | code | 122 (c) : `ecran-j2.js`, `principal.js` ; `tools/banc/dedale-l25.mjs` (`CAPTURES_DOSSIER`, pioche visible) ; une capture |
| af05795 | essai seul, vu en échec | 122 (d) : gestes-acte2, la cible dans la part du corps que le cœur atteint |
| 7171594 | code | 122 (d) : `selection.js` (`celluleCorpsAimantee(…, depuis)`), `controle.js` (`cibleCoeur`) |
| 79a848a | essais de garde | 123 (a) : politique-dedale (18) (n1) et (19) (n2) ; vus en échec sous Y3 et Y4 |
| e8640f7 | essais seuls, vus en échec | 123 (c) : verif-j3, f68eda0 dans la table ; 74 (a) refondu, sa forme d'avant citée |
| 4c1c0fb | code | 123 (c) : `tools/verif-j3.mjs`, `EXCEPTIONS_TACHES` |
| 5481372 | essai seul, vu en échec | 123 (d) : juger-mutation, « mutation invalide » dans toutes les sondes |
| 247d39f | outils | 123 (d) : les motifs de C2 (i2b), A1 et A2 (i3b), N1 (l25) suivent 122 (d) |
| e12ea21 | essai seul, vu en échec | fumée de `tools/sondes/mutations-p1.mjs` |
| f9a9ecf | outil | `tools/sondes/mutations-p1.mjs` |
| a603f17 | essai de garde | P1 (4) : masqueMurs ne prend que `PROPRIO_MUR` (après la survie de M2) |
| 33755aa | outil | mutations-p1 : M2 jouée aussi contre P1 (4) |

Le rapport vient ensuite dans son propre commit. Aucun run de CI n'a eu lieu.

### 1.2 Par point

**122 (a), les murs se dessinent.**

- **Le masque.** `src/peau/murs.js` exporte `masqueMurs(vue, sortie)`. Il lit le champ 3 de la trame (`proprio`) et
  rend 255 sur une cellule `PROPRIO_MUR` du dedans, 0 ailleurs. Une brèche n'est pas un mur dans la trame : elle reste
  ouverte. Le bord de la boîte ronde n'est pas dans le masque, car c'est le verre que la composition dessine déjà
  (`uDisque`). Il se reconnaît sans lire la logique : ce sont les murs reliés au bord de la maille par des murs, en
  quatre voisines. Ce critère est un Choix, porté au § 7.
- **La texture.** `SimPeau` (`src/sim.js`) crée une texture R8 de la maille, `this.murs`, filtrée en LINEAR. Le bord d'un
  mur passe ainsi à mi-chemin entre deux cellules. `setMurs(masque)` la remplit par `texSubImage2D`.
- **La composition.** `COMPOSE_PEAU_FS` (`src/render.js`) lit `uMur` au point logique `p`, celui du corps : les ondes
  courbent la maille. Elle y peint la roche de la v1 : `wallM = smoothstep(0.42, 0.58, …)`, les facettes, l'arête,
  l'éclat, la lueur de la traînée, et une ombre portée des murs hors du profil LITE. `drawPeau` lie la texture à l'unité
  5.
- **L'appel.** `principal.js` passe `murs: masqueMurs(vue, masque)` à `creerMoteur` au chargement du lieu, sur la trame
  du tic 0. `remplacer()` remet les murs à chaque reprise. Les murs ne changent pas en cours de partie (`trame.js`) ;
  ils ne sont donc jamais recalculés à chaque tic.
- **Les essais.** murs-peau P1 (1) : le masque égale le relevé des données (rectangles et anneaux, moins les brèches) à
  la cellule près, sur les cinq lieux. P1 (2) : la pureté (le bord de la maille, le dehors de la boîte, la trame
  inchangée, la sortie réécrite en entier, RangeError, le masque au tic 600 égal à celui du tic 0). P1 (3) : l'essai
  texte de l'appel. P1 (4) : ni le joueur ni un autre organisme ne sont au masque.

**122 (b), on le voit.** J'ai ajouté `tools/banc/murs-p1.mjs` et le crochet de banc `window.__v2.releveMurs(seuil)`.
Le crochet dessine la composition deux fois au même instant : avec les murs, puis avec une texture vide. Au centre
affiché de chaque cellule, il compte comme vu un écart de couleur supérieur à `seuil` (0,01 par défaut). Il range chaque
écart selon qu'il touche le bord d'un mur ou non. Les captures sont regardées au § 4 et les chiffres sont au § 3.2.

**122 (c), la carte de fin et la pioche.**

- **La cause.** Je l'ai trouvée en lisant le code. À la victoire, la pioche s'ouvre en pause. `seance.issue()` rend null
  tant qu'elle est ouverte (`page.js`), donc l'ordre du cahier du J2 (la pioche, puis la carte) tenait déjà. Mais le
  Scripté choisit sa carte dans `lirePause` (`decider()`), et `choisirCarte` republie la trame. Le contrôle lisait
  ensuite `controle.trame(vue)` avec la vue d'avant le choix. `fin()` montrait la carte dans la même image et mettait
  `enJeu` à faux : la trame republiée n'était plus jamais lue. Le contrôle gardait donc sa pioche, et `ecranJ2.image`
  la remontrait derrière la carte de fin.
- **Les deux gardes.** `lirePause` relit la trame après le choix (`{ decider(); prendre(); }`). `ecran-j2.js` ne montre
  la pioche que sans carte pleine (`montree === null`) ; `cacher()` la cache aussi.
- **Les essais.** ecran-j2 « décision 122 (c) » : la pioche est cachée sous la carte de fin du lieu et sous celle de
  l'acte, même si le contrôle la garde, au paysage comme au portrait. Un essai texte couvre `lirePause`.

**122 (d), la cible de Déplacer le cœur.**

- **La règle de la logique.** `celluleCorpsAimantee(vue, x, y, echelle, aimant, depuis)` ne garde que les cellules que
  le cœur en `depuis` atteint dans son corps. La règle est celle de la logique (`coeur.js`, `distanceDansCorps`) : huit
  voisines au joueur, et une diagonale fermée par un coin de mur ou d'un autre organisme, comme dans `distancesCorps`.
- **Le choix de l'aimant.** Une cellule sous le doigt hors d'atteinte cède à l'aimant, qui garde la plus proche des
  cellules valides. S'il n'y en a aucune, la cible tombe en refus « hors du corps ». `cibleCoeur` (`controle.js`) passe
  la cellule du cœur de la feuille (champ 15, ligne de son rang).
- **L'essai.** gestes-acte2 « décision 122 (d) » : un fragment détaché du corps et une cellule reliée seulement par une
  diagonale au coin d'un mur. L'essai passe par la fonction et par le geste au contrôle.

**123 (a).** politique-dedale (18) traite n1 : le morceau délié court laisse le point (33, 1) en avant du front. Avec un
jeton libre, le raccord part et (33, 1) attend ; avec trois jetons, le raccord part le premier. (19) traite n2 : les
cellules de l'écart sont posées à `PORTEE_APPEL`, et aucun raccord ne part ; une seule cellule à `PORTEE_APPEL − 5`
donne le raccord. Le couloir ne met aucune cellule à 55 cellules du corps, d'où ces distances posées à la main. Les
deux essais passent sur le code présent : ce sont des essais de garde, et chacun tombe sous sa mutation (§ 2).

**123 (c).** `EXCEPTIONS_TACHES` porte maintenant une troisième entrée :
`{ commit: 'f68eda0', regle: 'essais avant le code', raison: 'L2-5 : la sonde tools/sondes/divergence-l25.mjs commise avant son essai de fumée, venu avec c93b5ba', decision: '123 (c)' }`.
`verif-j3 --taches` ne relève plus f68eda0 et la range parmi les excusées, sous L2-5.

**123 (d).** juger-mutation « 123 (d) » vérifie quatre choses dans chaque `tools/sondes/mutations-*.mjs` :

1. La prise vient du jugement lu (`prise: j.prise, invalide: j.invalide`) et d'aucune autre ligne `prise:`.
2. Une mutation non prise, invalide comprise, rend un code non nul (`if (!l.prise) code = 1;`).
3. `--verifier` échoue si un motif manque ou si un texte muté ne se lit pas.
4. Sur le dépôt, `--verifier` trouve chaque motif une fois et lit chaque texte muté de chaque sonde, avec le code 0.

L'essai a tout de suite trouvé quatre motifs perdus par 7171594 (§ 5).

### 1.3 Essais vus en échec avant le code

| Essai | Sortie avant le code |
|---|---|
| murs-peau P1 (1), (2) | `Cannot find module '…/src/peau/murs.js'` |
| murs-peau P1 (3) | `principal.js importe masqueMurs` |
| ecran-j2 122 (c), écran | `fin-j2, paysage : la pioche cachée sous la carte de fin` |
| ecran-j2 122 (c), texte | `après decider (le Scripté choisit, la trame se republie), prendre() relit la trame` |
| gestes-acte2 122 (d) | `près du fragment : la cellule du corps la plus proche` : attendu 5459 (51, 52), rendu 5771 (51, 55), une cellule du fragment détaché |
| verif-j3 123 (c) | `la table porte f68eda0` ; et 74 (a) refondu : la liste des commits de la table |
| juger-mutation 123 (d) | `mutations-i2b.mjs : mutations invalides ou motifs perdus`, `[ 'C2 (motifs 0, compile false)' ]` |
| fumée mutations-p1 | le module n'existe pas (`Cannot find module`) |

Trois essais sont des essais de garde, justes sur le code présent : politique-dedale (18) et (19), et murs-peau P1 (4).
Chacun tombe sous sa mutation (§ 2).

## 2. Mutations (copie jetable, une à la fois, juge commun)

`nice -n 19 node tools/sondes/mutations-p1.mjs /home/user/p1-mutations --json`, dans une copie faite par
`git worktree add --detach` à 33755aa, puis retirée. Résultat : **18 prises sur 18**, code 0, en 26,5 s sous charge.

| Id | Mutation | Échecs | Essai qui la prend |
|---|---|---|---|
| M1 | le bord de la boîte compté comme mur intérieur | 2/2 | murs-peau P1 (1), (2) |
| M2 | les cellules d'un autre organisme comptées comme murs | 1/3 | P1 (4) ; elle survivait à (1) et (2) au premier passage, d'où P1 (4) |
| M3 | `creerMoteur` sans les murs | 1/1 | P1 (3) |
| M4 | `remplacer()` sans les murs de la partie reprise | 1/1 | P1 (3) |
| M5 | la composition lit les murs au point d'écran `w` | 1/1 | P1 (3) |
| M6 | `drawPeau` lie une autre texture à `uMur` | 1/1 | P1 (3) |
| M7 | la pioche remontrée sous une carte pleine | 1/2 | ecran-j2 122 (c) |
| M8 | `cacher()` laisse la pioche | 1/2 | ecran-j2 122 (c) |
| M9 | `lirePause` ne relit pas la trame après le choix | 1/2 | ecran-j2 122 (c), texte |
| M10 | `cibleCoeur` sans la cellule du cœur | 1/1 | gestes-acte2 122 (d) |
| M11 | les cellules atteintes passent les coins de mur | 1/1 | gestes-acte2 122 (d) |
| M12 | la cellule sous le doigt gardée même hors d'atteinte | 1/1 | gestes-acte2 122 (d) |
| Y3 | le raccord en queue (`push`) | 1/3 | politique-dedale (18) seul |
| Y4 | la garde de portée du raccord ôtée | 1/3 | politique-dedale (19) seul |
| X1 | f68eda0 sous une autre règle | 1/2 | verif-j3 123 (c) |
| X2 | l'entrée pour un autre commit | 2/2 | verif-j3 74 (a) et 123 (c) |
| Z1 | une sonde qui compte la prise sur les échecs | 1/1 | juger-mutation 123 (d) |
| Z2 | une sonde dont un motif ne se trouve plus | 1/1 | juger-mutation 123 (d) |

J'ai aussi rejoué les quatre motifs qui suivent 122 (d), dans la même copie, avec `--seules`. Les quatre sont prises :

- `mutations-i2b --seules=C2` : 3 échecs sur 18.
- `mutations-i3b --seules=A1,A2` : 3 sur 18 chacune.
- `mutations-l25 --seules=N1` : 1 sur 1.

Les 22 sondes passent `--verifier` avec le code 0 (juger-mutation 123 (d), 12,8 s sous charge pour le fichier
d'essais).

## 3. Mesures

### 3.1 Tableau

| Quoi | Valeur | Commande |
|---|---|---|
| Relevé des murs à l'écran, 5 lieux, tic 0 et tic 1 200, graine 1, 412 × 354 px (dpr 0,5) | voir § 3.2 ; 113 s pour les cinq lieux, sous charge, hors de toute mesure de coût | `CAPTURES_PREFIXE=paysage nice -n 19 node tools/conteneur.mjs tools/banc/murs-p1.mjs --largeur 823 --hauteur 707 --attente 3000 --requete "mute&touch&banc&lieu=contact&graine=1&automate=scripte&vitesse=0&dpr=0.5"` |
| Carte de fin du Dédale, graine 2 (Scripté, campagne) | fin au tic 5 820, « Objectif tenu », durée 9:42, pic 302 (les mêmes qu'à L2-5) ; `piocheVue` faux à la capture de la fin ; pas de pause relevée (le Scripté choisit dans la même image) ; 0 erreur de page ; 139 s sous charge | `CAPTURES_DOSSIER=docs/v2/j3/captures/p1 CAPTURES_PREFIXE=fin nice -n 19 node tools/conteneur.mjs tools/banc/dedale-l25.mjs --largeur 823 --hauteur 707 --attente 3000 --requete "mute&touch&banc&campagne=1&lieu=dedale&graine=2&automate=scripte&vitesse=0&dpr=0.5"` |
| Le Dédale par gestes, graines 1 à 10 | **10 sur 10** ; tics [5 760, 5 920, 6 320, 5 910, 6 170, 6 180, 5 970, 6 090, 6 210, 6 620] ; refus « notion fermée » 0 et **refus autres 0 sur chaque graine** ; directes 0 ; écarts d'ombre 0 ; 100 s sous charge | `nice -n 19 node tools/sondes/dedale-ecran-l24.mjs --graines 1-10 --json` |
| Graine 9 par gestes, avant et après 122 (d) | avant (lot-l2-5.md § 10, ligne 339) : gagnée au tic 6 270, refus autres 1 (`cible invalide` au tic 6 180) ; après : gagnée au tic 6 210, refus autres 0, `deplacerCoeur` 29 soumis, 29 joués | idem, ligne de la graine 9 |
| Les autres graines, avant et après | tics de victoire identiques sur les graines 1 à 8 et 10 (lot-l2-5.md, ligne 337) | idem |
| Mutations de P1 | 18 prises sur 18 ; 26,5 s sous charge | `nice -n 19 node tools/sondes/mutations-p1.mjs <copie> --json` |
| Les 21 sondes d'avant P1, `--verifier`, à 7171594 avant 247d39f | i2b C2, i3b A1 et A2, l25 N1 : motif trouvé 0 fois ; les 17 autres : code 0 | `for f in tools/sondes/mutations-*.mjs; do nice -n 19 node $f <dépôt> --verifier --json; done` (13 s sous charge) |
| `npm run verifier` | code 0 : 224 fichiers, syntaxe correcte ; 10,4 s sous charge | `nice -n 19 npm run verifier` |
| `npm run verifier-ecran` | code 0 ; le Dédale, graine 1 : gagnée au tic 5 760, refus 0 et 0 | `nice -n 19 npm run verifier-ecran` |

### 3.2 Le relevé à la cellule près

Le crochet `releveMurs(0,01)` donne, par lieu et par instant, les chiffres suivants. « murs » compte les cellules du
masque dans la toile. « vus » compte celles dont l'écart dépasse 1 %. « manques » compte les murs sans écart ; entre
parenthèses, ceux qui ne touchent pas le bord d'un mur. « en trop » compte les écarts hors d'un mur, avec la même
parenthèse.

| Lieu | Tic | Murs | Vus | Manques (dedans) | En trop (dedans) |
|---|---|---|---|---|---|
| Premier contact | 0 | 148 | 141 | 7 (0) | 5 (0) |
| Premier contact | 1 200 | 148 | 142 | 6 (1) | 5 (0) |
| Le détour | 0 | 308 | 308 | 0 (0) | 0 (0) |
| Le détour | 1 200 | 308 | 292 | 16 (14) | 0 (0) |
| Le dédale | 0 | 1 047 | 1 019 | 28 (3) | 29 (0) |
| Le dédale | 1 200 | 1 047 | 1 024 | 23 (3) | 36 (0) |
| L'Éveil | 0 et 1 200 | 0 | 0 | 0 | 0 |
| La lampe | 0 et 1 200 | 0 | 0 | 0 | 0 |

Aucun écart « en trop » n'est loin d'un mur : la roche ne déborde que d'une cellule, au bord filtré. La plupart des
manques sont au bord. Les manques du dedans (14 au Détour en jeu, par exemple (63, 53) à 0,0052) sont des facettes
sombres de la roche dont la couleur rejoint celle de la gélose à moins de 1 %. La capture du Détour en jeu montre ces
facettes : le bloc entier se lit pourtant comme un rocher (§ 4).

Le seuil de 1 % est un Choix, porté au § 7. À 3 %, le Dédale au tic 0 donne 203 manques au lieu de 28, dont 157 au
bord (`ana2.mjs`, script de travail ; je ne cite ce chiffre que pour justifier le seuil retenu).

## 4. Captures (regardées)

Toutes sont dans `docs/v2/j3/captures/p1/`, en 823 × 707 px CSS, dpr 0,5, graine 1 (graine 2 pour la fin).

| Fichier | Ce que j'y vois |
|---|---|
| paysage-1-contact-tic0.png | Un anneau de roche gris-bleu, à droite du disque, autour d'un gisement. La brèche est à gauche, vers le joueur (vers x 555 px, y 350 px de la capture). Le corps du joueur est à gauche. Le reste de la boîte est inchangé. |
| paysage-1-contact-jeu.png | Tic 1 200 : le corps jaune et Azur (bleu) se touchent au bord gauche de l'anneau. L'anneau est entier et sa brèche est ouverte ; Azur est venu par elle. |
| paysage-2-detour-tic0.png | Un bloc rectangulaire de roche à facettes, au centre de la boîte, entre le cœur (en haut) et les gisements du bas. |
| paysage-2-detour-jeu.png | Tic 1 200 : le corps a contourné le bloc par le haut, vers la droite. Les facettes sombres du centre du bloc sont celles des manques du dedans du § 3.2. |
| paysage-3-dedale-tic0.png | Les trois anneaux concentriques du Dédale, chacun avec sa brèche. Les deux murs radiaux (au-dessus et au-dessous du centre) relient les anneaux. Le cœur est au centre. Le contour est irrégulier : les ondes courbent la maille comme elles courbent le corps. |
| paysage-3-dedale-jeu.png | Tic 1 200 : le corps est sorti du premier anneau par sa brèche de droite (étiquette « Pont »). Les murs restent nets sous le corps et le long de lui. |
| paysage-4-eveil-tic0.png, paysage-4-eveil-jeu.png | Aucun mur intérieur ; seul le verre de la boîte. Le masque est vide (0 cellule au relevé). |
| paysage-5-lampe-tic0.png, paysage-5-lampe-jeu.png | Aucun mur intérieur ; seul le verre de la boîte. Le masque est vide. |
| fin-6-fin.png | La carte de fin du Dédale (« Objectif tenu », Acte II · Jour 13, [Rejouer] [Carnet]) sur le jeu assombri, où les anneaux se devinent. **Aucune carte de la pioche ne paraît derrière**, à comparer avec `docs/v2/j3/captures/l2-5/paysage-6-fin.png`, où « Choisis une règle » et ses quatre cartes se lisaient sous la carte. |

## 5. Écarts

- **7171594 a perdu quatre motifs de sondes plus anciennes.** Ce sont C2 de `mutations-i2b`, A1 et A2 de
  `mutations-i3b`, et N1 de `mutations-l25`. Ils citaient l'appel de `celluleCorpsAimantee` d'avant `depuis`. Entre
  7171594 et 247d39f, trois essais échouent à la suite complète : juger-mutation (4), la fumée de `mutations-i2b`
  (outils-diagnostic), et 123 (d) dès qu'il existe. Je l'ai vu par 123 (d) ; 247d39f fait suivre les motifs et cite
  leur forme d'avant. Les quatre mutations restent prises (§ 2). C'était déjà le cas de M10 à L2-5 (71d9d1d).
- **J'ai modifié des outils d'autres lots.**
  - `tools/banc/dedale-l25.mjs` gagne la variable `CAPTURES_DOSSIER` et le champ `piocheVue` de chaque capture. Sans
    variable, le dossier reste celui de L2-5.
  - Les trois sondes ci-dessus changent leurs motifs.
- **Trois essais de garde.** 123 (a) (18) et (19), et P1 (4), passent sur le code présent, puisque le code n'avait pas à
  changer. Ils sont montrés en échec sous leur mutation, pas avant un code.
- **122 (c) va un peu plus loin que la carte de fin.** La pioche est cachée sous toute carte pleine : titre, aide, page
  du carnet, fin d'un lieu, fin de l'acte. Le cahier dit « aucune des deux ne se devine sous l'autre » ; j'ai appliqué
  la même règle aux autres cartes pleines. C'est un Choix, porté au § 7.
- **Captures en plus.** J'ai aussi capturé l'Éveil et La lampe, pour montrer qu'elles ne changent pas.
- **Le seuil du relevé est passé de 3 % à 1 %**, entre mon premier essai au conteneur et les captures retenues (§ 3.2).

## 6. Non fait

- **Le coût des murs.** Le cahier le renvoie à B1 (122 b). Aucune mesure de coût n'a été prise.
- **122 (e)** : rien à faire, par décision. L'aide garde son défilement jusqu'à B1.
- **Le chemin d'un joueur humain en 122 (c)** n'est pas capturé. Seul le Scripté passe par `lirePause` avec `decider`.
  À la lecture du code, un joueur humain choisit par `controle.bouton('prendre')`, puis l'image suivante lit la trame
  avant `fin()`. Je ne l'ai pas mesuré.
- **L'identité au pixel de l'Éveil et de La lampe** par rapport à 39a6fc1 n'est pas mesurée : le rendu bouge avec le
  temps d'affichage. Ce que j'ai : le masque est vide (P1 (1), et 0 cellule au relevé). À la lecture du nuanceur, un
  masque nul rend `murM` = 0, donc la branche de la roche est sautée. L'ombre des murs `msh` vaut aussi 0, ce qui laisse
  le facteur d'ombre inchangé (x − 0 = x).
- **Les registres partagés** (décision 124) : leurs lignes sont au § 9.

## 7. Au directeur

1. **Choix, le bord de la boîte (122 a).**
   - *Constat.* Le masque reconnaît le verre comme les murs reliés au bord de la maille, en quatre voisines. Un mur
     intérieur qui toucherait le bord de la boîte serait pris pour le verre et ne serait pas dessiné en roche. Aucun
     des cinq lieux livrés n'en a : P1 (1) est exact à la cellule sur les cinq.
   - *Proposition.* Garder ce critère. Si un lieu futur colle un mur au verre, il faudra une donnée de trame (un code
     de propriétaire « mur intérieur ») plutôt qu'une lecture de la logique.
2. **Choix, le relevé (122 b).**
   - *Constat.* Le seuil est de 1 % d'écart de couleur au centre affiché de chaque cellule. Les écarts au bord d'un mur
     sont attendus : la texture est filtrée et le bord passe à mi-cellule, comme `wallM` dans la v1.
   - *Mesure.* Il reste 0 « en trop » loin d'un mur, et au plus 14 « manques » loin d'un mur, au Détour en jeu (des
     facettes sombres).
   - *Proposition.* Retenir ces deux comptes, « en trop dedans » = 0 et « manques dedans » faibles, comme lecture de
     « à la cellule près ».
3. **Choix, l'aspect de la roche.** C'est un portage de la roche de la v1 (facettes, arête, éclat, lueur de la traînée)
   avec une ombre portée. Je n'ai réglé ni la couleur ni le contraste. Quelques facettes sombres rejoignent la teinte
   de la gélose (§ 3.2). *Proposition* : un regard sur la planche à B1, en même temps que le coût.
4. **122 (c), la cause.** C'était le contrôle qui gardait la pioche, parce que le Scripté choisit dans `lirePause` et que
   la trame republiée n'était plus lue. L'ordre du cahier du J2 (la pioche, puis la carte) tenait déjà par
   `seance.issue()`.
   - *Choix* : la pioche est cachée sous toute carte pleine, pas seulement sous la carte de fin.
   - *Lu, pas mesuré* : si l'on ferme une page du carnet ouverte pendant la pioche, la pioche revient au redessin
     suivant de l'écran, au plus 0,25 s plus tard. La clé de redessin `cleNeuve[7]` vaut `floor(temps × 4)`.
5. **122 (d), une règle dupliquée.** La règle « atteinte dans le corps » est réécrite côté écran à partir de la trame :
   huit voisines au joueur, coin bloquant si `proprio > JOUEUR`. Elle double `ouverte` (`monde.js`) et
   `distancesDepuis` (`coeur.js`).
   - *Risque.* Si la logique change `ouverte`, par exemple pour le Sphincter, l'écran devra suivre.
   - *Proposition.* Un essai de parité écran / logique sur des parties réelles, au prochain lot qui touche `coeur.js`.
     Je ne l'ai pas écrit ici, car `src/logique` est hors de P1.
6. **verif-j3 --taches sur `j3-murs`** relève tous les commits de P1 « hors tâche », tant que la ligne du § 9 n'est pas
   versée à `taches.md`. C'est attendu par la décision 124. f68eda0 est désormais excusée (123 c).
7. **Graine 9.** Elle est gagnée au tic 6 210 au lieu de 6 270, avec 0 refus. Les décisions du Scripté ne sont pas
   touchées : P1 ne change ni la politique ni `src/logique`. Seul le geste de l'écran change, quand l'aimant attrapait
   une cellule invalide.

## 8. Limites

- Le relevé lit un pixel par cellule, à dpr 0,5 (412 × 354 px pour 124 × 124 cellules, environ 2,7 px par cellule). Une
  facette plus petite que la cellule peut tomber entre deux centres.
- Les captures et les relevés viennent de Chromium sans tête du conteneur, avec un rendu logiciel. Ni le PC ni le
  téléphone cible n'ont été regardés.
- La prise de M5 et M6 repose sur l'essai texte P1 (3), comme le cahier l'autorise (« un essai texte ou une
  mutation »). Aucun essai sous Node ne voit le pixel ; le relevé au conteneur est la preuve visuelle.
- `releveMurs` est un crochet de banc : rien du jeu ne le lit. Il redessine trois fois la composition.

## 9. Suite complète, vérificateur, registres

**`npm test`** (`nice -n 19 node --test "tests/**/*.test.mjs"`, à 33755aa) : voir le § 9.1.

**`npm run verifier`** : code 0, 224 fichiers, syntaxe correcte. **`npm run verifier-ecran`** : code 0.

**Ligne à verser à `docs/v2/j3/taches.md`** (J3-111), par le directeur, à la fusion de `j3-murs` :

```
| tâche | P1 | P1 : lot P1 (§ 0.24 ; décisions 122, 123 et 124) : 122 (a) les murs dessinés depuis la trame (src/peau/murs.js masqueMurs, SimPeau.setMurs, la roche de la v1 dans COMPOSE_PEAU_FS, principal.js au chargement et à la reprise) ; 122 (b) tools/banc/murs-p1.mjs, crochet releveMurs, dix captures regardées (docs/v2/j3/captures/p1/) ; 122 (c) la pioche jamais sous une carte pleine, lirePause relit la trame après le choix du Scripté, une capture ; 122 (d) la cible de Déplacer le cœur dans la part du corps que le cœur atteint ; 123 (a) politique-dedale (18), (19) ; 123 (c) f68eda0 dans EXCEPTIONS_TACHES ; 123 (d) « mutation invalide » vérifiée dans les 22 sondes ; tools/sondes/mutations-p1.mjs. Non fait : le coût (B1), 122 (e) (par décision) | agent du lot P1 | dc4eccb | 33755aa (essais seuls dc4eccb, vus en échec 3 sur 3 ; code 0f2b3a3 ; essais seuls b2821d7, vus en échec 2 sur 2 ; code 8a1096f ; essai seul af05795, vu en échec ; code 7171594 ; essais de garde 79a848a (123 a) ; essai seul e8640f7, vu en échec (et 74 (a) refondu, forme d'avant citée) ; code 4c1c0fb ; essai seul 5481372, vu en échec ; motifs 247d39f ; fumée e12ea21, vue en échec ; sonde f9a9ecf ; essai de garde a603f17 (P1 (4)) ; sonde 33755aa ; puis le commit du rapport ; aucun run de CI) | tools/sondes/mutations-p1.mjs dans une copie jetable (git worktree de 33755aa), une à la fois, juge commun : 18 sur 18 prises (M1 à M12, Y3, Y4, X1, X2, Z1, Z2 ; M2 survivait au premier passage, prise par P1 (4)) ; mutations-i2b C2, mutations-i3b A1 et A2, mutations-l25 N1 prises après leurs motifs suivis ; les 22 sondes --verifier code 0 | au directeur (Choix : le bord de la boîte, le seuil du relevé, l'aspect de la roche, la pioche sous toute carte pleine ; la règle « atteinte dans le corps » doublée à l'écran ; 7171594 a perdu quatre motifs, suivis à 247d39f ; dedale-ecran-l24 1 à 10 : 10 sur 10, refus autres 0 ; lot-p1.md § 7) | docs/v2/j3/lot-p1.md |
```

**Ligne de `docs/v2/j3/batteries/budget.md`.** Aucun run de CI pendant P1, donc 0 heure-cœur. À ajouter à la liste
« inchangé par … » du total : « P1 (aucun run de CI, 0 heure-cœur ; ses mesures au conteneur sont dans lot-p1.md
§ 3) ».

**`criteres.json` et `criteres.md`** : aucune ligne. P1 ne ferme ni ne change aucun critère. Ce lot répare un défaut du
J2 (les murs) et touche à J3-91 (Déplacer le cœur, 122 d) et J3-111 (123 c) sans en changer la définition.

### 9.1 Résultat de la suite complète

Commande : `nice -n 19 node --test "tests/**/*.test.mjs"` à 33755aa (le script `npm test` de `package.json`, lancé
sous nice), sortie dans un fichier. Code 1, 1 551 s sous charge (un second `node --test` d'un autre dossier tournait en
même temps sur la machine).

```
# tests 2209
# pass 2203
# fail 6
# cancelled 0
# skipped 0
```

Les six échecs sont les six dettes nommées, et seulement elles :

```
not ok 448 - émergence : une coupe de tronc est contournée s'il existe une boucle (…)
not ok 449 - émergence : la coupe d'une vraie boucle est contournée, celle d'un pont ne l'est pas, (…)
not ok 568 - émergence : l'exploration sans cible reste clairsemée, graine par graine comme le prototype (…)
not ok 570 - émergence : famine, à +180 s, le tiers lointain survit au plus comme le proche (…) (graines 1 à 5)
not ok 571 - émergence : famine, à +180 s, le tiers lointain survit au plus comme le proche (…) (graines 1 à 20)
not ok 2076 - trésor : à deux nutriments, (…) la base de non-régression prise à 05807ab (graines 1 à 3)
```

Aucun échec d'allocation intermittent (R2) n'est apparu, donc rien à rejouer seul. Un premier passage complet, plus tôt
dans le lot, avait donné un fichier de sortie coupé au test 662, sans résumé (code 1, 414 s) ; ses seuls `not ok` étaient
déjà 448, 449, 568, 570 et 571. Il est remplacé par celui-ci, complet.

**`node tools/verif-j3.mjs --taches`** (à 33755aa, code 1) : 15 violations « commit hors tâche », exactement les quinze
commits de P1 (dc4eccb à 33755aa), parce que la ligne de `taches.md` ci-dessus n'y est pas encore (décision 124 : je n'y
touche pas). Les trois excusées sont 09a7fe2, 7ece9fa et f68eda0 (la dernière par 123 (c)). Le commit du rapport s'y
ajoutera de même. La violation disparaît quand le directeur verse la ligne.
