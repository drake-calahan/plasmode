# Lot U1e du J3 — étape u1e du lot U1 (décision 138 : menace, Premier contact, relecture finale, relevé du banc ; banc final-2)

Branche `ui-u1`, partie de 26514bd (fin d'u1d). Source : décision 138 (a) à (d) du cahier du J3 (§ 0.28) et la relecture
finale à l'œil neuf (`plasmode-v2/travail/ui-u1/relecture-finale.md`, verdict « renvoyé »). Chaque point : l'essai sous
Node d'abord, vu échouer et commis seul, puis le code dans un autre commit ; puis le banc final-2 rejoué sur les quatre
lieux de l'acte I, ses captures regardées et comparées aux maquettes. Ce que le banc final-2 a montré de travers a suivi
la même règle (essai vu échouer, puis code), avant que le banc ne soit repris. Interface seulement : `git diff --name-only
26514bd..HEAD | grep -c logique` rend 0 ; les fichiers changés sont `src/interface/{carnet,ecran-j2,hud,lentilles,
rencontres,vue-ecran}.js`, `src/interface/textes/{acte1,eveil}.js`, `src/jeu/{page,principal}.js`,
`tools/banc/ui-u1-captures.mjs` et des essais. L'écran ne lit que la trame (`tests/frontiere.test.mjs` passe) ; les
données de lieu passent par `src/jeu/page.js` (`ecranDuLieu`).

Le (e) de la décision 138, le second relecteur neuf, n'est pas de ce lot.

## 1. Fait

| Point | Essai (vu échouer) | Code | Ce qui change |
|---|---|---|---|
| (a) menace du Détour dès le tic 0 | 218d5e0, corrigé avant son code en f0d3845 (la trame du tic 0 vient après le premier pas ; 1 799 tics font 2:59) | 8713958 | `ecranDuLieu` (`src/jeu/page.js`) passe à l'écran les dates du scalpel (annonces 1 799 et 3 599, prélèvements 3 599 et 5 399, `detour.json`) ; `marqueurMenace` les lit tant que l'annonce n'est pas venue : panneau Menace « Scalpel dans 5:59 », « Il coupera ton chemin le plus passant. Un second chemin autour de la pierre te garde relié. » Au tic 1 800, l'annonce de la trame prend le relais comme avant. |
| (b) Premier contact lisible au début | 62b9213 (6 sur 6 : `ecranDuLieu` sans Azur, aucun repère, pas de ligne `contact.debut`, pas d'issue), puis 41506ac et 24908ca (trois essais d'avant et les comptes des lignes de l'acte I refondus, formes citées) | 85685d8 | Tant qu'aucune cellule d'Azur n'est révélée et que le champ 23 ne la dit pas morte, la toile pose un repère sur son départ (`contact.json`, `rivales[0].depart`) : anneau bleu en pointillé et étiquette « Azur », ou au bord de l'écran tourné vers elle. Ligne neuve `contact.debut` au tic 10 : « Azur, la rivale, vit derrière l'anneau. Elle peut te mordre et te délier. Mords-la jusqu'à son cœur : à ta merci, choisis Dévorer ou Épargner. » Le panneau Objectif d'Azur dit « À 0:00, le lieu est perdu. » |
| (c) les incompréhensions du relecteur | 5190977 (10 essais, 0 réussi ; `choixAzur` absent), corrigé avant son code en e031443 (la feuille Traiter tient `HAUTEUR_FEUILLE` × e : un Vu d'une ligne, des effets de 4 lignes ; « te ménage », le lexique refusant « t'épargne ») ; eedcf0f (8 essais voisins refondus, formes citées, vus échouer sans `src/`) | 899a8c9 | voir le § 1.1 |
| (c) vu au banc final-2 : la carte de fin dit le choix | 14f5f15 (10 réussis, 1 échec : « expected 'devoree', actual null ») | d921ff9 | `creerSuiviAzur`, `suivreAzur` (`vue-ecran.js`) : le choix suivi de trame en trame (événements `devore`, `epargne` et `organismeMort` du champ 17, état épargnée du champ 23) ; la page passe `suiviAzur.choix` à la carte de fin. |
| (c) vu au banc final-2 : chaque texte tient sa place | a1384a2 (8 sur 42) | ffb969f | « ▶ Jouer » au lieu de « ▶ Reprendre », qui sortait du bouton de 56 px ; effets des crans de 24 signes au plus ; place de l'Économie de 156 à 184 px à e = 1 ; le relevé du banc compte un texte qui sort de son bouton. |
| (c) vu au banc final-2 en 1400 × 966 | c531c52 (4 sur 38) | 5019d29 | condition « Coupé : relie-le en 1:30. » et issue « Prélèvement : une coupe. » : une ligne chacune aussi à 19 px. |
| (d) relevé des chevauchements du banc | 960698f (2 sur 2), puis 3e24716 (3 sur 4, sur la trame de `detour-1400-28-feuille-gisement`) et 9ab5068 (une carte pleine montrée cache la bulle, `lampe-30`) | a806a25, c9cdf23 | Le relevé compte la carte de lecture, la loupe et les cartes pleines (avec les places peintes au-dessus d'elles) ; MINUTE=1 prend une capture toutes les 10 s de la première minute. La carte de lecture et la loupe évitent les panneaux fixes (huit directions, un poids par px² de panneau), la hauteur de la carte suit ses lignes à l'échelle ; une carte pleine cache la bulle et son trait. |

### 1.1 Les incompréhensions de la relecture finale, une à une

| Relecture | Fait | Où |
|---|---|---|
| Détour 1 : pourquoi deux côtés, rien ne nomme la menace avant 3:00 | (a) : la Menace dès le tic 0 | `detour-03-debut`, `detour-09` à `detour-18` |
| Détour 2 : « après 2 prélèvements », qu'est-ce qu'un prélèvement, qu'est-ce qui fait monter le compte | condition « Coupé : relie-le en 1:30. » (le délai, `objectif.duree` 900 tics) ; issue « Prélèvement : une coupe. » ; la Menace, juste dessous, dit qui coupe et quoi | `OBJECTIFS_PANNEAU.relie`, `detour-03-debut` |
| Détour 3 : épingle et [Poussée] | la bulle Cœur repu se pose sur l'épingle de l'Appel quand il y en a une (« Touche cette épingle, la marque de ton Appel : sa feuille offre [Poussée]. »), sur le cœur sinon (« Touche une épingle, la marque d'un Appel … ») ; la ligne `detour.repu` aussi ; la feuille de l'épingle porte le bouton [Poussée] | `detour-21-bulle-repu`, `detour-24-feuille-epingle-repu` |
| Détour 4 : « + 12 − 12 − 1 ± 0 » sans étiquette | l'addition de l'Économie nommée, sur deux lignes : « Revenu + 28 · Entretien − 16 », « Pertes − 3 · Échanges ± 0 » (`additionNommee`, `BILAN.termes`) | toutes les captures en jeu |
| Détour 5 et 6 : la carte de lecture près du mauvais flocon, sur l'Objectif et la Menace ; relevé à 0 | (d) | `detour-34-feuille-gisement`, `detour-1400-27-feuille-gisement` |
| Détour 7 : les crans ne disent ni coût ni risque ; le cran en cours n'est pas écrit | chaque cran du chemin dit son effet (« un chemin : coupé, délié », « deux chemins tiennent », « plus de chemins, cher ») ; le cran tenu porte « en cours » | `detour-39-pouls`, `lampe-26-pouls` |
| Détour 8 : « flocon » et « grain » | les lignes du Détour disent « flocon » (`detour.gagne`, `detour.perdu`) | `detour-43-fin` |
| Détour 9, Contact 10 : « ❚❚ Pause » et « ▶ pause » | en marche « ❚❚ Pause » ; en pause « ▶ Jouer » ; le bouton du temps porte l'horloge et sa vitesse : « ◷ × 1 », « ◷ × 0 » au banc | toutes les captures |
| Contact 1 à 3 : où est Azur, comment l'épargner, quelle menace, 0:00 | (b) | `contact-03-debut`, `contact-04-carnet-1` |
| Contact 4 : « Humeur − 10 → 3 » | « Son Humeur passe de − 10 à + 3 : plus haute, plus elle te ménage. » | `contact-29-feuille-traiter` |
| Contact 5 : laborantin, Vigilance | « Le laborantin qui t'observe le saura : Vigilance + 4, il interviendra plus tôt. » | `contact-29-feuille-traiter` |
| Contact 7 : la fin ne dit pas le choix | « Tu as épargné Azur. », « Tu as dévoré Azur. » ou « Azur n'a plus de cellule. » (`CHOIX_AZUR`) | `contact-30-fin` |
| Contact 9 : quelle part est déliée, comment la recoudre | la bulle Délié se pose sur une cellule de la part déliée (`celluleDeliee` : les cellules du joueur qu'aucun corps de cœur n'atteint, la plus proche de leur centre) et dit « Pour la recoudre, pose un Appel sur elle. » ; sous l'Économie quand elle n'est pas trouvée | `contact-22-bulle-delie`, `detour-42-bulle-delie` |
| Contact 11 : la Lame | `contact.pont` : « La Lame coupe une veine. Arme-la, traverse le Pont d'Azur, puis [Confirmer] : la part d'au-delà n'est plus reliée à son cœur. À la souris : glisser au bouton droit. » | essai seulement (le Scripté ne fait pas sortir cette ligne au banc) |
| Remarques sur le relevé (3 images) | (d) | `banc-chevauchements-u1e`, `carte-panneaux-u1e`, `bulle-carte-pleine-u1e` |

Essais neufs : `tests/menace-u1e.test.mjs` (3), `tests/contact-debut-u1e.test.mjs` (6), `tests/banc-chevauchements-u1e.test.mjs`
(2), `tests/carte-panneaux-u1e.test.mjs` (4, sur deux trames relevées par le banc : `tests/donnees/u1e-banc-detour-{823,1400}-t3160.json`),
`tests/bulle-carte-pleine-u1e.test.mjs` (1), `tests/relecture-u1e.test.mjs` (12). Refontes d'essais existants, chacune
dans un commit d'essai et ses formes d'avant citées en commentaire : `boutons-u1d` (U1-14), `merci-u1` (U1-11),
`rencontres-u1` (U1-9), `ui-u1` (U1-2, U1-5, U1-6), `carnet-acte1`, `textes-j2`. Aucun essai n'est sauté, affaibli,
renommé ni retiré.

## 2. Non fait

- **Le second relecteur neuf** (décision 138 e) : hors de ce lot.
- **La ligne `contact.pont` (la Lame) n'est vue qu'en essai** : au banc (graine 2), le Scripté ne fait pas naître de Pont
  d'Azur sur le territoire du joueur ; la ligne n'est donc sur aucune capture.
- **La lampe** : « Vigilance 8/6 » sans mot (relecture, La lampe 2), le flocon caché (3), « Azur jamais rencontrée » à la
  fin de l'acte (4), Curiosité et Garde sans effet écrit (6) : hors de la décision 138, laissés.
- **Éveil** : « hors le premier », « tenir », le vert du flocon senti, « S » et « pouls » (relecture, Éveil 1 à 3) : hors
  de la décision 138 ; l'Économie nomme désormais ses quatre termes partout, Éveil compris.
- **Deux recouvrements que le relevé ne voit pas**, parce qu'une étiquette peinte sur la toile n'est pas une place du
  bandeau : la pastille « Épingle » de la sélection sur l'étiquette « Objectif · flocon riche » (`detour-24-feuille-
  epingle-repu`) ; l'étiquette « Cœur affamé → flocon » sous le bord de la Menace (`lampe-15-menace-menacelampe`). Pas
  corrigés : § 7, Choix 9.
- **L'allocation d'un redessin sous u1** n'est pas mesurée à part (`tests/ecran-allocations.test.mjs` passe ;
  `suivreAzur` ne crée rien : boucles sur des tableaux typés).

## 3. Écarts à la maquette (et pourquoi)

- `detour-1-debut-823` : la maquette n'a pas de panneau Menace au tic 0 ; il y est (décision 138 a). La condition
  « Garde-le relié après 2 prélèvements » devient « Coupé : relie-le en 1:30. » et une ligne d'issue s'ajoute (décision
  138 c, relecture Détour 2). Le bouton du temps « ▶ × 1 » devient « ◷ × 1 » (138 c : deux boutons voisins au même signe).
- `contact-1-azur-823` : l'addition « + 12 − 7 ± 0 ± 0 » devient deux lignes nommées (relecture Détour 4) ; l'Objectif
  gagne « À 0:00, le lieu est perdu. » ; le repère d'Azur est là dès le tic 0, avant la rencontre (138 b).
- `contact-2-merci-823` : la carte Épargner disait « Humeur d'Azur − 10 → 3 » ; elle dit « Son Humeur passe de − 10 à
  + 3 » et ce que fait l'Humeur ; le Vu tient une ligne pour que la feuille garde sa hauteur.
- `detour-4-pc-milieu-1400` : la bulle Délié était sous l'Économie ; elle se pose sur la part déliée (relecture Contact
  9), et sous l'Économie seulement quand la part n'est pas trouvée.
- La place de l'Économie passe de 156 à 184 px à e = 1 : deux lignes d'addition et deux puces mesurent 183 px au banc
  (`detour-43-bulle-delie` d'avant ffb969f).

## 4. Mesures

Toutes sous charge (4 cœurs partagés, `nice -n 19`, deux calculs lourds au plus à la fois).

| Quoi | Valeur | Commande |
|---|---|---|
| essais du lot et voisins, après chaque code | 343 sur 343 à 899a8c9 (44 fichiers : hud, frontière, écran, chevauchements, bulles, textes, carnets, lentilles, Azur, lexique, u1, vérificateur) ; 396 sur 396 à ffb969f (les mêmes, plus rencontres, merci, boutons, relecture, carte, contact, menace, banc) ; 52 sur 52 à 5019d29 (relecture-u1e, ui-u1, lexique, textes-u1d) | `nice -n 19 node --test <fichiers>` |
| essais refondus de (c), sans le code | 8 échecs sur 40 (src/ mis de côté par `git stash push -u -m … -- src/`) | idem |
| essais du banc final-2, sans le code | 8 échecs sur 42 (essai a1384a2, avant ffb969f), 4 sur 38 (essai c531c52, avant 5019d29) | idem |
| banc final-2, toutes captures | Éveil 18, Détour 43 (823) et 36 (1400), Premier contact 30, La lampe 30 : 0 texte coupé ni débordant, 0 chevauchement ; plus petit texte 14 px en 823 × 707, 19 px en 1400 × 966 ; 0 erreur de page | `LIEU=<l> [MINUTE=1] SORTIE=<O> nice -n 19 node tools/conteneur.mjs tools/banc/ui-u1-captures.mjs --largeur 823 --hauteur 707 --attente 3000 --requete "mute&touch&banc&campagne=1&lieu=<l>&graine=2&automate=scripte&vitesse=0&dpr=0.5"` |
| banc final-2, premier passage (à 899a8c9) | Détour 823 : 43 captures sur 44 avec l'Objectif sous la Menace (262 × 49 px), 2 effets de cran coupés (193 et 177 px pour 165), la bulle Délié sur l'Économie (78 × 13) ; Premier contact : la carte de fin sans la ligne du choix ; « Reprendre » hors de son bouton (vu à l'œil, non relevé) | idem |
| banc final-2, deuxième passage (à ffb969f) | Détour 1400 : 36 captures sur 37 avec l'Objectif sous la Menace (300 × 34 px) | `--largeur 1400 --hauteur 966` |
| (d) 127 (a) remesuré, à c9cdf23 | Détour 1400 jusqu'au tic 3 200 : 34 captures, 0 chevauchement, 0 coupé, 19 px ; Détour 823 jusqu'au tic 3 200 : 35 captures, 0, 0, 14 px ; Premier contact 823 jusqu'au tic 700 avec MINUTE=1 : 14 captures, 0, 0, 14 px | banc, `ARRET=3200` ou `ARRET=700` |
| J2-38, Le détour, Scripté, graines 1 à 10 (5019d29) | 10 victoires sur 10, 10 dans le seuil, intervalle [0,72 ; 1] ; tic gagné 6 290 pour les dix ; 37,8 s | `nice -n 19 node tools/arene.mjs --critere J2-38 --lieu detour --variante scripte --graines 1-10 --sortie <O>/j238-detour.jsonl` |
| J2-38, Premier contact (5019d29) | 10 sur 10, 10 dans le seuil ; tic gagné moyenne 3 342, médiane 3 180, de 2 940 à 4 620 ; 35,7 s | même commande, `--lieu contact` |
| J2-38, La lampe (5019d29) | 10 sur 10, 10 dans le seuil ; tic gagné moyenne 4 676, médiane 4 640, de 4 410 à 5 020 ; 25,7 s | même commande, `--lieu lampe` |
| gestes du Dédale par l'écran, graines 1 à 10 (5019d29) | 10 gagnées sur 10 ; tics 5 760, 5 920, 6 320, 5 910, 6 170, 6 180, 5 970, 6 090, 6 210, 6 620 (médiane 6 130 ; le Scripté direct aux mêmes graines, `ticsScripte` de la sonde : médiane 6 190, de 5 760 à 7 100) ; refus de notion 0, commandes directes 0, écarts à l'ombre 0 ; 1 min 35,5 s | `nice -n 19 node tools/sondes/dedale-ecran-l24.mjs --graines 1-10 --json` |
| vérificateur de l'écran (5019d29) | Dédale graine 1 gagnée au tic 5 760, 0 manquée, refus de notion 0 ; « tous les seuils tiennent » ; 7,2 s | `nice -n 19 npm run verifier-ecran` |
| suite complète, à 5019d29 (captures et rapport hors code) | 2 300 essais, 2 294 passent, 6 échouent : les six de la dette (coupe de tronc contournée, 480 ; vraie boucle, 481 ; exploration clairsemée, 600 ; les deux famines du tiers lointain, 602 et 603 ; « trésor : à deux nutriments … base de non-régression prise à 05807ab », 2141) ; aucune allocation R2 intermittente ; 26 min 46 s | `nice -n 19 npm test` |
| vérificateur du dépôt (5019d29) | « 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « 1 lieu livré, 0 clé changée » ; « 226 fichiers, syntaxe correcte » | `nice -n 19 npm run verifier` |

## 5. Captures

Dossier `docs/v2/j3/ui-u1/captures/final-2/` : 39 images et `captures.md` (pour chacune : le lieu, le tic, le relevé, ce
que je vois, les textes du DOM). Ce que j'y vois, en bref :

- **Le détour, première minute** (`detour-03-debut`, `detour-09-minute-10s` à `detour-18-minute-60s`) : la Menace
  « Scalpel dans 5:59 » puis 5:49 … 4:59, sous l'Objectif de quatre lignes, sans le toucher ; la parade dite dès le tic 0.
  Une phrase juste sur ce qui menace se tire de l'écran du tic 0.
- **Le détour, la suite** : la bulle Cœur repu sur l'épingle (`detour-21`), la feuille de l'épingle et son [Poussée]
  (`detour-24`), le marqueur du scalpel au tic 1 800 (`detour-25`), la carte de lecture hors des panneaux
  (`detour-34`, `detour-1400-27`), les crans avec leur effet et « en cours » (`detour-39`, `detour-1400-32`), la bulle
  Délié sur la branche coupée (`detour-42`, `detour-1400-35`), la fin (`detour-43`).
- **Premier contact** : Azur montrée au tic 0 (`contact-03-debut`), la ligne de début au tic 10 (`contact-04`), le repère
  toute la première minute (`contact-07` à `contact-13`), la feuille Traiter avec l'Humeur et la Vigilance dites
  (`contact-29`), « ▶ Jouer » dans son bouton, la fin « Tu as dévoré Azur. » (`contact-30`).
- **Éveil, La lampe** : l'addition nommée ; la carte de fin de l'acte sans bulle par-dessus (`lampe-30`) ; les crans à
  « en cours » (`lampe-26`). Restent : « Vigilance 8/6 », « grains » au carnet d'Éveil et de La lampe.
- **Ce qui reste de travers** (vu à l'œil, non relevé) : la pastille « Épingle » sur l'étiquette de l'objectif
  (`detour-24`) ; l'étiquette « Cœur affamé → flocon » sous la Menace (`lampe-15`).

## 6. Lignes de registre à verser

(Décision 126 : `taches.md`, `criteres.json`, `criteres.md` et `batteries/budget.md` ne sont pas touchés ici.)

- `taches.md`, lot U1 : « u1e — décision 138 (a) menace du Détour dès le tic 0 (8713958) ; (b) Premier contact lisible
  au début (85685d8) ; (c) les incompréhensions de la relecture finale (899a8c9, d921ff9, ffb969f, 5019d29) ; (d) relevé
  du banc : carte de lecture, loupe, cartes pleines, textes hors de leur bouton (a806a25, c9cdf23, ffb969f) ; banc final-2
  (`captures/final-2/`) : 157 captures, 0 coupé, 0 chevauchement. Reste (e), le second relecteur neuf. »
- Registre des écarts de la logique (à porter au lot qui tient `src/logique`) : « champ 23, bit 2 « dévorée »
  (`SO_DEVOREE`, `trame-format.js`) : jamais écrit par `trame.js` (l. 528 : vivant, épargnée, à merci) ; après Dévorer,
  Azur n'a plus de cellule et sa ligne est VIDE. L'écran suit l'événement `devore` (U1e). »
- Registre du banc : « le relevé ne compte pas les étiquettes peintes sur la toile (`lentilles.js`) contre les places du
  bandeau ; deux cas vus au banc final-2 (`detour-24`, `lampe-15`). »
- Registre des critères (à verser par qui tient `criteres.json`) : « J2-38 rejoué à 5019d29 (U1e) : Le détour, Premier
  contact et La lampe, 10 victoires sur 10 chacun, 10 dans le seuil ; gestes du Dédale par l'écran 10 sur 10, refus de
  notion 0, écarts à l'ombre 0. »

## 7. Ce qui va au directeur

**Choix 1 — la date de la menace du Détour au tic 0.** Le relecteur proposait « dans 3:00 » (l'annonce du scalpel, tic
1 799) ; l'écran dit « Scalpel dans 5:59 », la date du premier prélèvement (tic 3 599), celle où il coupe. Proposition :
garder 5:59, parce que c'est l'instant de la coupe et qu'au tic 1 800 l'annonce compte vers ce même instant (capture
`detour-25` : « ✂ Scalpel 2:59 », « Le scalpel coupera ici dans 2:59. ») ; le compte ne repart donc pas en arrière. Mesure : `menace-u1e` (3 essais).

**Choix 2 — les dates du scalpel et le départ d'Azur passent par `ecranDuLieu`** (`src/jeu/page.js`, données du lieu),
pas par la trame. La trame ne porte l'annonce qu'au tic 1 799. Proposition : garder ; sinon, une ligne au champ 26 dès le
tic 0, à décider côté logique.

**Choix 3 — pas de panneau Menace pour Azur au début de Premier contact.** La menace est dite par la ligne de début
(« Elle peut te mordre et te délier ») et l'issue de l'Objectif ; le panneau Menace vient avec le télégraphe d'une
Morsure, comme avant. Proposition : garder.

**Choix 4 — « flocon » au Détour seulement.** Les lignes d'Éveil (« Trois grains … »), de La lampe (« le grain riche »,
`lampe.intervention`) et du Dédale gardent « grain » (exception `commun` de `carnet-acte1`). Proposition : « flocon »
partout, dans un lot de textes, avec la refonte des essais de comptes.

**Choix 5 — la bulle Délié sur la part déliée** (écart à `detour-4-pc-milieu-1400`, qui la mettait sous l'Économie).
Proposition : garder (relecture Contact 9).

**Choix 6 — l'effet écrit sur les trois crans du chemin seulement.** Curiosité et Garde portent « en cours » et leurs
chiffres, sans effet en mots. Proposition : leurs effets dans un lot suivant, avec les textes de La lampe.

**Choix 7 — le bit « dévorée » du champ 23.** Il est documenté (`SO_DEVOREE = 4`) mais jamais écrit ; l'écran suit
l'événement `devore`. Proposition : l'écrire côté logique, ou retirer le bit de la doc ; l'écran marche dans les deux cas
(`suivreAzur` lit l'un et l'autre).

**Choix 8 — les mots courts.** « ▶ Jouer » (pas « Reprendre », 9 signes qui sortent du bouton de 56 px) ; la condition
du Détour « Coupé : relie-le en 1:30. » et l'issue « Prélèvement : une coupe. » (27 signes au plus pour tenir une ligne
à 19 px en 1400 × 966). L'autre voie : une place d'Objectif plus haute en 1400 × 966, et des phrases plus longues.
Proposition : garder les mots courts ; la Menace, juste dessous, dit « Scalpel » et « Il coupera ton chemin le plus
passant ». Le « 1:30 » est écrit dans le texte (comme `PRELEVEMENTS_DETOUR`), pas lu de `objectif.duree`.

**Choix 9 — les étiquettes de toile sous un panneau ou sous la pastille de sélection.** Le relevé ne les compte pas ; deux cas à l'œil
(`detour-24`, `lampe-15`). Proposition : un lot qui étend `cederAuxPuces` aux places du bandeau et à la pastille de
sélection, et le relevé aux étiquettes de toile.

**Choix 10 — « ◷ × 0 » au banc.** Le banc joue à la vitesse 0 (il avance la partie lui-même) ; le bouton du temps le dit.
Proposition : garder (c'est la vitesse vraie).

## 8. Corrections après contre-épreuve

Contre-épreuve : `contre-u1e.md` (076241e), **renvoyée** (M1 majeur ; m1 à m5 mineurs). Les corrections tiennent en neuf
commits, l'essai toujours avant son code et commis seul :

| commit | genre | fichiers |
| --- | --- | --- |
| 56a20ee | essai M1 | `tests/carte-flocon-u1e.test.mjs` (neuf) |
| 2312b81 | essai M1 corrigé avant son code | `tests/carte-flocon-u1e.test.mjs` |
| 36d2265 | code M1 | `src/interface/hud.js`, `src/jeu/principal.js` |
| 8b7f56a | essai m3 | `tests/carte-panneaux-u1e.test.mjs` |
| 7d7e846 | essai m1 | `tests/azur-repere-u1e.test.mjs` (neuf) |
| f2f8744 | code m1 | `src/interface/vue-ecran.js`, `src/jeu/principal.js` |
| a980ec5 | essai m2 | `tests/banc-chevauchements-u1e.test.mjs` |
| a697c26 | code m2 | `tools/banc/ui-u1-captures.mjs` |
| a327d10 | m5 (commentaires) | `src/interface/hud.js`, `src/interface/textes/acte1.js` |

Aucun commit ne touche `src/logique` (décision 125 b) ; aucun essai n'est ôté, sauté ni affaibli (les essais existants
ne gagnent que des cas ; la seule refonte, 2312b81, cite sa forme d'avant dans l'essai).

### 8.1 Défaut par défaut

| défaut | rejoué | essai vu échouer | code | état |
| --- | --- | --- | --- | --- |
| **M1** carte de lecture sur le flocon 2 en 823 × 707 | sonde jetable sur `tests/donnees/u1e-banc-detour-823-t3160.json` : doigt (289, 199), loupe (393, 199), carte (481, 223) 240 × 122 ; flocons 0, 1, 2, 3 à 123, **200**, **0** et 129 px de la carte ; zone de menace (479, 171) 146 × 88 sous la loupe — la reproduction de la contre-épreuve, au pixel | 56a20ee : 1 sur 2, « 250 fautes, dont 0 en 1400 × 966 » (« le centre du flocon 2 (555, 236) dans la carte (481, 223) », « la loupe (393, 199) sur la menace (479, 171) »). 2312b81 : la loupe tenue pour un disque au test du doigt couvert (forme d'avant citée : `!coupe(carte, doigt) && !coupe(lo, doigt)`), vu échouer sur le code d'avant de même (250 fautes) | 36d2265 : `placeLoupeEtCarteU1` choisit loupe et carte ensemble ; la loupe compte les menaces (`POIDS_MENACE_LOUPE`) et les autres flocons sous elle ; la carte compte les autres centres de flocon (`POIDS_FLOCON`) et l'écart au flocon lu (`coutFlocons`) ; places neuves de la carte contre le doigt ; `s.flocons` passe au HUD (`entreeHud.flocons`). Carte en (273, 215), à 17 px du flocon 1 (0 : 93, 2 : 42, 3 : 115 px) ; 1400 × 966 inchangé (carte (204, 347)) | corrigé ; la place de la loupe au directeur (§ 8.4 a) |
| **m1** repère « Azur » après Dévorer | `j2-contact-g2.json` rejoué trame par trame : Azur vue au tic 844, dévorée au tic 3 240 ; à cette trame `etatAzur` = −1, aucune cellule, choix `devoree`, et la scène pose le repère | 7d7e846 : 1 sur 2 (`repereAzur` absent ; l'essai fixe d'abord que le départ passé tel quel pose le repère) | f2f8744 : `repereAzur(vue, suivi, depart)` (`vue-ecran.js`) rend `null` pour le choix `devoree` ou `aucune`, ou quand Azur a été vue et que sa ligne du champ 23 est vide ; `principal.js` le passe à la scène | corrigé ; la règle d'Azur vivante cachée de nouveau au directeur (§ 8.4 b) |
| **m2** débord hors du bouton non essayé (M15 survit) | à 076241e, `if (false)` dans `RELEVE` : `banc-chevauchements-u1e` 2 sur 2 passent | a980ec5 : 2 sur 3 (`debordeBouton` absent) ; cas tirés du banc final-2 (« Reprendre » hors du bouton de 56 px, « Jouer » dedans, tolérance d'un px) | a697c26 : `debordeBouton(texte, bouton)` exportée par le banc ; `RELEVE` embarque sa source (`debordeBouton.toString()`) et décide le débord par elle | corrigé |
| **m3** loupe de `carteDe` non essayée (M22 survit) | à 076241e, sous M22, 56 sur 56 passent (carte-panneaux, ui-u1, hud, chevauchements-u1) | 8b7f56a : sous M22, 296 fautes (en 823 × 707 la loupe en (209, 15) coupe l'Objectif et la Menace) ; sans la mutation, 5 sur 5 | aucun : le code était juste, l'essai garde le chemin (`modeleHud` sans sortie) | corrigé (essai) |
| **m4** ligne de registre hors table | — | — | § 8.5 : la ligne en table, de 218d5e0 à a327d10 | corrigé |
| **m5** commentaires d'avant | `grep` : « Reprendre » au-dessus de `VITESSE_U1` ; « × 1 », « pause », « (reprendre) » au-dessus de `SIGNES_BOUTONS` | sans essai (commentaires seuls) | a327d10 : « ▶ Jouer » et « ◷ × 0 », la forme d'avant citée | corrigé |

### 8.2 Mutations

Une à la fois, sur une copie jetable de a327d10 (`mutations.py`, cinq fichiers : `carte-flocon-u1e`,
`carte-panneaux-u1e`, `azur-repere-u1e`, `contact-debut-u1e`, `banc-chevauchements-u1e`) ; nombre d'essais en échec :

| mutation | prise |
| --- | --- |
| MA la carte sans les flocons | 1 |
| MB la loupe sans les menaces | 1 |
| MC la première loupe seule (la forme d'avant de `placeLoupe`) | 5 |
| MD sans les places contre le doigt | 1 |
| ME le flocon lu jamais reconnu | 1 |
| MF `repereAzur` rend toujours le départ | 1 |
| MG sans la ligne vide après « vue » | 1 |
| MH `debordeBouton` toujours faux | 1 |
| MI = M15 de la contre-épreuve (`if (false)` dans `RELEVE`) | 1 |
| M22 de la contre-épreuve (la loupe de `carteDe` au-dessus du doigt) | 2 |

Toutes prises ; aucune ne survit.

### 8.3 Bancs rejoués à a327d10

| banc | captures | chevauchements | coupés | pas | erreurs | fin |
| --- | --- | --- | --- | --- | --- | --- |
| Le détour 823 × 707 | 36 | 0 | 0 | 14 px | 0 | tic 6 290 ; `feuille-gisement` : carte (273, 215), loupe (429, 339) |
| Le détour 1400 × 966 | 35 | 0 | 0 | 19 px | 0 | tic 6 290 ; carte (204, 347), loupe (452, 87) |
| Premier contact 823 × 707, MINUTE=1 | 29 | 0 | 0 | 14 px | 0 | tic 2 880 « Tu as dévoré Azur. » |

Captures gardées dans `captures/corrections-u1e/` : `detour-27-feuille-gisement.png` (823 : la carte sous le doigt,
à côté du flocon 1, aucun autre flocon dessous ; la loupe en bas, hors du scalpel), `detour-1400-26-feuille-gisement.png`,
`contact-03-debut.png` (le repère « Azur » au début, gardé), `contact-29-fin.png` (après Dévorer : plus de repère sous le
voile). Je les ai regardées. (Les loupes du banc diffèrent de celles de l'essai : le banc lit le doigt et la caméra de
sa partie, pas la trame figée.)

### 8.4 Au directeur

**(a) La loupe loin du doigt en 823 × 707.** Pour tenir l'attendu de M1 (carte sans autre flocon, flocon lu le plus
proche, ni carte ni loupe sur une menace ni sur un panneau), la loupe part en (509, 419) sur la trame de l'essai, à
environ 310 px du doigt, à côté du flocon objectif 3. Une recherche exhaustive jetable (`brute2.py`, toutes les places
de loupe à 230 px du doigt au plus, chaque carte possible) ne trouve **aucune** paire propre : au mieux la loupe couvre
le flocon 3, ou la carte ou la loupe mord la zone du scalpel. Plus loin, une paire propre existe (celle prise). En
1400 × 966 rien ne change. Proposition : garder (la carte, elle, est contre le doigt et le flocon lu) ; si la loupe
lointaine gêne à la relecture, un trait de la loupe au doigt dans un lot suivant. L'autre lecture de la contre-épreuve
(« carte adjacente à la loupe ») n'est pas tenable ici sans couvrir la menace.

**(b) Le repère d'Azur vivante cachée de nouveau.** La contre-épreuve écrit « plus de repère une fois Azur vue ou
morte » ; j'ai gardé le repère pour Azur vue puis cachée de nouveau (vivante, sans cellule révélée), parce que l'essai
de `contact-debut-u1e` le demande et que 138 (b) dit le repère « si elle n'est pas révélée ». Il s'arrête une fois Azur
dévorée (choix `devoree`), écartée (`aucune`) ou sa ligne vide après l'avoir vue. Proposition : garder ; sinon, une
ligne dans `repereAzur` (`s.org >= 0` suffit) et l'essai de `contact-debut-u1e` à refondre.

**(c) Le coût du placement, sous charge.** `mesure-cout.mjs`, sous charge : 0,852 ms par carte en 823 × 707 avec les
flocons, contre 0,113 ms sans ; 0,039 contre 0,020 ms en 1400 × 966. Le calcul n'est refait que par `lectureGardee`
(changement de tic, de caméra ou de doigt), pas à chaque image. Proposition : garder ; un budget d'écran à fixer si le
directeur le veut.

**(d) La loupe est un disque dans l'essai.** Le test « le doigt sous rien » mesure la loupe comme un disque de rayon 80,
pas comme son carré englobant (2312b81, avant le code) : une loupe posée en biais ne couvre pas le doigt même si son
carré le fait. Proposition : garder ; c'est ce que l'œil voit.

### 8.5 Ligne de registre (m4)

À verser dans `taches.md` (décision 126 : pas touché ici), lot U1, en remplacement de la phrase du § 6 et de la ligne du
§ 6 de `contre-u1e.md` pour la tâche (la ligne « contre-épreuve » de `contre-u1e.md` reste telle quelle) :

```
| tâche | U1 | U1e : étape u1e du lot U1 (décision 138 a à d) : (a) le panneau Menace du Détour dès le tic 0 (ecranDuLieu) ; (b) Premier contact : repère d'Azur dès le tic 0, ligne contact.debut, issue de 0:00 ; (c) les incompréhensions de la relecture finale ; (d) le relevé du banc compte la carte de lecture, la loupe, les cartes pleines et les textes hors de leur bouton ; banc final-2 (captures/final-2). Non fait : (e). Corrections après contre-épreuve (contre-u1e.md) : M1 la carte de lecture près du flocon lu, sans autre flocon, loupe et carte choisies ensemble, la loupe hors des menaces (carte-flocon-u1e) ; m1 plus de repère d'Azur une fois dévorée ou morte (repereAzur, azur-repere-u1e) ; m2 debordeBouton essayé sous Node ; m3 le chemin carteDe essayé ; m4 cette ligne ; m5 commentaires | agent du lot U1e | 218d5e0 | a327d10 (et e4c6b83, 7d3c76e : captures et rapport ; corrections : essais 56a20ee, 2312b81, 8b7f56a, 7d7e846, a980ec5, code 36d2265, f2f8744, a697c26, a327d10 ; puis le commit du rapport des corrections) | — | à contre-éprouver | au directeur : lot-u1e.md § 7 et § 8.4 | docs/v2/j3/ui-u1/lot-u1e.md |
```

### 8.6 Vérifications à a327d10

| vérification | commande | résultat |
| --- | --- | --- |
| npm test | `nice -n 19 npm test` | 2 306 essais, 2 300 passent ; échouent les six de la dette seuls (486 et 487 coupe de tronc et vraie boucle, 606 exploration clairsemée, 608 et 609 les deux famines du tiers lointain, 2147 « trésor : à deux nutriments ») ; 1 654 s sous charge (une autre suite tournait en même temps) |
| verifier | `nice -n 19 npm run verifier` | code 0 ; 226 fichiers, syntaxe correcte |
| suites voisines | carte-panneaux, ui-u1, hud, chevauchements-u1, ecran-allocations, banc-chevauchements, relecture, bulle-carte-pleine, frontiere, page-j2, bulle-panneaux-u1d, textes-u1d, hud-acte2 ; azur-repere, contact-debut ; boutons-u1d, textes-j2, relecture-u1e, lexique | 137 sur 137 après M1 ; 67 sur 67 après m1 ; 31 sur 31 après m5 |
| J3-111 | copie jetable de a327d10 : `taches.md` plus les lignes U1 (U1a à 79f6638, U1d à 77fbac0, les contre-épreuves à leur commit, dont 076241e, et la ligne U1e du § 8.5) ; `nice -n 19 node tools/verif-j3.mjs --taches --base 63f7fb1` | code 1 : 43 « commit absent » hors U1 (même lecture que la contre-épreuve), **aucune violation U1** ; U1e en attente (contre-épreuve renvoyée) ; `taches.md` rendu tel quel |
