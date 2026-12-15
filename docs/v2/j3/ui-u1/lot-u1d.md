# Lot U1d du J3 — étape u1d du lot U1 (chevauchements, textes, boutons ; banc final)

Branche `ui-u1`, partie de 43f0083 (fin d'u1c). Source : l'audit de conception (`audit-design.md`, § 3.3, § 3.4, § 5,
tâches U1-12 à U1-14, dans l'ordre du § 5) et ses maquettes (`maquettes/detour-1-debut-823`, `detour-2-scalpel-823`,
`detour-4-pc-milieu-1400`, `contact-1-azur-823`), dans le dossier de travail `plasmode-v2/travail/ui-u1/` du projet ; le
Choix 8 du lot U1c (la borne de l'Humeur dans la feuille de la rivale) ; décision 127 (a)(b) pour le banc final. Chaque
tâche : l'essai sous Node d'abord, vu échouer et commis seul, puis le code dans un autre commit, puis le banc rejoué sur
des lieux nommés, ses captures regardées et comparées à la maquette. Interface seulement : aucun fichier de
`src/logique` ne change (`git diff --stat 43f0083..HEAD` : `src/interface/{ecran-j2,hud,lentilles}.js`,
`src/interface/textes/{acte1,acte2,eveil}.js`, `src/jeu/{page,principal}.js` et des essais). L'écran ne lit que la trame
(`tests/frontiere.test.mjs` passe).

## 1. Fait

| Tâche | Essai (vu échouer) | Code | Ce qui change |
|---|---|---|---|
| U1-12 | a358077 (le fichier ne se charge pas : `PAS_EVITER`, `zonesMenace`, `rectanglesToile`, `cederAuxPuces` absents de `lentilles.js`), corrigé avant le code en fd32200 (Éveil prend les puces du J1 ; dix trames complétées pour un lieu sans quatre apparitions ; la carte de lecture exigée pour tout doigt hors de la menace — la forme d'avant ne testait aucun doigt en 823 ; le point « sans menace » dans le disque en 1400) | c8b169d | `lentilles.js` : sous u1, un ordre de priorité de la toile, `PRIORITES_TOILE` = menace, objectif, cœur, Azur, puce, lentille ; une étiquette plus faible qui coupe une plus forte s'écarte de `PAS_EVITER` = 18 px × e vers l'extérieur, puis se cache ; les chiffres de Flux cèdent aux puces (`cederAuxPuces`) ; `zonesMenace` et `rectanglesToile` pour le HUD, les essais et le banc. `hud.js` : les puces évitent les étiquettes fortes et la bulle, se cachent faute de place ; la carte de lecture (`carteDe`, `carteDans`) prend d'abord le côté du disque opposé à la menace la plus proche, sans la couvrir ; `placePouls` monte le panneau Pouls quand une menace coupe sa place. `ecran-j2.js`, `principal.js` : le panneau Pouls à sa place calculée ; le modèle du HUD fait entre la scène et son tracé. Deux objets du module qui faisaient allouer 2,9 Kio puis 160 octets par redessin retirés (`tests/ecran-allocations.test.mjs` passe). |
| U1-13 | a44fd3f (0 réussi, 4 échecs : « undefined !== 1 », le champ `mots` absent ; « il freine le plus à 12 cellules en amont »), corrigé avant le code en 026328a (milliers séparés par U+00A0 comme `textes/structures.js` ; la grille des cellules saute flocons et taches ; crans cherchés par `data-nom` ; le signe nul « ± » — l'ancienne forme donnait « ± 00,0 » ; rejoué sur a44fd3f : 0 réussi, 4 échecs) | 1fa4fd2, puis 3e3813a (vu au banc) | Sous u1, la carte de lecture commence par une ligne en mots à 16 px gras (`data-mots="1"`, `--t-mots`) : « Flocon moyen, tenu : 668 S restent » puis « 8 S par pouls » (champ 14) ; une cellule dit « Veine de ton corps » puis ses chiffres, sans « concentration » ni « calibre ». Chaque cran du panneau Pouls porte son nom (16 px gras) puis ses chiffres (14 px) : « Franc » / « veines + 3,0 S par pouls » (écart au cran tenu, champ 29), « Curiosité 1 » / « tissu 4,2 S par pouls · 14 cellules en quête », « Garde Forte » / « cœur 4,2 S par pouls ». La feuille d'une structure dit « il ralentit surtout à 12 cellules d'ici, côté flocon » au lieu de « en amont » (`phraseCauseU1`). La feuille d'une rivale dit « Humeur + 2 · au plus + 5 » (Choix 8 du lot U1c, `HUMEUR_BORNE`). 3e3813a : au banc (`lampe-26-pouls`, 823), la seconde ligne de Curiosité débordait sous le cran (crans de 52 à 61 px) : le cran passe à 54 px × e (nom 18 px de ligne, chiffres 15 px, marges de 3 px). Hors de u1 rien ne change. |
| U1-14 | ab6cb8a (0 réussi, 2 échecs : lentille sans signe ni mot ; l'aide d'Éveil donne les huit gestes) | 862ce5c | Sous u1, chaque bouton de coin porte un signe (18 px, `--t-gros`) et un mot (14 px), `SIGNES_BOUTONS` de `textes/acte1.js` : « ◎ Lentille », « ⊕ Zoom », « ⊖ Zoom », « ❚❚ Pause » (« ▶ Pause » en pause, `aria-pressed`, fond or), le bouton du temps « ▶ » et sa vitesse (« × 1 », « pause » quand la vitesse est nulle), « ♥ Pouls », « ⟋ Lame ». L'aide des gestes (`aideGestes(notions, { pioche })`, `textes/acte2.js`) ne montre un geste de l'acte I que si une notion du lieu l'ouvre (`NOTIONS_GESTES_ACTE_I`) ; la pioche suit le champ `pioche` du lieu (vrai dans `lampe.json` et `dedale.json`), que `carteTitre()` (`src/jeu/page.js`) passe désormais. Éveil : Appel, Appel sur un flocon, feuille, lecture ; ni Morsure ni Lame. Hors de u1, les textes d'avant. |

Essais neufs : `tests/chevauchements-u1.test.mjs` (5), `tests/textes-u1d.test.mjs` (4), `tests/boutons-u1d.test.mjs` (2).
Refontes d'essais existants, faites dans le commit de l'essai (ab6cb8a), leurs formes d'avant citées en commentaire :
`tests/carnet-acte2.test.mjs` (I5-dédale 7 : `aideGestes([])` donnait tout l'acte I ; il donne la feuille et la lecture ;
le Dédale passe `{ pioche: dedale.pioche }`) et `tests/ecran-j2.test.mjs` (décision 93 a : la carte de titre de l'essai
porte toutes les notions de l'acte I et la pioche, pour que chaque geste s'écrive encore). Aucun essai n'est sauté,
affaibli, renommé ni retiré.

## 2. Non fait

- **Le seuil « aucun rectangle plus faible sur un plus fort » ne tient pas sur 4 captures du Détour en 1400 × 966** :
  la bulle « Cœur repu » (308, 13, 365 × 127) couvre de 4 px le bord droit du panneau Objectif (12, 12, 300 × 178), au
  tic 1 320 (`final/detour-1400-14-bulle-repu` et les trois captures suivantes du même tic). Le même banc rejoué à la
  base 43f0083 (worktree jetable) relève le même chevauchement aux mêmes 4 captures : il précède U1d. `placeBulle`
  (u1c) prend la place qui couvre le moins quand aucune n'est libre ; sur la capture, toute autre place couvrirait le
  carré du cœur ou le tronc. Pas corrigé : la règle à prendre (bulle plus étroite, ou glisser hors d'un panneau même au
  prix du point) est au directeur, § 7, point 1.
- **L'allocation d'un redessin sous u1** (étiquettes évitées, carte de lecture en mots, crans en deux lignes, boutons à
  deux spans) n'est pas mesurée à part : `tests/ecran-allocations.test.mjs` passe (il mesurait 2,9 Kio par redessin
  avant le retrait des deux objets du module, puis le même chiffre que la base), mais son écran n'est pas u1.
- **« Cœur d'Azur · 0:17 » sur la toile** (Choix 7 du lot U1c) : non fait, aucune tâche U1-12 à U1-14 ne la nomme ;
  toujours au directeur.
- **Les numéros des captures de l'audit** (detour-20, -23, -25, -32, lampe-24) ne désignent plus les mêmes instants :
  le banc numérote dans l'ordre où il capture, et ses captures ont changé depuis l'audit. J'ai regardé les instants
  nommés par l'audit sous leurs numéros d'aujourd'hui (§ 5).

## 3. Écarts à la maquette (et pourquoi)

1. **La carte de lecture d'un flocon** (`u1-13/detour-29-feuille-gisement`, `final/detour-28-feuille-gisement`) : la
   ligne « Flocon moyen, tenu : 668 S restent » passe sur deux lignes dans la carte de 240 px (16 px gras) ; la
   maquette la tient sur une. Je n'ai pas élargi la carte (place de `carteDans`, mesurée par U1-12).
2. **La « concentration » n'est plus sur la carte d'une cellule** sous u1 (mot du moteur, interdit par U1-13) ; le
   chiffre reste lisible sous Flux.
3. **Le cran dit l'écart au cran tenu** (« veines + 3,0 S par pouls », « veines ± 0,0 S par pouls » pour le cran
   tenu), comme l'exemple de l'audit, et non le débit absolu des veines.
4. **Le chiffre de la lentille sous la cible de la lampe se cache** (`u1-12/lampe-24-lentille-flux` contre
   `avant-lampe-24-lentille-flux` : « 1 404 S » dans l'anneau de la lampe disparaît) : il coupe la menace et n'a pas de
   place à 18 px. C'est la règle d'U1-12 ; l'information se perd pendant la lampe.
5. **Le panneau Pouls monte au-dessus de la lampe** (`final/lampe-26-pouls`) : la place d'avant couvrait la cible de la
   lampe ; la nouvelle couvre une part du corps et du tronc (le panneau est opaque).
6. **« ⊖ Zoom » à gauche de « ⊕ Zoom »** (`final/detour-03-debut`) : les places `moins` (711, 595) et `plus` (767, 595)
   de `disposition()` d'u1a ; la maquette `detour-1-debut-823` montre ⊕ à gauche. Je n'ai pas permuté les places
   (essais d'u1a). Choix, § 7.
7. **Le mot du bouton du temps est « pause » au banc** : le banc tourne à `vitesse=0` ; en jeu, « × 1 » (essai
   `boutons-u1d`, et la maquette).
8. **La loupe couvre le coin du panneau Objectif** (`final/detour-28-feuille-gisement`, la loupe en haut à gauche) :
   déjà ainsi avant U1d (`u1-12/avant-detour-29-feuille-gisement`) ; la loupe n'entre pas dans l'ordre d'U1-12.
9. **Bulle Cœur repu sur l'Objectif en 1400** : § 2.

## 4. Mesures

Toutes les commandes tournent sous `nice -n 19`, **sous charge** (un banc et la suite, ou deux bancs, à la fois, plus
d'autres sessions sur 4 cœurs partagés) : aucune durée n'est une mesure du jeu. `<O>` est un dossier de travail hors du
dépôt.

| Quoi | Valeur | Commande |
|---|---|---|
| tailles de texte de `disposition()` | 823 × 707 : texte 14, titre 16, gros 18, bouton 56 ; 1400 × 966 : texte 19, titre 22, gros 24, bouton 72 | `node -e` sur `disposition(823, 707, { u1: true, j2: true })` et `(1400, 966, …)` |
| essais du lot et voisins | chevauchements-u1 5, textes-u1d 4, boutons-u1d 2, frontière, allocations de l'écran : 43 sur 43 à 3e3813a ; 34 fichiers voisins (dont verifier-ecran, page-acte2, scripte-ecran-j2) 306 sur 306 à 862ce5c ; textes-u1d, ecran-j2, merci-u1, hud-j2 40 sur 40 à 3e3813a | `nice -n 19 node --test --test-concurrency=1 tests/<fichiers>` |
| banc final, Éveil 823 × 707 (862ce5c) | 18 captures, fin au tic 1 360 ; plus petit texte 14 px ; 0 texte coupé ; 0 chevauchement ; 0 erreur | `LIEU=eveil SORTIE=<O>/final-eveil nice -n 19 node tools/conteneur.mjs tools/banc/ui-u1-captures.mjs --largeur 823 --hauteur 707 --attente 3000 --requete "mute&touch&banc&campagne=1&lieu=eveil&graine=2&automate=scripte&vitesse=0&dpr=0.5"` |
| banc final, Le détour 823 × 707 (3e3813a) | 37 captures, fin au tic 6 290 ; 14 px ; 0 coupé ; 0 chevauchement ; 0 erreur | même banc, `LIEU=detour` |
| banc final, Premier contact 823 × 707 (862ce5c) | 23 captures, fin au tic 2 880 ; 14 px ; 0 coupé ; 0 chevauchement ; 0 erreur | même banc, `LIEU=contact` |
| banc final, La lampe 823 × 707 (3e3813a) | 30 captures, fin au tic 4 490 ; 14 px ; 0 coupé ; 0 chevauchement ; 0 erreur | même banc, `LIEU=lampe` |
| banc final, Le détour 1400 × 966 (3e3813a) | 37 captures, fin au tic 6 290 ; 19 px ; 0 coupé ; 4 chevauchements, tous `objectif`/`bulle` 4 × 127 px au tic 1 320 ; 0 erreur | même banc, `LIEU=detour`, `--largeur 1400 --hauteur 966` |
| même banc à la base 43f0083 | 37 captures ; 19 px ; les mêmes 4 chevauchements `objectif`/`bulle` 4 × 127 px au tic 1 320 | même commande dans un worktree détaché à 43f0083 |
| bouton sur le carnet | 0 sur les 145 captures (le relevé `chevauchements` compte le carnet et les boutons de coin) | relevé du banc |
| J2-38, 10 graines, Scripté | Le détour 10/10 (6 290 tics chacune) ; Premier contact 10/10 (4 020, 3 240, 2 940, 3 060, 3 300, 3 120, 3 240, 2 940, 4 620, 2 940) ; La lampe 10/10 (4 550, 5 020, 4 690, 4 770, 4 590, 4 910, 4 410, 4 560, 4 810, 4 450) | `nice -n 19 node tools/arene.mjs --critere J2-38 --lieu <lieu> --variante scripte --graines 1-10 --sortie <O>/j238-<lieu>.jsonl` |
| gestes du Dédale, 10 graines | 10/10 gagnées, tics 5 760, 5 920, 6 320, 5 910, 6 170, 6 180, 5 970, 6 090, 6 210, 6 620 (médiane 6 130) ; refus de notion 0 ; commandes directes 0 ; écarts d'ombre 0 ; 85,6 s sous charge | `nice -n 19 node tools/sondes/dedale-ecran-l24.mjs --graines 1-10 --json` |
| vérificateur de l'écran | code 0 ; Dédale graine 1 gagnée au tic 5 760, 0 refus de notion ; « tous les seuils tiennent » | `nice -n 19 npm run verifier-ecran` |
| suite complète, vérificateur | voir § 8 | `nice -n 19 npm test`, `nice -n 19 npm run verifier` |

## 5. Captures (regardées une à une)

Chemins sous `docs/v2/j3/ui-u1/captures/`. Banc à 823 × 707 sauf mention, partie du Scripté, graine 2. `avant-*` : le
même banc à la base 43f0083. `final/captures.md` donne pour chaque capture finale le tic, le lieu et le texte du DOM.

Correspondance avec l'audit : son detour-23 (lentille Flux sous le scalpel) est aujourd'hui `detour-32-lentille-flux` ;
son detour-32 (`pc-feuille-gisement`, la carte d'un flocon au milieu de la partie) `detour-29-feuille-gisement` ; son lampe-24 (Pouls sur la
lampe) `lampe-26-pouls` ; son detour-20 (carte d'un flocon) `detour-29-feuille-gisement` ; son detour-25 (crans)
`detour-34-pouls` (numéros du passage u1-12 et u1-13 ; le passage final en a un de moins : 28, 33).

**U1-12** (c8b169d) :
- `u1-12/detour-32-lentille-flux.png` contre `avant-…` : avant, le chiffre « 0 » de Flux était sous la plaque
  « Scalpel » et « + 28 S repu » dans le cercle de la menace ; après, le « 0 » est caché et « + 28 S repu » est sous le
  cercle, hors de lui. Comparée à `detour-2-scalpel-823` : la plaque du scalpel seule sur son cercle, comme la maquette.
- `u1-12/detour-29-feuille-gisement.png` contre `avant-…` : avant, la carte de lecture était sur le cercle du scalpel ;
  après, elle est sous lui, du côté opposé, sans le toucher.
- `u1-12/lampe-24-lentille-flux.png` contre `avant-…` : « 1 404 S » dans l'anneau de la lampe est caché (écart 4).
- `u1-12/lampe-26-pouls.png` contre `avant-…` : avant, le panneau Pouls couvrait la lampe ; après, il est au-dessus
  d'elle, la lampe et « Lampe 1:11 » libres ; il couvre une part du corps (écart 5).
- `u1-12/detour-34-pouls.png` : le panneau Pouls à sa place de feuille, le scalpel loin.

**U1-13** (1fa4fd2) :
- `u1-13/detour-29-feuille-gisement.png` contre `avant-…` : « Flocon moyen, tenu : 668 S restent » en gras, sur deux
  lignes, puis « 8 S par pouls », puis « Une de tes cellules y touche. » ; avant, la carte commençait par les chiffres.
  Comparée à la phrase de l'audit : mêmes mots, mêmes chiffres (écart 1).
- `u1-13/detour-30-feuille-troncon.png` : « Le débit vient de ton corps ; il ralentit surtout à 1 cellule d'ici, côté
  cœur, dans une veine. » ; ni « en amont » ni « calibre ».
- `u1-13/detour-34-pouls.png` contre `avant-…` : trois crans « Calme » / « veines ± 0,0 S par pouls », « Franc » /
  « veines + 3,0 S par pouls », « Fort » / « veines + 8,2 S par pouls » : l'exemple de l'audit (« Franc », « veines +
  3,0 S par pouls ») mot pour mot.
- `final/lampe-26-pouls.png` (3e3813a) : neuf crans, dont « Curiosité 1 » / « tissu 4,2 S par pouls · 14 cellules en
  quête » sur trois lignes, tenues dans le cran (avant 3e3813a, la troisième ligne débordait sous le cran).

**U1-14** (862ce5c) et banc final :
- `final/eveil-02-aide.png` : l'aide d'Éveil, quatre gestes (Appel, Appel sur un flocon, feuille, lecture) ; ni
  Morsure ni Lame ni pioche.
- `final/contact-02-aide.png` : l'aide de Premier contact, sept gestes, avec Morsure, Lame et Pouls, sans pioche.
- `final/detour-03-debut.png` : en bas à gauche « ♥ Pouls » et « ◎ Lentille » ; en bas à droite « ⊖ Zoom », « ⊕ Zoom »,
  « ❚❚ Pause », « ▶ pause » (écarts 6 et 7). Comparée à `detour-1-debut-823` : mêmes signes et mots, mêmes places,
  ⊕/⊖ permutés.
- `final/detour-20-menace.png` (tic 1 800) : la plaque « ✂ Scalpel 2:59 » sur son cercle, la bulle « Le scalpel coupera
  ici dans 2:59… » à droite en dessous, son trait vers le cercle ; l'étiquette « Objectif · flocon riche » sous son
  anneau ; rien ne se couvre.
- `final/detour-28-feuille-gisement.png` (tic 3 160) : la carte du flocon sous le cercle du scalpel, côté opposé ; la
  loupe couvre le coin du panneau Objectif (écart 8).
- `final/lampe-24-lentille-flux.png` (tic 3 600) : la légende Flux à gauche, les chiffres le long des veines, aucun sur
  la lampe ; « Cœur affamé → flocon » sous le chiffre « 8 », sans le couvrir ; « ⟋ Lame » en bas à droite.
- `final/contact-22-feuille-traiter.png` (tic 2 860) : temps arrêté, « ▶ Pause » pressé, sur fond or.
- `final/detour-1400-14-bulle-repu.png` (1400 × 966, tic 1 320) : la bulle « Cœur repu » touche le bord droit du panneau
  Objectif (§ 2) ; les boutons de coin à 72 px, « ♥ Pouls », « ◎ Lentille », « ⊖ Zoom », « ⊕ Zoom », « ❚❚ Pause ».
- `final/detour-37-fin.png`, `final/lampe-30-fin.png`, `final/contact-23-fin.png`, `final/eveil-18-fin.png` : les cartes
  de fin, rien de coupé.

## 6. Lignes de registre à verser (je ne touche pas aux registres)

Pour `docs/v2/j3/taches.md` :

```
| tâche | U1 | U1d : étape u1d du lot U1 (audit de conception, § 5, U1-12 à U1-14) : U1-12 un ordre de priorité de la toile (menace, objectif, cœur, Azur, puces, chiffres de lentille ; pas de 18 px puis cache), carte de lecture et panneau Pouls du côté opposé à la menace ; U1-13 les mots d'abord (carte de lecture 16 px puis chiffres 14 px, crans « Franc » / « veines + 3,0 S par pouls », sans « en amont », « calibre », « concentration » ; borne de l'Humeur dans la feuille de la rivale) ; U1-14 boutons de coin à signe et mot, aide des gestes filtrée par les notions du lieu ; banc final des quatre lieux en 823 × 707 et du Détour en 1400 × 966 (captures/final, captures.md). Non fait : bulle Cœur repu sur l'Objectif de 4 px en 1400 (déjà à la base) | agent du lot U1d | a358077 | 3e3813a (et le commit du rapport) | — | à contre-éprouver | au directeur : lot-u1d.md § 7 | docs/v2/j3/ui-u1/lot-u1d.md |
```

Pour `criteres.json` / `criteres.md` : aucun critère J3-nn n'est nommé par l'audit pour U1-12 à U1-14 ; je n'en ajoute
pas. Si le directeur en veut : « U1-12 : sur dix trames du banc par lieu, aucune étiquette de la toile de priorité plus
faible ne coupe une plus forte », commande `node --test tests/chevauchements-u1.test.mjs`, état passe, commit c8b169d ;
« U1-14 : l'aide d'Éveil n'a ni Morsure ni Lame », commande `node --test tests/boutons-u1d.test.mjs`, état passe, commit
862ce5c.

## 7. Au directeur (Choix, avec proposition)

1. **Bulle Cœur repu sur le panneau Objectif, 4 px, en 1400 × 966** (§ 2, présent depuis u1c). Proposition : quand
   aucune place n'est libre, la bulle glisse hors des panneaux fixes même si son bord touche le carré du point (le trait
   reste) ; essai d'abord sur la trame du tic 1 320 du Détour.
2. **L'ordre de priorité de la toile** (`PRIORITES_TOILE`) et le pas de 18 px sont ceux de l'audit ; une étiquette
   cachée perd son chiffre (écart 4, la lampe). Proposition : garder ; si le chiffre sous la lampe compte, le dire dans
   le panneau Menace.
3. **`NOTIONS_GESTES_ACTE_I`** (quelle notion ouvre quel geste de l'acte I : Appel et Appel sur un flocon ← `appel` ;
   Morsure ← `morsure` ; Lame ← `coupe` ; Pouls ← `cran`, `curiosite` ou `garde` ; feuille et lecture toujours ; pioche ←
   champ `pioche` du lieu). C'est une table neuve, déduite des notions de chaque lieu. Proposition : la verser au cahier
   des gestes.
4. **Le champ `pioche` du lieu passe par `carteTitre()`** (vrai pour La lampe et Le Dédale) ; il n'y avait pas de
   notion « pioche ». Proposition : garder le champ ; une notion si le cahier en veut une.
5. **Les mots des boutons** : « Zoom » pour ⊕ et ⊖, « Pause » pour ❚❚ et ▶, « × 1 » (ou « pause ») pour le temps, comme
   les maquettes. Proposition : garder.
6. **⊕ et ⊖ permutés par rapport à la maquette** (écart 6). Proposition : permuter les places `plus` et `moins` de
   `disposition()` sous u1 (⊕ à 711, ⊖ à 767), essai d'u1a refondu d'abord.
7. **Le cran dit l'écart au cran tenu** (écart 3). Proposition : garder (c'est l'exemple de l'audit).
8. **« Humeur + 2 · au plus + 5 »** dans la feuille de la rivale (Choix 8 d'u1c), `HUMEUR_BORNE` = 5 lu dans
   `textes/acte1.js`, pas dans la trame : la trame ne porte pas la borne. Proposition : garder ; la mettre dans la trame
   si la borne devient une donnée du lieu.
9. **« Cœur d'Azur · 0:17 »** (Choix 7 d'u1c) : toujours non fait. Proposition : une étiquette de la toile de rang
   « Azur », au champ 28, essai d'abord.

## 8. Suite complète, vérificateur

| Quoi | Valeur | Commande |
|---|---|---|
| suite complète, à 3e3813a (captures et rapport hors code) | 2 263 essais (2 252 à u1c, plus les 11 neufs), 2 257 passent, 6 échouent : les six de la dette (coupe de tronc contournée, 460 ; vraie boucle, 461 ; exploration clairsemée, 580 ; les deux famines du tiers lointain, 582 et 583 ; « trésor : à deux nutriments … base de non-régression prise à 05807ab », 2104 ; numéros décalés par les essais neufs placés avant eux) ; aucune allocation R2 intermittente | `nice -n 19 npm test` (1 126 s, sous charge) |
| vérificateur, à 3e3813a | code 0 ; « 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « 1 lieu livré, 0 clé changée, toutes inscrites » ; « 226 fichiers, syntaxe correcte » | `nice -n 19 npm run verifier` |

## 9. Corrections après contre-épreuve

Contre-épreuve : `contre-u1d.md` (272e996), verdict « non tenu » (M1 majeur, m1 à m6 mineurs). Chaque défaut rejoué ;
pour un défaut réel, l'essai d'abord, vu échouer, commis seul, puis le code dans un autre commit. Commits, sur 272e996 :
dc5fd15 (essai M1), f54498e (code M1), 226ec2e (essais m1, m2), 5301795 (essais m3, m4), 77fbac0 (m5, commentaires),
puis le commit de ce rapport. Diff : `src/interface/hud.js` (M1), `src/jeu/principal.js` et `tools/banc/substitut.mjs`
(commentaires de m5), des essais et une donnée d'essai ; rien dans `src/logique` (décision 125 b).

### 9.1 Défaut par défaut

| Défaut | Rejoué | Essai (vu échouer) | Code | État |
|---|---|---|---|---|
| **M1** bulle Cœur repu sur l'Objectif, 4 × 127 px, Détour 1400 × 966, tic 1 320 | reproduit à 272e996 : le banc arrêté au tic 1 320 (`ARRET=1320`, 1400 × 966) relève `objectif`/`bulle` 4 × 127 px | dc5fd15, `tests/bulle-panneaux-u1d.test.mjs` (3) sur la trame du banc (`tests/donnees/u1d-banc-detour-1400-t1320.json` : le journal du Scripté relevé par le banc, rejoué à la graine 1, voir § 9.3 ; la caméra posée sur deux points relevés, décalée de 0, ± 4, ± 8 px pour les ondes de la peau) ; plus une bulle ancrée sur chaque troisième cellule du disque (3 textes, 823 × 707 et 1400 × 966). À l'ancien code : 1 réussi, 2 échoués (15 décalages sur 25 sur l'Objectif ou la Menace ; 468 bulles sur un panneau en 823 × 707) | f54498e : dans `couvertureBulle`, un px² de panneau fixe pèse `POIDS_PANNEAU` = 10⁶ (plus que tout le reste qu'une bulle peut couvrir) ; si toutes les places des écarts 28, 70, 112 px × e coupent un panneau, `placeBulle` essaie les écarts `ECARTS_BULLE_LOIN` = 160, 220, 300, 400, 520 px × e (le trait suit). Forme d'avant citée en commentaire. Avec le seul poids, l'essai 3 relevait encore 222 bulles sur un panneau ; avec les deux, 0 | corrigé : 3 sur 3 ; le banc final rejoué (§ 9.2) : 0 chevauchement au Détour en 1400 × 966 ; la bulle passe en (753, 278), à droite du tronc (`captures/corrections/detour-1400-14-bulle-repu.png`) |
| **m1** mutations N2 (pas vers l'intérieur) et N5 (puce gardée sur une forte) survivent | rejouées sur une copie : elles passaient `chevauchements-u1` | 226ec2e, deux essais de `tests/chevauchements-u1.test.mjs` : N2 (sur les trames du banc, une étiquette écartée sous u1 est plus loin du centre de la toile que sans u1) ; N5 (une puce sous une forte de 400 × 400 est cachée ; posée sans forte ; une petite forte sur « dessus » l'envoie ailleurs). Vus échouer chacun sous sa mutation, et seulement sous elle | aucun : le code faisait déjà ce qu'ils demandent | corrigé (essais) |
| **m2** mutations O1 (Azur avant le cœur), E1, E2 (remise à zéro de `cachee` ôtée) survivent | rejouées : elles passaient | 226ec2e : O1 (une cellule d'Azur dont l'étiquette tombe sur la flèche du cœur : le cœur ne bouge pas, Azur s'écarte ou se cache) ; E1, E2 (une scène gardée d'une trame A, où la menace couvre l'étiquette de l'objectif et celle d'Azur, à une trame B sans menace : les deux reviennent, et `rectanglesToile` égale celui d'une scène neuve). O1 pris par O1, E1 et E2 par l'essai de la scène gardée | aucun | corrigé (essais) |
| **m3** 3e3813a (cran à 54 px × e) venu du banc sans essai | — | 5301795, `tests/textes-u1d.test.mjs` : la hauteur d'un cran en mots lue dans STYLE (marges 3 + 3, `.nom` 18, `.detail` 15, × e) tient dans le plus petit cran de `cransPouls`, et `ecran-j2.js` pose la classe `mots`. 3e3813a défait sur une copie : « e = 1 : un cran en mots demande 64.0 px, la feuille en donne 61 » | 3e3813a (déjà là) | corrigé (essai après coup, vu échouer sans le code) |
| **m4** `HUMEUR_BORNE = 5` recopié de `src/jeu/campagne.js` dans `textes/acte1.js` (J3-113) | constaté | 5301795 : la borne de l'écran égale celle de `campagne.js`, et la feuille dit « au plus + 5 ». La mutation `HUMEUR_BORNE = 6` (écran) est prise | aucun | non corrigé à la racine : lire la borne dans la trame demande une colonne de plus, et la décision 125 (b) fait de `OB_GISEMENT` « le seul changement de U1 dans `src/logique` ». Au directeur (§ 9.4) |
| **m5** le coût de `modeleHud` passe de « hud » à « surcouche » dans `chronoImage` sans le dire | lu (`principal.js`, `ecran` et `avantTrace`) | — (commentaire, aucun comportement) | 77fbac0 : la doc de `chronoImage` et l'en-tête de `tools/banc/substitut.mjs` le déclarent ; `image` et `surcoucheHud` ne changent pas de sens ; les séries « surcouche » et « hud » d'avant et d'après U1d ne se comparent pas telles quelles | déclaré |
| **m6** la loupe couvre le panneau Objectif (écart 8, d'avant U1d) | non rejoué | — | — | non fait ici : la loupe n'est pas dans l'ordre de priorité de 127 (a) ni dans le relevé du banc ; au directeur (§ 9.4) |

Essais neufs ou ajoutés : `bulle-panneaux-u1d` (3), `chevauchements-u1` (+ 4 : N2, N5, O1, E1-E2), `textes-u1d` (+ 2 :
m3, m4). Aucun essai sauté, affaibli, renommé ni retiré. Les mutations ont tourné sur un worktree détaché, retiré à la fin.

### 9.2 Banc final rejoué à f54498e (le code de la correction)

Même banc qu'au § 4 (`tools/banc/ui-u1-captures.mjs`, `nice -n 19`, sous charge : les bancs deux par deux, La lampe avec un
`npm test`).

| Banc | Captures | Fin | Plus petit texte | Coupés | Chevauchements | Bouton sur le carnet | Erreurs |
|---|---|---|---|---|---|---|---|
| Éveil 823 × 707 | 18 | tic 1 360 | 14 px | 0 | 0 | 0 | 0 |
| Le détour 823 × 707 | 38 | tic 6 290 | 14 px | 0 | 0 | 0 | 0 |
| Premier contact 823 × 707 | 23 | tic 2 880 | 14 px | 0 | 0 | 0 | 0 |
| La lampe 823 × 707 | 30 | tic 4 490 | 14 px | 0 | 0 | 0 | 0 |
| Le détour 1400 × 966 | 37 | tic 6 290 | 19 px | 0 | **0** (4 avant) | 0 | 0 |

Le Détour en 823 donne 38 captures au lieu de 37 : une page de carnet de plus (`detour-25-carnet-7`, tic 1 880) ; le
carnet tourne au temps d'affichage, que la charge change (déjà relevé par la contre-épreuve, ligne `captures.md`). Les
captures `captures/final/` restent celles de 3e3813a ; trois captures de la correction sont versées dans
`captures/corrections/` : `detour-1400-14-bulle-repu` (la bulle hors de l'Objectif), `detour-14-bulle-repu` (823, place
inchangée) et `contact-07-bulle-azur` (§ 9.3, point 2).

### 9.3 Ce que la correction change ailleurs (regardé)

1. **La graine des bancs.** La séance du banc lit `sessionStorage plasmode.v2.seul`, que le banc remplit avec
   `LIEUX_ACTE_I.indexOf(LIEU)`, comme graine du lieu joué seul (`principal.js`, `seul: Number(seulSession)` ;
   `page.js`, `graine = graineSeule`) : Le détour du banc se joue à la graine 1, et non à la graine 2 de la requête
   (`&graine=2`). Vérifié : le journal du banc rejoué à la graine 1 donne le cœur repu au tic 1 310 ; à la graine 2,
   jamais avant le tic 2 000. Par lecture seulement : Premier contact à la graine 2, La lampe à la graine 3, Éveil à
   `graineDuLieu`. Les captures disent « graine 2 » (§ 5) : c'est faux pour Le détour.
2. **La bulle évite les places des panneaux, pas seulement les panneaux dessinés.** `PLACES_BULLE` compte la place
   réservée de chaque panneau (`disposition()`), plus haute que le panneau quand il a peu de lignes (Économie : place
   de 156 px, panneau de 100 px environ à Premier contact au tic 860) ou absent (Menace sans menace). Avec le poids
   10⁶, la bulle s'en écarte. Premier contact, tic 860, 823 × 707 (banc arrêté au tic 860, puis la trame rejouée sous
   Node, place neuve, à dc5fd15 puis à f54498e) : la bulle d'Azur passait au-dessus à droite (432, 152), sur une
   bande de 12 px de haut de la place de l'Économie (pas sur le panneau dessiné) ; elle passe à droite (527, 218), et son trait traverse l'étiquette « Azur »
   (`captures/corrections/contact-07-bulle-azur.png`). Sur la grille de l'essai 3 (2 931 ancres par format), 498
   bulles changent de place en 823 × 707 (leur trait moyen passe de 87 à 137 px) et 31 en 1400 × 966 (de 50 à 138 px) ;
   le trait moyen de toutes passe de 67 à 75 px (823) et de 65 à 66 px (1400). Au directeur (§ 9.4, point 2).
3. **Crans montés.** Dans le panneau Pouls monté au-dessus d'une menace (`placePouls`), les crans peuvent descendre à
   48 px × e, sous les 54 px d'un cran en mots (au banc, `lampe-26-pouls` : crans de 52 à 61 px) ; `.cran` garde
   `min-height: 56px`. L'essai m3 lit le plus petit cran de la feuille non montée.

### 9.4 Au directeur

1. **M1 corrigé** par une règle de placement neuve (poids 10⁶ d'un panneau, écarts lointains 160 à 520 px × e) : c'est
   la règle que demande la contre-épreuve et 127 (a) ; à entériner, ou à remplacer par celle du § 7, point 1.
2. **Panneaux comptés à leur place réservée** (§ 9.3, point 2). Proposition : au lot suivant, compter chaque panneau à
   son étendue dessinée (l'Économie à sa hauteur vraie comme à sa largeur vraie, la Menace et la légende seulement
   montrées), essai d'abord sur la trame de Premier contact au tic 860 ; et compter le trait de la bulle contre les
   étiquettes fortes de la toile.
3. **m4, la borne de l'Humeur.** Choix : (a) garder la borne dans `textes/acte1.js`, gardée égale à la règle par l'essai
   (proposition, tant que la borne n'est pas une donnée du lieu) ; (b) une colonne de la trame, qui demande une
   décision levant 125 (b) pour U1.
4. **m6, la loupe sur l'Objectif.** Proposition : au lot suivant, la loupe évite les panneaux fixes comme la carte de
   lecture (`carteDans`), et entre dans le relevé du banc.
5. **La graine des bancs** (§ 9.3, point 1). Proposition : que le banc écrive dans son rapport la graine jouée, lue dans
   la séance, et que § 5 et `captures.md` la corrigent.
6. **Crans montés** (§ 9.3, point 3). Proposition : un essai sur la feuille montée, puis la hauteur des crans montés
   bornée à 54 px × e.

### 9.5 Ligne de registre à verser (je ne touche pas aux registres)

```
| correction | U1 | U1d, corrections après contre-u1d.md : M1 la bulle de première rencontre ne coupe aucun panneau fixe tant qu'une place l'évite (poids 10⁶ du panneau, écarts lointains 160 à 520 px × e ; banc du Détour en 1400 × 966 : 0 chevauchement) ; m1, m2 cinq essais neufs contre les mutations N2, N5, O1, E1, E2 ; m3 essai de la hauteur d'un cran en mots ; m4 essai de la borne de l'Humeur (la colonne de trame au directeur, 125 b) ; m5 déclaré (chronoImage, banc du substitut) ; m6 au directeur | agent des corrections d'U1d | dc5fd15 | 77fbac0 (et le commit du rapport) | — | à contre-éprouver | au directeur : lot-u1d.md § 9.4 | docs/v2/j3/ui-u1/lot-u1d.md |
```

### 9.6 Suite complète, vérificateur

| Quoi | Valeur | Commande |
|---|---|---|
| suite complète, à 77fbac0 | 2 272 essais (2 263 à 3e3813a, plus les 9 neufs), 2 266 passent, 6 échouent : les six de la dette (coupe de tronc contournée, 467 ; vraie boucle, 468 ; exploration clairsemée, 587 ; les deux famines du tiers lointain, 589 et 590 ; « trésor : à deux nutriments … base de non-régression prise à 05807ab », 2113) ; aucune allocation R2 intermittente | `nice -n 19 npm test` (1 232 s, sous charge : un banc tournait en même temps) |
| vérificateur, à 77fbac0 | code 0 ; « 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « 1 lieu livré, 0 clé changée, toutes inscrites » ; « 226 fichiers, syntaxe correcte » | `nice -n 19 npm run verifier` |
