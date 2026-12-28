# Décision 92 (c), (d) et (f) du jalon 2 : gestes, pioche, carte de fin, mineurs de contre-d91a

Rapport du lot de la décision 92 (c), (d) et (f) (cahier du jalon 2, § 0), branche j2, base ed13854 (j2 avant bce997b).
Ordre suivi : (f), (c), (d), une tâche à la fois, essai d'abord. L'essai a été vu en échec, commis seul, puis le code
dans un commit à part. Aucune donnée de lieu (`src/logique/lieux/*.json`) et aucune règle du monde (`src/logique/`)
n'ont changé : `git diff ed13854 -- src/logique` est vide. Les durées sont prises au conteneur partagé (`nice -n 19`,
d'autres travaux en cours) : elles sont toutes **sous charge** et ne valent pas verdict.

## Fait

| Point | État | Commits (essai, puis code) |
|---|---|---|
| (f) 1. Mutation de signe de `procheVivante` prise par un essai (tracé en x = 84) | **fait** | bce997b |
| (f) 2. Commande de J2-38 à la ligne 204 de lot-d91a.md | **corrigée**, jouée | 7152843 |
| (f) 3. Commentaire « versionEtat = 2 » de `src/jeu/sauvegarde.js` | **corrigé** | 7152843 |
| (c) Les deux règles de geste couvertes par npm test | **oui** : 2c96fc3 l'était déjà, 851804e reçoit un essai (Tronc, Avancée) | 463d0f2 |
| (c) Le texte des gestes là où le jeu les montre | **écrit** (`AIDE_GESTES`), **montré nulle part** : le jeu n'a ni écran d'aide des gestes ni page de commandes (au directeur) | 762c19e ; 3ab5fb2 |
| (d) Chiffres d'arène : table produite par un outil, graines et commande écrites, rejouée par npm test | **fait** (GitHub Actions, 0,76 heure-cœur) | e8081c4 ; c16143d |
| (d) Planches A/B : images de l'arène, tirées par un outil | **fait** (22 planches) | e8081c4 ; c16143d |
| (d) Cartes : nom, revers, chiffres, planche A/B, aperçu, [Fantôme 10 pouls] ; toucher ouvre en grand ; [Prendre] choisit | **fait** | dc148f3 ; a33cd63 |
| (d) Carte « Fin de l'acte I » : sort d'Azur, profil, allèle en attente avec son revers et son prix | **fait** | dc148f3 ; a33cd63 |
| Captures paysage, portrait, souris (pioche, une carte ouverte sur sa planche B, carte de fin) | voir « Captures » | 50bd82d (banc) |
| Robot J2-60, trois profils, code final | voir « Mesures » | — |

### (f) Les trois mineurs de contre-d91a

- **Défaut 1.** `tests/controle-j2.test.mjs` gagne l'essai « décision 92 (f), J2-60 (ii) : Lame armée, un tracé à 2
  cellules d'Azur (x = 84, dans la boîte de recherche, au-delà de P.rayonCoupe) ne lance aucune coupe ». Il passe sur le
  code. Sur une copie jetable où `procheVivante` a son signe muté (`d2 < r2` à la place de `d2 > r2`), il échoue : le
  tracé y lance `{ type: 'couper', cible: 2, x0: 84, … }`.
- **Défaut 2.** Ligne 204 de lot-d91a.md : la commande réelle est écrite, et l'ancienne est citée avec un renvoi à la
  décision 92 f :
  `nice -n 19 node tools/arene.mjs --critere J2-38 --lieu <l> --variante scripte --graines 1-20 --sortie j238-<l>.jsonl`
  pour l = contact, lampe et detour, puis `--agreger`. Jouée sur contact, graines 1 à 2 : 2 lignes écrites, l'agrégat
  donne 2 parties gagnées sur 2 (ticGagne 3 240 et 4 020), en 9 s sous charge.
- **Défaut 3.** Le commentaire de `src/jeu/sauvegarde.js` (ligne 28) dit maintenant : « versionEtat = VERSION_CREUX de
  creux.js, 3 depuis la décision 91 a ; les états de version 1 à 3 se relisent ».

### (c) Les deux règles de geste

- **Couverture par npm test.**
  - Règle 2c96fc3 (le toucher sur le sol d'un gisement révélé, au bord du corps, donne l'Appel) : son essai existant
    (« sur une cellule du sol d'un gisement révélé … ») échoue sur le `controle.js` de 2c96fc3^ et passe aujourd'hui.
  - Règle 851804e (l'appui long de 500 ms ouvre la feuille de toute structure du joueur) : les essais existants ne
    couvraient l'appui long que sur un gisement. L'essai neuf « décision 92 (c) : l'appui long (500 ms) ouvre la feuille
    de toute structure du joueur, hors de tout gisement aussi (le Tronc, une Avancée), sans commande » vérifie trois
    points : deux sur le Tronc, un sur une Avancée, aucun gisement. Il échoue sur le `controle.js` de 88d4f6c^ (« appui
    long en (58, 52) » : aucune feuille) et passe aujourd'hui. Un Pont a d'abord été essayé : il n'est candidat à la
    sélection dans cette trame même par un toucher simple, d'où l'Avancée.
- **Texte des gestes.** Le cahier n'est pas modifié (la décision 92 (c) confirme les deux règles). `textes/acte1.js`
  gagne `AIDE_GESTES`, gelé, dans la voix de l'instinct. Ses entrées : Appel, Appel sur un flocon senti sous le corps ou
  à son bord, feuille par l'appui long sur une de tes structures (« même sur un flocon. Hors des flocons, un toucher
  l'ouvre aussi »), Morsure, Lame (bouton droit à la souris), Pouls, pioche, lecture. L'essai de `textes-j2` vérifie
  les clés, le relevé du lexique de chaque texte et les deux règles. **Aucun écran du jeu ne le montre** : le jeu n'a
  pas d'aide des gestes, docs/v2/j2 n'a pas de page de commandes, et la partie « Commandes » de LISEZMOI.md est celle de
  la v1. Le conseil « lire » du J1 est figé par `tests/textes-eveil` et `tests/lexique`. Proposition au directeur
  ci-dessous.

### (d) Chiffres d'arène et planches A/B

- **Calcul.**
  - Arène de J2-27 avec l'expert, sur la place de référence (objectif ouvrage, 9 000 tics, graines 1 à 20) : le sauvage
    et les 11 allèles du lot, 240 parties en tout.
  - Mesuré au conteneur : 11 s de mur par partie, soit environ 0,73 heure-cœur sous charge pour les 240 parties. C'est
    au-dessus de 0,5 heure-cœur, donc le calcul est passé sur GitHub Actions.
  - Branche `essais/batteries-j2` (worktree /home/user/plasmode-batteries), un job par variante : run 48710017245
    « Essais », 12 jobs en succès, 2 735 s de temps cumulé, soit **0,76 heure-cœur**.
  - Les lignes « @@ » ont été lues par `gh api repos/drake-calahan/plasmode/actions/jobs/<id>/logs` (jobs 149730719655
    à 149730720082), puis extraites dans `docs/v2/j2/batteries/d92-J2-27-run48710017245.jsonl` (240 lignes).
- **Outil.** `tools/pioche-cartes.mjs` :
  - `table --releves <jsonl>` écrit `assets/pioche/chiffres.json`. Ses valeurs sont l'allèle moins le sauvage, en
    moyenne des 20 graines appariées, arrondies au millième, à t300, t600 et t900, pour les cellules, la matière (S du
    corps) et la nourriture (S restant aux flocons).
  - La table porte ses graines (`[1, 20]`), sa commande, le nom du fichier de relevés et la commande des planches.
  - `planches --graine 1 --tic 3000` joue l'expert jusqu'au tic 3 000 de la graine 1, pour le sauvage et pour chaque
    allèle. Il dessine les deux corps dans le même cadre carré (l'union des deux boîtes, 4 cellules de marge), à
    3 px par cellule (246 × 246 px). Il écrit `assets/pioche/<locus>-<allèle>-A.png` (sauvage) et `-B.png` (allèle).
    Durée : 17 s sous charge.
  - `tools/arene-j2-suite.mjs` exporte seulement `SOURCE_OUVRAGE`, `NOTIONS_OUVRAGE`, `VARIANTES_27` et `porte27` :
    rien d'autre n'y change.
- **Rejeu par npm test.** `tests/pioche-chiffres.test.mjs` (3 essais, 13 s sous charge) vérifie trois choses :
  - la table est celle que l'outil tire des relevés ;
  - `jouerTrancheSuite` rejoue le sauvage de la graine 1 et retrouve les relevés à 300, 600 et 900 s ; il rejoue aussi
    Tranchante (graine 1, 3 000 tics) et retrouve le relevé à 300 s ;
  - les planches A et B existent et ont la même taille.

  Le rejeu au conteneur du sauvage, graine 1, est identique à GitHub : t300 {317 ; 796,531147 ; 8 837,044128}, t600
  {842 ; 1 720,337405 ; 4 890,50329}, t900 {1 019 ; 1 629,62266 ; 732,81103}.
- **Table (allèle − sauvage ; cellules / S du corps / S aux flocons, arrondis à l'unité).**

| Carte | 5 min | 10 min | 15 min |
|---|---|---|---|
| Plasticité · Maillée | −18 / −77 / +42 | −62 / −106 / +76 | +63 / −152 / −496 |
| Plasticité · Fidèle | +11 / +18 / −59 | +50 / +65 / −344 | +66 / −59 / −574 |
| Plasticité · Tranchante | −60 / −138 / +224 | −333 / −691 / +1 844 | −489 / −637 / +3 749 |
| Rythme · Tachycarde | +4 / +18 / −48 | +15 / −7 / −128 | −15 / −50 / −78 |
| Rythme · Bradycarde | −2 / −10 / +25 | +14 / +4 / −9 | −2 / −21 / +78 |
| Rythme · Arythmie | −14 / −47 / +33 | −64 / −132 / +215 | −47 / −99 / +185 |
| Largeur · Filamenteuse | −49 / −93 / +241 | −7 / −24 / +425 | −9 / +30 / +409 |
| Largeur · Nappe | −18 / −100 / +100 | −156 / −302 / +862 | −107 / −124 / +1 309 |
| Largeur · Éclaireuse | −19 / −50 / +59 | −120 / −218 / +306 | −213 / −290 / +585 |
| Métabolisme · Fermentation | −24 / −61 / +153 | −15 / −79 / +471 | −48 / −31 / +862 |
| Métabolisme · Charognard | −57 / −143 / +278 | −139 / −304 / +1 135 | −161 / −244 / +1 955 |

  La table d'avant venait du joueur scripté. Elle portait la clé `critere900` de la décision 47 pour 4/1 et 4/2. Cette
  clé n'est plus dans la table, et son jugement reste écrit dans docs/v2/j2/alleles.md, qui gagne une section sur cette
  table.

### (d) La pioche du § 5.6 et la carte « Fin de l'acte I »

- **Noms.** `nomCarte` prenait l'allèle k au rang k de **toute** la famille Allèles du lexique : (1, 1) s'écrivait
  « Rythme · Fidèle », (0, 2) « Plasticité · Tranchante ».
  - `NOMS_ALLELES` (textes/acte1.js) range les termes du lexique par locus, comme `ALLELES` (evolution/alleles.js).
  - Un essai confronte `nomCarte` à `ALLELES` pour les 11 allèles.
  - Les deux essais de hud-j2 qui figeaient les noms faux sont refondus, avec leur forme d'avant citée.
- **Revers écrits** (`REVERS`, `reversCarte`) : ce que chaque allèle change, en mots et en chiffres tirés des valeurs
  d'`alleles.js`. Par exemple, Tachycarde : « Le cœur bat toutes les 3 s au lieu de 6 ; sa pompe coûte deux fois plus. »
  Les mots « front » et « exploratrice » sont évités : le premier est un renommage refusé par le lexique (Avancée), le
  second un nom provisoire de la décision 49.
- **Aperçu analytique** (`apercuCarte`, d'après les deux nombres du champ 30 qu'écrit apercus-cartes.js) :
  - Plasticité : « arêtes : 25 % en hausse, 10 % en baisse » ;
  - Rythme : « surplus + 1,5 S/pouls · entretien 3,2 S/pouls » ;
  - Largeur : « bord : 4 cellules gagnées, 2 perdues » ;
  - Métabolisme : « entretien − 0,1 S/pouls · extraction − 0,6 S/pouls ».
- **Chiffres d'arène** : une table « 5 min, 10 min, 15 min » × « cellules, S du corps, S aux flocons », en entiers
  signés. La page lit `assets/pioche/chiffres.json` (`principal.js`, `chargerChiffresPioche`) et la passe à
  `modeleHud` (`chiffresPioche`). Sans table, la carte s'écrit sans chiffres.
- **Planche A/B** : `assets/pioche/<l>-<a>-A.png` et `-B.png`, légendes « A · sauvage » et « B · <allèle> ». Le
  contrôle garde `pioche.planche` (A à l'ouverture), et le bouton `planche` bascule A et B.
  - Sur la petite carte, la vignette montre la planche choisie, et la toucher bascule sans ouvrir la carte.
  - Sur la carte en grand, les deux corps sont côte à côte au même instant, la planche choisie cerclée. Toucher la
    planche bascule.
- **En grand.** Toucher une carte la met au focus et l'ouvre en grand (`pioche.grande`). La carte en grand
  (`placeCarteGrande`) s'étend des deux étages du haut jusqu'au-dessus de [Prendre], sur la pleine largeur moins 16 px
  de chaque côté (8 px au portrait). Elle porte le nom, le revers, l'aperçu, la table des chiffres, la planche A/B et
  [Fermer]. [Fermer] ou Échap la referment, le focus restant. [Prendre] reste visible dessous et choisit la carte au
  focus. Le côté des deux planches, mesuré pour la pioche d'essai de hud-j2 (Maillée, Bradycarde, Éclaireuse,
  Fermentation), est ce que laissent les textes, comptés à 8 px par caractère (`largeurTexte`) :
  - au paysage 823 × 707, de 293 à 311 px ;
  - au portrait 369 × 905, 160 px (la largeur borne) ;
  - à la souris 1 280 × 720, 324 px.

  Les vignettes des petites cartes font de 158 à 166 px au paysage, et 120 et 138 px au portrait.
- **[Fantôme 10 pouls]** sur Plasticité, Rythme et Largeur, comme avant. L'action de la page met la carte au focus sans
  l'ouvrir en grand, pour que la barre et le résultat s'écrivent sur la petite carte.
- **Mises en page.** Au paysage, 4 cartes de 190 × 420 px ; au portrait, 2 par rangée, de 172 × 400 px (§ 5.6 et
  décision 54, inchangées). La vignette de chaque carte est mesurée dans `piocheModele` : la place que laissent le nom,
  le revers, l'aperçu et [Fantôme 10 pouls].
- **Carte « Fin de l'acte I ».** Elle porte le sort d'Azur (dévorée, épargnée, éteinte, ou jamais rencontrée), le
  profil des marques et l'allèle en attente avec son prix (« En attente : Plasticité · Fidèle · son prix : 80 S au trésor
  de Carmin »). Elle porte maintenant aussi son revers.
- **Frontière.** L'écran ne lit que la trame (champ 30, apercusCartes ; champ 33) et la table publiée
  `assets/pioche/chiffres.json`. hud.js n'importe rien de `src/logique` (`tests/frontiere.test.mjs` passe).
- **Essais** (dc148f3), vus en échec avant le code :
  - hud-j2 : `reversCarte` absent ;
  - controle-j2 : `pioche.grande` et `pioche.planche` indéfinis ;
  - ecran-j2 : vignette NaN, aucune carte en grand au DOM.

  Leur contenu :
  - hud-j2 : noms et revers des 11 allèles, chaque champ d'une carte, la carte en grand au paysage, au portrait et à la
    souris ;
  - controle-j2 : ouverture en grand, bascule, [Fermer], Échap, [Prendre] ;
  - ecran-j2 : chaque petite carte tient ses textes, sa vignette et [Fantôme 10 pouls] ; la carte en grand tient ses
    textes, ses chiffres et ses deux planches au-dessus de [Prendre] ; les touchers de la planche, de la vignette et de
    [Fermer] vont au contrôle.

## Captures

Prises par le robot du banc (`tools/conteneur.mjs tools/banc/jalon2.mjs`, `&captures=d92`, 50bd82d), au code final
(3938416), dans la campagne de graine 1 jouée par le robot : la pioche à son ouverture, puis la carte touchée ouverte en
grand après un toucher sur sa planche (planche B), puis la carte « Fin de l'acte I ». Fichiers :
`docs/v2/j2/captures/d92-{pioche,carte-b,fin}-{paysage,portrait,souris}.png`. Chacune a été regardée (outil d'images).

| Profil | Pioche (`d92-pioche-*`) | Carte en grand, planche B (`d92-carte-b-*`) | Fin de l'acte I (`d92-fin-*`) |
|---|---|---|---|
| paysage 823 × 707 (tic 4 580) | « Choisis une règle », profil (Réseau 10 %, Exploration 60 %, Sobriété 30 %), 4 cartes de 190 × 420 : Rythme · Arythmie, Largeur · Nappe, Largeur · Filamenteuse, Rythme · Tachycarde ; nom, revers, aperçu en ocre (« surplus + 6,0 S/pouls · entretien 11,4 S/pouls » ; « bord : 4 cellules gagnées, 0 perdues »), vignette A, [Fantôme 10 pouls] ; [Prendre] seul en bas | Rythme · Arythmie sur toute la largeur, au-dessus de [Prendre] : revers sur une ligne, aperçu, table 5 / 10 / 15 min (cellules − 14, − 64, − 47 ; S du corps − 47, − 132, − 99 ; S aux flocons + 33, + 215, + 185), les deux corps côte à côte (« A · sauvage » estompé, « B · Arythmie » cerclé), [Fermer] | « Azur éteinte », le profil, « En attente : Rythme · Arythmie · son prix : 80 S au trésor de Carmin », le revers, [Rejouer l'acte] |
| portrait 369 × 905 (tic 4 980) | 2 cartes de 172 × 400 par rangée, la rangée suivante au défilement ; le profil va sur trois lignes et son dernier « % » touche le haut des cartes (y = 80) | la carte en grand prend la largeur moins 8 px de chaque côté ; texte sans coupure ; planches de 160 px côte à côte, B cerclée ; sous [Fermer], environ 350 px restent vides | « Azur dévorée », le profil et l'attente sur plusieurs lignes, le revers, [Rejouer l'acte] ; tout tient au-dessus du disque |
| souris 1 280 × 720 (tic 6 430) | les 5 cartes visibles sans défilement (Bradycarde en 5e) | planches de 324 px, la table à gauche ; rien ne se recouvre | « Azur dévorée », profil Prédation 48 %, attente et revers sur une ligne chacun |

Ce qui se voit et qui reste à reprendre :
- au portrait, le profil de trois lignes touche le haut des cartes (cartesPioche les pose à 2 × ETAGE = 80 px, inchangé
  par ce lot) ;
- au portrait, la carte en grand garde environ 350 px vides sous [Fermer] : la largeur borne les planches à 160 px
  (deux côte à côte) ;
- les vignettes des petites cartes, au tic 3 000 de la place de référence, se ressemblent d'une carte à l'autre :
  l'écart se lit mieux en grand, B contre A.

Le tour 1 (au paysage, avant 3938416) a laissé deux captures qui montraient un défaut, effacées depuis : le robot
touchait la carte en son centre, où se trouvait la vignette. La vignette basculait alors la planche sans ouvrir la carte,
[Prendre] restait éteint et la pioche ne se fermait pas (voir Mesures). Essai refondu (forme citée, 5440d65), puis
code (3938416) : la vignette n'a plus de toucher à elle.

## Mesures

| Quoi | Valeur | Commande |
|---|---|---|
| Essai x = 84 contre la mutation de signe de `procheVivante` | passe sur le code ; échoue sur la copie mutée (coupe lancée sur Azur) | `node --test tests/controle-j2.test.mjs` (code, puis copie /tmp/mut92) |
| J2-38 rejoué par la commande corrigée | contact, graines 1 à 2 : 2/2 gagnées (ticGagne 3 240, 4 020), 9 s sous charge | `nice -n 19 node tools/arene.mjs --critere J2-38 --lieu contact --variante scripte --graines 1-2 --sortie …` puis `--agreger` |
| Règle 851804e (appui long) sur le contrôle d'avant | « appui long en (58, 52) » : aucune feuille sur 88d4f6c^ | `node --test tests/controle-j2.test.mjs` sur `git show 88d4f6c^:src/interface/controle.js` |
| Règle 2c96fc3 sur le contrôle d'avant | son essai échoue sur 2c96fc3^ | idem sur `git show 2c96fc3^:src/interface/controle.js` |
| Coût d'une partie de l'arène J2-27 au conteneur | 11 s de mur au premier relevé (≈ 0,73 heure-cœur pour 240), sous charge ; rejoué en fin de lot pendant npm test : 12,4 s (`temps`), mêmes t300 que GitHub (317 ; 796,531147 ; 8 837,044128) | `nice -n 19 node tools/arene.mjs --critere J2-27 --lieu reference --variante sauvage --graines 1-1 --sortie une27.jsonl` |
| Arène J2-27 sur GitHub Actions | run 48710017245 : 12 jobs en succès, 2 735 s cumulées = 0,76 heure-cœur | `gh api repos/drake-calahan/plasmode/actions/runs/48710017245/jobs` |
| Rejeu de la graine 1 du sauvage au conteneur | identique aux relevés de GitHub à 300, 600, 900 s | `node --test tests/pioche-chiffres.test.mjs` (13 s sous charge, 3/3) |
| Planches | 22 PNG, 246 × 246 px (3 px par cellule), 17 s sous charge | `node tools/pioche-cartes.mjs planches --graine 1 --tic 3000` |
| Run « Vérification » sur 1e2f10b (essais/batteries-j2) | npm test : 1 458 passent, 6 échouent, ce sont les six dettes nommées | `gh api repos/drake-calahan/plasmode/actions/jobs/149730654690/logs` |
| Robot J2-60, tour 1, paysage (a33cd63) | les 4 lieux gagnés ; à la pioche (tic 4 580) le geste n'est pas produit (la vignette basculait), puis le robot boucle sur la pioche ouverte : arrêté à 1 275 s | `nice -n 19 node tools/conteneur.mjs tools/banc/jalon2.mjs --largeur 823 --hauteur 707 --attente 3000 --requete "mute&touch&banc&campagne=1&graine=1&vitesse=0&robot=1&doigt&forme=paysage&dpr=0.5&captures=d92&verbeux"` |
| Robot J2-60, tour 2, paysage 823 × 707 (3938416) | Éveil 1, Le détour 1, Premier contact 1, La lampe 1 : tous gagnés ; pioche au tic 4 580, carte 0 ouverte en grand puis prise ; 0 erreur ; 105 joués / 103 inscrits (Appels d'Éveil tic 419 et de Premier contact tic 479) ; 530 s sous charge | même commande |
| Robot J2-60, tour 2, portrait 369 × 905 (3938416) | Éveil 1, Le détour 1, Premier contact 2, La lampe 3 : tous gagnés ; pioche au tic 4 980, carte 0 ouverte en grand puis prise ; 0 erreur ; **120 joués / 78 inscrits** (41 Appels « geste produit, rien d'inscrit », 1 remplacement non produit) ; 1 206 s sous charge | idem, `--largeur 369 --hauteur 905`, `&forme=portrait`, sans `&dpr` |
| Robot J2-60, souris 1 280 × 720 (3938416) | 4 lieux gagnés au premier essai ; pioche au tic 6 430, carte 0 ouverte en grand puis prise ; 0 erreur ; 66 / 66 ; 471 s sous charge | `--largeur 1280 --hauteur 720 --requete "mute&banc&campagne=1&graine=1&vitesse=0&robot=1&forme=souris&profil=1&dpr=0.5&captures=d92&verbeux"` |

## Pas fait

- **L'aide des gestes n'est montrée par aucun écran.** `AIDE_GESTES` est écrite et relue par npm test, mais le jeu n'a
  pas d'écran qui la porte (au directeur).
- **Les flèches de l'aperçu de Plasticité sur le corps** (champ 22, § 5.6 « et leurs flèches sur ton corps ») ne se
  voient pas : la pioche est plein écran et couvre le disque. Ce lot n'y touche pas ; l'aperçu écrit les parts d'arêtes.
- **[Fantôme 10 pouls] dans la carte en grand** : le bouton, sa barre et son résultat restent sur la petite carte. La
  page lance le fantôme sans ouvrir la carte en grand.
- **Le robot qui boucle quand le geste de la pioche manque** (`tools/banc/robot-ecran.mjs`) : après `oublierPioche`,
  la politique ne redécide pas la pioche du même instant. Au tour 1, cela a tenu la campagne sur la pioche ouverte jusqu'à
  l'arrêt (1 275 s). La cause du manque (la vignette) est corrigée ; la boucle du robot, non.

## Écarts

- **Planche A/B.** Le § 5.6 dit « toucher la planche bascule A et B », la décision 92 (d) « deux corps côte à côte au
  même instant ». Le lot fait les deux :
  - sur la carte en grand, les deux corps sont côte à côte, la planche montrée cerclée et l'autre estompée ; toucher la
    planche bascule ;
  - sur la petite carte, la vignette montre la planche choisie ; la toucher ouvre la carte, comme ailleurs sur elle.

  La vignette basculait d'abord la planche (dc148f3, a33cd63). Le robot a montré que le toucher au centre de la carte
  n'ouvrait alors rien, et ce choix est défait (5440d65, 3938416).
- **Chiffres de la petite carte.** La table des chiffres d'arène ne s'écrit que sur la carte ouverte en grand. Sur la
  petite carte, avec le revers, l'aperçu, la vignette et [Fantôme 10 pouls], elle ne tient pas bien dans 172 × 400 px au
  portrait : ses 4 lignes de 18 px feraient tomber la vignette de la pioche d'essai de 120 à 48 px (mesures de
  `piocheModele`). La petite carte s'ouvre en grand d'un toucher.
- **Les chiffres sont ceux de l'expert, non du joueur scripté.** La table d'avant (scripté) et sa clé `critere900` sont
  remplacées. Le jugement de la décision 47 reste écrit dans docs/v2/j2/alleles.md.
- **Le revers et l'aperçu sont des textes neufs** (voix de l'instinct, chiffres tirés d'`alleles.js`) : ce ne sont ni une
  règle neuve ni une donnée de lieu. Ils passent le relevé du lexique.
- **Les commits de la branche `essais/batteries-j2`** (fusion eb1e25e, jobs 1e2f10b) n'ont ni le titre « v2 : » ni les
  deux lignes de fin. Ils n'ont pas été réécrits : réécrire demanderait un push forcé.
- **`tools/banc/jalon2.mjs`** gagne `&captures=d92` (50bd82d). Les autres captures et le jeu du robot ne changent pas
  (`tests/robot-ecran-j2.test.mjs` passe).

## Au directeur

1. **Décision 49 (noms arrêtés) jamais appliquée.** `RENOMMAGES_ARRETES` est vide (textes/acte1.js) : le jeu écrit
   encore [Prendre], [Fantôme 10 pouls], « exploratrices », [Poussée ici] et [Rejouer l'acte]. Une application complète
   a été essayée dans ce lot puis défaite (jamais poussée), car elle casse trois essais existants :
   - hud-j2 « [Poussée ici] » ;
   - hud-j2 « 14 exploratrices » ;
   - carnet-acte1 « un nom de structure n'entre au carnet qu'après sa puce » : « Avancées » est un nom de structure, et
     la ligne du début de La lampe le portait avant la puce.

   Proposition : un lot qui l'applique en refondant ces trois essais (formes citées) et en réécrivant la ligne du début
   de La lampe sans nom de structure.
2. **L'aide des gestes (`AIDE_GESTES`) n'a pas d'écran.** Proposition : une feuille « Gestes » ouverte depuis la carte
   de titre de chaque lieu (une ligne par entrée), ou la ligne de l'instinct du tic 0 de chaque lieu. Les deux règles
   confirmées (2c96fc3, 851804e) y sont déjà écrites.
3. **Robot au portrait : 120 gestes joués, 78 inscrits** (tour 2), contre 140 / 123 au tour 2 de d91a et 106 / 87 au
   lot I7.
   - Les 42 manques : 41 Appels « geste produit, rien d'inscrit » et un remplacement non produit (Le détour, tic 2 099).
   - Premier contact est gagné au 2e essai, La lampe au 3e.
   - Ce lot ne touche pas au toucher hors pioche (seuls `pioche.grande`, `pioche.planche` et `fermer` changent dans
     controle.js). La cause n'est pas lue.
   - Le seuil « chaque geste inscrit sa commande » au portrait, déjà ouvert au rapport d91a, reste ouvert.
4. **La pioche au portrait.**
   - Le profil des marques, sur trois lignes, touche le haut des cartes (y = 80).
   - La carte en grand laisse environ 350 px vides sous [Fermer].

   Proposition : poser les cartes et la carte en grand sous le profil mesuré, et au portrait empiler les deux planches
   l'une sur l'autre (environ 330 px chacune).
5. **La boucle du robot sur une pioche manquée** (`robot-ecran.mjs`). Proposition : redécider la pioche après
   `oublierPioche`, au plus trois fois, puis l'écrire en manque.
6. **Les flèches de l'aperçu de Plasticité** (champ 22) ne se voient pas derrière la pioche plein écran : soit une
   pioche qui laisse voir le disque, soit le retrait de « leurs flèches sur ton corps » du § 5.6.

## Vérifications

- `nice -n 19 npm test` au code final (3938416, rapport non compris) : 1 470 essais, **1 464 passent, 6 échouent**. Ce
  sont les six dettes nommées : coupe de tronc contournée, vraie boucle, exploration clairsemée, les deux famines du
  tiers lointain, et « trésor : à deux nutriments … base de non-régression prise à 05807ab ». Le R2 « aucun compilateur »
  n'a pas échoué. 753 s de mur, sous charge.
- `nice -n 19 npm run verifier` : « vérification : 183 fichiers, syntaxe correcte », code 0.
- Essais touchés par le lot, rejoués seuls (dont `tests/pioche-chiffres.test.mjs`, 3/3) :
  `node --test tests/controle-j2.test.mjs tests/hud-j2.test.mjs tests/ecran-j2.test.mjs tests/textes-j2.test.mjs
  tests/frontiere.test.mjs tests/lexique.test.mjs` passent.

## Limites

- Toutes les durées sont sous charge, au conteneur partagé.
- Les captures sont du rendu logiciel (SwiftShader) : elles disent la disposition, pas le coût.
- Le robot n'a joué que la graine 1, une campagne par profil. Au portrait, il a joué en même temps que le paysage puis la
  souris, ce qui allonge sa durée (1 206 s).
- Les chiffres d'arène sont ceux de l'expert sur la place de référence : ils ne disent pas ce que ferait l'allèle dans
  la partie du joueur. Les planches viennent de la seule graine 1, au tic 3 000.

## Errata (tâche I1b du J3, dette du premier lot d'interface)

Décision 93 (c) du J2 ; contre-d92.md, défaut 1 ; docs/v2/j3/dette.md § 3, « Source des 2 735 s ». La ligne « Arène
J2-27 sur GitHub Actions » des Mesures cite `gh api …/runs/48710017245/jobs` pour 2 735 s. Ce point ne donne que le mur
des jobs. Les deux chiffres et leurs sources, relus le 12/12/2026 :

| Quoi | Valeur | Source (commande) |
|---|---|---|
| Somme des `temps` des parties (les 12 lignes « @@ resume.txt » des journaux) | 2 735 s = 0,76 heure-cœur | `gh api repos/drake-calahan/plasmode/actions/jobs/<id>/logs` pour chacun des 12 jobs « essai », champ `temps` de la ligne `@@ resume.txt` |
| Mur des 12 jobs « essai » (fin moins début) | 861 s (contre-d92 lisait 866 s) | `gh api repos/drake-calahan/plasmode/actions/runs/48710017245/jobs`, `completed_at − started_at` |
| Occupation des machines, si chaque job joue 4 tranches de 5 graines en parallèle (contre-d92) | 861 s × 4 ≈ 0,96 heure-cœur | le mur ci-dessus |

Les deux lectures restent au-dessus de 0,5 heure-cœur (le calcul devait passer sur GitHub Actions) et loin des 40 du
budget du J2. Le texte des sections Fait et Mesures n'est pas réécrit.
