# Contre-épreuve du lot P1 du J3 (les murs à l'écran ; décisions 122, 123 et 124, § 0.24)

**Tâche éprouvée.** Lot P1 (cahier du J3, § 0.24 : 122 a à d, 123 a, c, d ; 124 pour l'ordre et les registres), sur la
branche `j3-murs` partie de 39a6fc1. Rapport de l'auteur : `docs/v2/j3/lot-p1.md`. Commits, dans l'ordre
(`git log --reverse 39a6fc1..257769e`) : dc4eccb, 0f2b3a3, b2821d7, 8a1096f, af05795, 7171594, 79a848a, e8640f7,
4c1c0fb, 5481372, 247d39f, e12ea21, f9a9ecf, a603f17, 33755aa, 257769e. Les seize titres commencent par « v2 : ». Les
deux dernières lignes de chaque message sont les deux lignes demandées (16 sur 16, `git log --format=%B | grep | uniq -c`).
Le diff ne porte aucun autre identifiant de modèle ni aucun nom de personne ou d'appareil.
`git diff --name-only 39a6fc1..257769e` ne contient ni `docs/v2/j3/taches.md`, ni `criteres.json`, ni `criteres.md`, ni
`batteries/budget.md`, ni rien sous `src/logique/` (décision 124) : aucune règle ni donnée de lieu ne change.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de ce lot.

**Copies de travail** (`git worktree add --detach`, retirées à la fin par `git worktree remove --force`) :
- /tmp/contre-p1, à 257769e : la copie propre (suite complète, vérificateurs, bancs au conteneur, sondes, registres) ;
- /tmp/contre-p1-avant : chaque commit « essais d'abord », puis 7171594 et 39a6fc1 ;
- /tmp/contre-p1-mut, à 257769e : la copie jetable des mutations (`git status --short` vide après chaque passe).

Mes scripts et sorties restent au bloc-notes de la session. Toute durée est prise au conteneur, **sous charge** (4 cœurs
partagés, `nice -n 19`, au plus deux processus lourds à la fois ; `uptime` a donné jusqu'à 10,55 pendant `npm test`,
d'autres lots tournant sur la machine). Aucun verdict de temps.

**Verdict : tenu.** Chaque critère que l'auteur porte comme atteint est reproduit par ses commandes et par les miennes :
les murs se dessinent depuis la trame et suivent la logique (122 a, b), la pioche ne se voit plus sous la carte de fin
(122 c), la cible de Déplacer le cœur reste dans la part atteinte (122 d ; 10 sur 10 par gestes, 0 refus, et une parité
écran / logique sans écart sur 231 100 cellules), et les essais de 123 (a), (c), (d) mordent. Les 18 mutations de la sonde
sont prises, et mes trois mutations non équivalentes aussi. Il reste trois mineurs (§ 6), dont un chiffre du relevé de
122 (b) qui ne se reproduit pas exactement.

## 1. Ordre essai puis code

J'ai lu `git log --reverse --name-only 39a6fc1..257769e`. Chaque commit « essais d'abord » ne touche que `tests/`, et le
code vient dans le commit suivant. Ensuite, j'ai rejoué chaque essai au commit qui l'ajoute, sans son code
(`nice -n 19 node --test --test-name-pattern=… <fichier>`) :

| commit | essais | résultat sans le code |
|---|---|---|
| dc4eccb | murs-peau P1 (1) à (3) | 0 sur 3 (`Cannot find module …/src/peau/murs.js` ; (3) : « principal.js importe masqueMurs ») |
| b2821d7 | ecran-j2 « décision 122 (c) » ×2 | 0 sur 2 (« fin-j2, paysage : la pioche cachée sous la carte de fin » ; « prendre() relit la trame ») |
| af05795 | gestes-acte2 « décision 122 (d) » | 0 sur 1 (attendu 5459, obtenu 5771 : le même chiffre que le rapport) |
| e8640f7 | verif-j3 « 123 (c) » et 74 (a) refondu | 0 sur 1 chacun (« la table porte f68eda0 » ; la liste des trois commits) |
| 5481372 | juger-mutation « 123 (d) » | 0 sur 1 (« mutations-i2b.mjs : … 'C2 (motifs 0, compile false)' ») |
| e12ea21 | fumée de mutations-p1 | 0 sur 1 (code 1, la sonde n'existe pas) |

Les trois essais de garde (79a848a : politique-dedale (18), (19) ; a603f17 : P1 (4)) passent sur le code présent, comme
le rapport le dit. Ils échouent sous Y3, Y4 et M2 (§ 4).

Deux remarques, toutes deux écrites dans le rapport de l'auteur et que je confirme :
- À 7171594, deux essais existants sont rouges : `juger-mutation` « 120 (h) (4) » et la fumée de mutations-i2b
  (`node --test` à 7171594 : 0 sur 2). Le code de 122 (d) a déplacé le motif de C2 (et ceux de A1, A2, N1). Ils sont
  réparés par 247d39f, quatre commits plus loin, avec leur forme d'avant citée.
- L'essai de 123 (d) n'a été vu en échec que sur ce motif perdu. La règle elle-même (« mutation invalide », 120 h) était
  déjà en place depuis L2-5, et le nouvel essai la garde. Voir m3 (§ 6).

L'essai 74 (a) de verif-j3 est refondu de `assert.equal(X.length, 2, …)` en `deepEqual` sur la liste des commits. C'est
plus strict, et la forme d'avant est citée dans le commentaire. Aucun essai n'est sauté, affaibli, renommé ni retiré : le
diff des `tests/` ne retire qu'une ligne, celle-là.

## 2. Suite complète, vérificateurs, sondes

- **`npm test`** (`nice -n 19 npm test` à 257769e, sortie dans un fichier) : `# tests 2209`, `# pass 2203`,
  `# fail 6`, `# cancelled 0`, `# skipped 0`, code 1, 1 755 s sous charge. Les six échecs sont exactement les six dettes
  nommées : 448 (coupe de tronc contournée), 449 (vraie boucle), 568 (exploration clairsemée), 570 et 571 (famine du tiers
  lointain), 2076 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun échec d'allocation
  intermittent (R2), donc rien à rejouer seul. Ce sont les mêmes nombres que ceux de l'auteur à 33755aa (257769e n'ajoute
  que le rapport).
- **`nice -n 19 npm run verifier`** : code 0, « vérification : 224 fichiers, syntaxe correcte ».
- **`nice -n 19 npm run verifier-ecran`** : code 0, « dedale (graine 1, politique écran du lieu) : gagnée au tic
  5760 … refus {"notion":0,"autres":0} ».
- **Les 22 sondes `tools/sondes/mutations-*.mjs . --verifier`** : code 0 pour les 22.
- **`node tools/verif-j3.mjs --taches`** : code 1. Il y a 15 violations « commit hors tâche » (les 15 commits de P1 avant
  le rapport, faute de leur ligne dans taches.md, comme l'attend la décision 124) et 3 excusées : 09a7fe2, f68eda0 (sous
  « essais avant le code »), 7ece9fa. **J'ai aussi joué la ligne proposée au § 9 de lot-p1.md** : je l'ai ajoutée à
  taches.md dans la copie, j'ai relancé, puis j'ai rendu le fichier (`git checkout`). Les 15 violations de P1 disparaissent.
  Il en reste une seule : « contre-épreuve L2-5 … non tenu (renvoyé …) ». Elle vient de la base de `j3-murs`, qui n'a pas la
  seconde contre-épreuve de L2-5 (f8bbb5b, sur j3 et non ancêtre de j3-murs). Elle tombera à la fusion dans j3, et P1 n'y
  est pour rien.

## 3. Critères, rejoués

### 3.1 122 (a) : les murs se dessinent depuis la trame

`murs-peau` P1 (1) à (4) passent (4 sur 4, dans la suite). P1 (1) compare `masqueMurs` à un relevé tiré des seules données
des lieux (`murs.rectangles`, `murs.anneaux` et leurs brèches), sans passer par le code de la peau. Le résultat est exact à
la cellule sur les cinq lieux, et le masque est vide à l'Éveil et à La lampe. Les fonctions ne lisent que la trame : `vue.proprio`
pour le masque, `vue.coeurs` pour la cellule du cœur. Rien de `src/logique` n'est importé par `src/peau/murs.js` ni par
`selection.js` ou `controle.js`. L'appel est fait à deux endroits : dans `creerMoteur` (au chargement, sur la trame du tic 0)
et dans `remplacer` (à la reprise). Une page se recharge à chaque lieu (`recharger` → `location.reload()`), donc ce sont bien
« chaque chargement de lieu et chaque reprise ». La roche portée dans `COMPOSE_PEAU_FS` est la variante « boîte de Petri »
de la v1 (render.js, branche de `wallM`, l. 308 et suivantes), avec son ombre décalée de (7, 10).

### 3.2 122 (b) : on le voit, à la cellule près

J'ai lancé le banc de l'auteur avec un autre préfixe, pour ne pas écraser ses captures :
`CAPTURES_PREFIXE=contre nice -n 19 node tools/conteneur.mjs tools/banc/murs-p1.mjs --largeur 823 --hauteur 707 --attente 3000 --requete "mute&touch&banc&lieu=contact&graine=1&automate=scripte&vitesse=0&dpr=0.5"`.
Code 0 en 129 s sous charge, sans erreur de page. Je l'ai relancé une seconde fois sur le Dédale et le Détour, avec la liste
entière des cellules loin d'un mur. Format : tic, murs, vus, manques (loin d'un mur), en trop (loin d'un mur).

| lieu | auteur | ma passe 1 | ma passe 2 |
|---|---|---|---|
| contact, tic 0 | 148, 141, 7 (0), 5 (0) | 148, 141, 7 (0), 5 (0) | — |
| contact, tic 1200 | 148, 142, 6 (1), 5 (0) | 148, 142, 6 (1), 5 (0) | — |
| détour, tic 0 | 308, 308, 0, 0 | 308, 307, 1 (1), 0 | 308, 308, 0, 0 |
| détour, tic 1200 | 308, 292, 16 (14), 0 | 308, 294, 14 (14), 0 | 308, 294, 14 (14), 0 |
| dédale, tic 0 | 1047, 1019, 28 (3), 29 (0) | 1047, 1020, 27 (3), 29 (0) | 1047, 1020, 27 (3), 29 (0) |
| dédale, tic 1200 | 1047, 1024, 23 (3), 36 (0) | 1047, 1021, 26 (6), 33 (**2**) | 1047, 1020, 27 (6), 30 (**1**) |
| éveil, lampe (tic 0 et 1200) | 0 mur, 0 écart | 0 mur, 0 écart | — |

Les manques loin d'un mur ont tous un écart compris entre 0,0013 et 0,0092, juste sous le seuil de 1 % : ce sont les
facettes sombres de la roche, comme le dit l'auteur. Au Dédale en jeu, la cellule en trop loin d'un mur de ma passe 2 est
(74, 73), avec un écart de 0,0118. Elle est à 2,83 cellules du mur (72, 71), en bas à droite, ce qui est la direction de
l'ombre portée (7, 10). C'est donc l'ombre du mur, et non une roche posée hors d'un mur. Le contour des murs se lit et suit
la logique. En revanche, le chiffre « 0 en trop loin d'un mur sur les 10 relevés » ne se reproduit pas (m1).

**Captures regardées** : les cinq paires de l'auteur et deux des miennes (`paysage-1-contact-tic0`,
`paysage-2-detour-jeu`, `fin-6-fin`, ma capture du Dédale en jeu). On y voit l'anneau de Premier contact, le bloc du Détour
en éclats de verre, et les trois anneaux du Dédale avec leurs brèches et leurs deux traverses. Le verre de la boîte ne
change pas.

### 3.3 122 (c) : la carte de fin ne couvre plus la pioche

Les essais `ecran-j2` « décision 122 (c) » ×2 passent. J'ai rejoué le banc de l'auteur dans un dossier jetable :
`CAPTURES_DOSSIER=contre-captures CAPTURES_PREFIXE=fin nice -n 19 node tools/conteneur.mjs tools/banc/dedale-l25.mjs … --requete "mute&touch&banc&campagne=1&lieu=dedale&graine=2&automate=scripte&vitesse=0&dpr=0.5"`.
Code 0 en 166 s sous charge, sans erreur de page. J'obtiens huit captures, toutes avec `piocheVue` à false. La carte de fin
paraît au tic 5820, comme chez l'auteur (« Durée 9:42 », pic 302). Le dossier jetable a été effacé.

### 3.4 122 (d) : la cible de Déplacer le cœur

- `nice -n 19 node tools/sondes/dedale-ecran-l24.mjs --graines 1-10 --json`, à 257769e : 10 sur 10 gagnées, aux tics
  5760, 5920, 6320, 5910, 6170, 6180, 5970, 6090, 6210, 6620 (les mêmes que l'auteur). Refus « notion » 0, « autres » 0,
  0 commande directe, 0 écart d'ombre. 94 s sous charge.
- La graine 9 à 39a6fc1, avec la même commande : gagnée au tic 6270, « autres » 1. À 257769e : 6210, 0. Je reproduis les
  chiffres de l'auteur.
- **Ce que j'ajoute.** Les graines 11 à 20 à 257769e donnent 10 sur 10 gagnées, 0 refus et 0 commande directe, ce qui est
  au-dessus du seuil de 118 (b) (au moins 9 sur 10).
- **Ce que j'ajoute aussi : une parité écran / logique.** Mon script de bloc-notes joue le Dédale par le Scripté
  (`jouerScripte`, graines 1 à 10). Tous les 50 tics, il prend chaque cellule du joueur et compare deux réponses. La
  logique dit qu'elle est atteinte quand `distanceDansCorps(monde, org, c, cœur)` vaut au moins 0. L'écran dit qu'elle est
  valide quand `celluleCorpsAimantee(vue, x + ½, y + ½, 7, 0, depuis) === c`. Sur 1 317 échantillons et 231 100 cellules,
  j'obtiens **0 écart**.
- **Le contrôle du contrôle.** Le même script, sur une copie où l'écran ignore `depuis`, voit 2 145 écarts sur les graines 1 à 3 :
  il mord donc pour les parties détachées. En revanche, sous M11 (diagonales permises aux coins de mur), il ne voit rien :
  dans ces parties, le corps ne se relie jamais par une diagonale à travers un coin de mur. Ce cas reste gardé par l'essai
  de l'auteur, qui prend M11.

### 3.5 123 (a), (c), (d)

- `politique-dedale` (18) et (19) passent, et échouent sous Y3 et Y4 (§ 4).
- `verif-j3` « 123 (c) » passe. `verif-j3 --taches` range f68eda0 dans les excusées, sous « essais avant le code », tâche
  L2-5, décision 123 (c).
- `juger-mutation` « 123 (d) » passe, et les 22 sondes `--verifier` rendent toutes 0. J'ai rejoué sur la copie jetable les
  quatre mutations dont 247d39f a suivi les motifs : i2b C2 (3 échecs sur 18), i3b A1 et A2 (3 sur 18 chacune), l25 N1
  (1 sur 1). Les quatre sont prises, chaque sonde rend le code 0, et la copie est propre ensuite.

## 4. Mutations

**La sonde de l'auteur.** `nice -n 19 node tools/sondes/mutations-p1.mjs /tmp/contre-p1-mut` (juge commun) : 18 sur 18
prises (M1 à M12, Y3, Y4, X1, X2, Z1, Z2), code 0, 40 s sous charge. M2 est prise par P1 (4) (1 échec sur 3), Y3 et Y4 par
politique-dedale (18) et (19). M3 à M6 ne sont prises que par l'essai texte P1 (3), comme le rapport le dit dans ses limites.

**Mes mutations.** Mon script de bloc-notes en applique une à la fois sur la copie jetable, puis lance onze fichiers
d'essais (gestes-acte2, controle, controle-j2, feuilles-acte2, refus-acte2, automate-ecran-acte2, automate-ecran-sites,
portrait, ecran-j2, murs-peau, politique-dedale : 148 essais), puis rend le fichier.

| id | genre | mutation | résultat |
|---|---|---|---|
| K2 | ordre | controle.js : `hy * vue.W + hx` → `hx * vue.W + hy` (x et y du cœur échangés) | **prise**, 5 échecs (J3-100 graines 1 et 9, J3-91 ×2, 122 (d)) |
| K3 | oubli d'état | selection.js : `const g = ++atteinte.g` → `(atteinte.g \|\|= 1)` (les marques d'un appel restent à l'appel suivant) | **prise**, 2 échecs (J3-100 graine 9, J3-91 aimant 120 b) |
| K1c | signe | ecran-j2.js : `montree === null` → `montree !== null` | **prise**, 1 échec (122 (c)) |
| K1 | signe | selection.js : coins `> JOUEUR` → `>= JOUEUR` | survit (148 sur 148) ; **équivalente** : si un coin est au joueur, la cellule diagonale s'atteint par ce coin en deux pas orthogonaux, et l'ensemble atteint ne change pas |
| K1b | signe | murs.js : `if (y > 0) semer(i - W)` → `semer(i + W)` (le parcours du bord ne monte plus) | survit (148 sur 148) ; équivalente pour toute boîte ronde (tout le verre se rejoint en ligne horizontale depuis un bord gauche ou droit), mais pas en général : m2 |

## 5. Lecture du diff, ligne à ligne

- **Données des lieux et règles** : rien sous `src/logique/` ne change. Les choix nouveaux sont déclarés au directeur :
  le verre reconnu comme les murs reliés au bord, le seuil du relevé, l'aspect de la roche, la pioche cachée sous toute
  carte pleine. Aucun n'est une règle de jeu.
- **Lecture de l'état logique par l'écran** : aucune. `masqueMurs` lit `vue.proprio` (champ 3), `cibleCoeur` lit
  `vue.coeurs`, et le parcours de `atteintesDuCoeur` refait côté écran la règle de `coeur.js`/`monde.js` (`ouverte`). Ma
  parité du § 3.4 ne montre aucun écart.
- **Relevé inventé ou recopié** : non. Mes passes donnent des nombres voisins de ceux de l'auteur, mais pas identiques :
  le rendu des agents n'est pas déterministe. Si les nombres avaient été recopiés, ils seraient identiques. Les chiffres de
  122 (d) et de verifier-ecran sont, eux, identiques, et ceux-là sont déterministes.
- **Outils d'autres lots** : `tools/banc/dedale-l25.mjs` gagne `CAPTURES_DOSSIER` et `piocheVue`, et son dossier par défaut
  ne change pas. Trois sondes reçoivent leurs motifs suivis, avec la forme d'avant citée. Tout cela est déclaré.
- `releveMurs` (principal.js) n'est qu'un crochet de banc : il alloue, et il redessine trois fois. Rien du jeu ne le lit.
- `SimPeau.setMurs` passe l'alignement à 1 le temps de l'envoi puis le remet à 4. La texture est en R8 avec un filtre
  linéaire, ce qui met le bord d'un mur à mi-chemin entre deux cellules.

## 6. Défauts

Aucun défaut bloquant ni majeur.

- **m1 (mineur, 122 b, docs/v2/j3/lot-p1.md § 3 et § 7).** Le rapport écrit « 0 « en trop » loin d'un mur sur les 10
  relevés » comme un chiffre fixe. Mes deux passes au Dédale en jeu en donnent 2, puis 1, par exemple (74, 73) avec un écart
  de 0,0118, à 2,83 cellules du mur (72, 71), dans la direction de l'ombre portée. Les autres nombres varient aussi d'une
  passe à l'autre (détour, tic 0 : 0 ou 1 manque ; dédale, tic 1200 : 3 ou 6 manques loin d'un mur). Le relevé compte
  l'ombre comme « en trop », et le rendu des agents change d'une passe à l'autre. *Attendu* : l'une ou l'autre de ces
  formes :
  - le relevé sans l'ombre portée, c'est-à-dire la composition avec et sans la roche seule ;
  - ou la proposition au directeur écrite avec une tolérance (en trop loin d'un mur : au plus 2, toutes dans l'ombre),
    et avec le minimum et le maximum sur au moins deux passes.
- **m2 (mineur, tests/murs-peau.test.mjs).** Le parcours du bord dans `masqueMurs` n'est pas gardé dans ses quatre sens.
  Changer le pas montant en pas descendant (K1b) passe les 148 essais. Sur toute boîte ronde, c'est sans effet, mais un
  verre qui ne se rejoint qu'en montant resterait marqué « mur intérieur ». *Attendu* : un essai sur une trame fabriquée
  dont le verre a une poche qu'on ne rejoint que vers le haut (et de même pour les trois autres sens), à faire au lot qui
  rouvre `murs.js`. Ce n'est pas urgent, puisque tous les lieux livrés ont une boîte ronde.
- **m3 (mineur, ligne de registre proposée, lot-p1.md § 9).** La ligne dit « essai seul 5481372, vu en échec » sans
  préciser la cause. Cet essai n'a échoué que sur le motif de C2, perdu par le code de 7171594, et non sur la règle de
  123 (d), qui était déjà tenue. De plus, de 7171594 à 247d39f, deux essais existants étaient rouges (§ 1). Le corps du
  rapport le dit, mais pas la ligne. *Attendu* : à la fusion, la ligne versée écrit « vu en échec sur le motif de C2
  perdu à 7171594 ; juger-mutation (4) et la fumée d'i2b rouges de 7171594 à 247d39f ».

## 7. Au directeur

- Les propositions de l'auteur (lot-p1.md § 7) tiennent à la lecture. Ma parité écran / logique (§ 3.4) appuie celle d'un
  essai de parité au prochain lot qui touche `coeur.js`. Mon script le fait déjà sur le Dédale joué : 0 écart sur
  231 100 cellules, et il mord quand l'écran ignore le cœur.
- Pour le seuil du relevé de 122 (b), je propose de lire « à la cellule près » ainsi : aucune roche hors d'un mur, l'ombre
  portée exclue, et les facettes sombres sous 1 % tolérées. Voir m1.
- À la fusion de `j3-murs` dans j3, la violation qui reste à `verif-j3 --taches` (la contre-épreuve « renvoyé » de L2-5
  sans sa seconde) disparaît d'elle-même, puisque f8bbb5b est sur j3.
- Le coût des murs n'est pas mesuré, comme le prévoit le cahier (B1). Je n'ai pas mesuré non plus l'identité au pixel de
  l'Éveil et de La lampe par rapport à 39a6fc1. Je n'ai lu que le nuanceur : avec un masque vide, `msh` et `murM` valent 0.

## 8. Registres

Ligne de la contre-épreuve pour `docs/v2/j3/taches.md` (J3-111), à verser par le directeur à la fusion de `j3-murs`
(décision 124 : ce fichier n'est pas touché sur `j3-murs`) :

```
| contre-épreuve | P1 | P1 | agent des contre-épreuves (n'a écrit aucun commit de P1) | le commit « v2 : contre-épreuve, p1 » (celui de contre-p1.md, juste après 257769e, la tête de P1) | idem | ordre essai/code rejoué dans une copie jetable : dc4eccb 0 sur 3, b2821d7 0 sur 2, af05795 0 sur 1 (attendu 5459, obtenu 5771), e8640f7 0 sur 1 (et 74 (a) 0 sur 1), 5481372 0 sur 1 (sur le motif C2 perdu à 7171594 ; à 7171594, juger-mutation 120 (h) (4) et la fumée d'i2b 0 sur 2), e12ea21 0 sur 1 ; npm test à 257769e : 2 209 essais, 2 203 passent, 6 échecs = les six dettes nommées (448, 449, 568, 570, 571, 2076), 1 755 s sous charge ; verifier code 0 (224 fichiers) ; verifier-ecran code 0 (Dédale gagné au tic 5760) ; 22 sondes --verifier code 0 ; mutations-p1 sur une copie de 257769e : 18 sur 18 prises ; i2b C2, i3b A1 et A2, l25 N1 prises ; trois mutations à moi : ordre (x et y du cœur) prise, oubli d'état (marques gardées d'un appel à l'autre) prise, signe (pioche sous carte) prise ; deux signes équivalents survivent (coins >= JOUEUR ; parcours du bord sans pas montant, équivalent sur boîte ronde : m2) ; banc murs-p1 rejoué deux fois (en trop loin d'un mur 0 partout sauf Dédale en jeu : 2 puis 1, dans l'ombre portée : m1) ; dedale-l25 graine 2 : fin au tic 5820, piocheVue false sur 8 captures ; dedale-ecran-l24 1 à 10 : 10 sur 10, refus autres 0 (graine 9 : 6270 et 1 refus à 39a6fc1, 6210 et 0 à 257769e) ; 11 à 20 : 10 sur 10 ; parité écran / logique de l'atteinte dans le corps (Dédale, Scripté, graines 1 à 10, tous les 50 tics) : 0 écart sur 231 100 cellules ; verif-j3 --taches avec la ligne de P1 jouée : 0 violation de P1 ; aucun run de CI | tenu (mineurs m1 relevé de 122 b pas stable d'une passe à l'autre et ombre comptée en trop, m2 parcours du bord de masqueMurs non gardé dans ses quatre sens, m3 ligne de registre de 5481372 sans sa cause) | docs/v2/j3/contre-p1.md |
```

`batteries/budget.md` : aucun run de CI, donc 0 heure-cœur. `criteres.json` et `criteres.md` : aucune ligne. Les copies
de travail sont retirées par `git worktree remove --force`.
