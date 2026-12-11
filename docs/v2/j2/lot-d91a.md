# Décision 91 (a) du jalon 2 : les manques à corriger au J2

Rapport du lot de la décision 91 (a) (cahier du jalon 2, § 0.26), branche j2, base a4197af. Chaque point a été fait dans
l'ordre de la décision, essai d'abord : l'essai vu en échec, commis seul, puis le code dans un commit à part. Aucune
donnée de lieu (`src/logique/lieux/*.json`) n'a changé. Les durées sont prises au conteneur partagé (`nice -n 19`,
d'autres travaux en cours) : elles sont toutes **sous charge** et ne valent pas verdict.

## Fait

| Point de la décision 91 (a) | État | Commits (essai, puis code) |
|---|---|---|
| 1. sK sauvé (VERSION_CREUX 3, version 2 relue, empreinte inchangée) | **fait** | 603d191, 984b366 ; 0dce2be ; 982c69b ; 56e3e11 |
| 2. J2-46 tire ses tics sur toute la partie, quatre lieux (refondu, ancienne forme citée) | **fait** | 5ec0aa9 |
| 3. J2-45 rejoué sur `essais/moteurs-j2` jusqu'au vert, une partie par lieu dans les navigateurs | **vert** (runs 48664285784 et 48672978583) | 965f7da ; cfd7fac |
| 4. J2-38, Premier contact graine 5 (gagnée au tic 6 330) | **cause trouvée** (défaut du Scripté, pas une régression) et **corrigée** : gagnée au tic 3 420 | c765bce ; 1cf60c7 |
| 5. J2-53 : Azur éteinte sans merci écrite « éteinte » | **fait** (page du jour 5, carte de fin, sort 3 du bloc de campagne) | e1b8716 ; 6b0176a |
| 6. J2-60 (i) Appel sur une cellule du corps qui porte un gisement, feuille du corps hors gisement ou par appui long de 500 ms ; (ii) `coupeTracee` à moins de `P.rayonCoupe` | **fait** ; complété après le rejeu du portrait (le sol d'un gisement au bord du corps) | 4ca07b4, 851804e ; 88d4f6c ; 21c7d97 ; 2c96fc3 |
| 6. J2-60 rejoué au conteneur, trois profils | **joué** deux fois (voir Mesures) | — |
| 7. J2-58 : une puce garde 3 s au moins sur sa dernière cellule | **fait** | b6fa07b ; 27d85d5 |
| 7. Captures 6 et 8 (Pourquoi coupé ; « Cœur affamé » sur le temps au portrait) | **corrigé**, reprises et regardées | 0e12aae ; 2902414 ; captures commises avec ce rapport |
| 7. Champ 4 d'un Pont posé sur un Tronc | **fait** | 27e2639 ; b6a246d |

### Point 1 : sK sauvé

- `src/logique/monde.js` : `travailGarde` déclare le travail qu'un tic laisse au suivant (`monde.travail.sK`) ;
  `src/jeu/creux.js` : l'état creux de version 3 le garde ; les versions 1 et 2 se relisent (sK à 0) ; l'instantané le
  copie, `restaurer` le remet ; l'empreinte ne le lit pas (essai « J2-46 : l'état creux est de version 3 et garde
  monde.travail.sK tel quel ; l'empreinte ne le lit pas »).
- La jumelle copie le travail gardé (`copierMondeDans`, 56e3e11) : Premier contact (j2-contact-g1) copiée aux tics 2 700
  et 3 000 rend l'empreinte de la partie 300 tics plus loin.
- Un état de version 2 figé (`tests/donnees/sauvegarde-j2-contact-v2.plsm`, par `tools/figer-sauvegarde-j2-v2.mjs`) se
  relit.
- `tests/jumelle.test.mjs` refondu (forme d'avant citée : `versionEtat` 2).

### Point 2 : J2-46 refondu

`tests/sauvegarde-j2.test.mjs` : 10 tics tirés par la même hache sur toute la partie enregistrée de chaque lieu, et 10 sur
toute la campagne j2-campagne-g1 ; à chacun, `copierEtat` puis restauration, 600 tics rejoués, même empreinte. La forme
d'avant (tics tirés dans [1 ; 1 200]) est citée dans l'essai. Vu en échec sur a4197af (Premier contact).

### Point 3 : J2-45

- `.github/workflows/moteurs.yml` : les tâches navigateurs-j2 rejouent `--journaux j2-campagne-g1` (une partie par lieu,
  le coût) ; Node rejoue tous les journaux ; `comparerJ2` accepte un sous-ensemble.
- Sur `essais/moteurs-j2` (fusion de j2 en 38f8189, puis de6a5cb pour la ligne des navigateurs du workflow d'essai) :
  run 48664285784 « Moteurs (essais) » **success**. Lu par `gh api` : navigateurs-j2 Chromium 4 parties (235,9 s),
  Firefox 4 parties (340,4 s), WebKit 4 parties (83,4 s) ; node-j2 sous Node 22 et 24 ; comparer-j2 :
  `"parties": 21, "identiques": true, "ecarts": []`. Durées sous charge (machines de GitHub).
- Au conteneur, `nice -n 19 node tools/moteurs/node.mjs --j2` : 21 parties « identique / journal conforme », 388,0 s
  sous charge.

### Point 4 : J2-38, Premier contact graine 5

- Bissection depuis 472ff79 (où la décision 86 comptait 10 victoires sur 10) avec un script qui joue
  `jouerScripte('contact', { graine: 5 })` : **472ff79 donne déjà le tic 6 330**. Ce n'est donc pas une régression d'un
  commit (ni la graine au-delà de 2^31 d'I8) : la décision 86 comptait la victoire, le seuil de J2-38 est 6 000 tics.
- Cause : à la graine 5, le Scripté ne trace jamais la coupe de la brèche. Le corps reste à la bouche de la brèche, vers
  (77, 54), à 3,2 cellules du bout (80, 55) de la coupe, quand la portée est de 2 cellules (`distanceBloquee` ≤ 10) ; le
  couloir d'Azur sur la rangée 57 bouche l'axe du passage, et aucune étape ne l'approche plus. Azur meurt de faim au tic
  6 329.
- Correction dans le Scripté (`src/interface/automates/politique-contact.js`, étape 4 bis) : l'Appel de la bouche fait
  et aucun bout à portée, si un bout reste à `PROCHE_BOUT` (25, soit 5 cellules) au plus pendant `DELAI_BOUT` (600 tics),
  un Appel d'étendue sur la voisine libre de ce bout, hors du rectangle, la plus proche ; une seule fois.
- Le prototype rejoué sur les graines 1 à 30 (empreinte, tic de victoire et longueur de journal comparés à l'ancien code)
  ne change que les graines 5 (6 330 → 3 420), 16 (perdue → gagnée au tic 2 880) et 27 (6 520 → 3 360).
- Rejeu (arène, `--critere J2-38 --graines 1-20`) : **passe** ; 10 sur 10 aux graines 1 à 10 de chaque lieu. Premier
  contact 17 sur 20 (perdues : 13 « plusDeCellule », 15 et 17 « finDatee » ; médiane 3 120) ; La lampe 20 sur 20 ; Le
  détour 20 sur 20 (6 290). L'Éveil n'a pas de J2-38 (`CRITERES_J2['J2-38'].lieux` : detour, contact, lampe). Par rapport
  au relevé de la nuit 1, seules les graines 5 et 16 de Premier contact changent.
- Les journaux j2-contact-g1 à g3 et j2-campagne-g1 à g3 régénérés sont identiques : l'étape 4 bis ne touche pas les
  parties enregistrées.

### Point 5 : J2-53

- `src/jeu/partie.js` (`porteePartie`) : Azur à 0 cellule porte « eteinte », sauf si tu l'as touchée et qu'un Dévorer est
  à porter (`devoresAPorter`), alors « devoree » ; « epargnee » inchangé.
- `src/jeu/campagne.js` : sort 3 = « eteinte » dans le bloc de campagne (58 octets, sort à l'octet 55).
- `src/interface/textes/acte1.js` : carte de fin « Azur éteinte » ; page du jour 5, voix du laborantin : « La bleue
  s'est éteinte avant qu'elle la tienne. Éteinte. » ; `page.js` et `tools/arene-j2-suite.mjs` : Azur n'est pas vivante
  quand le sort est « eteinte ».
- `tests/donnees/j2-campagne-g1.json` réenregistré : seuls `lieux.2.porteApres.azur.sort` et `lieux.3.porte.azur.sort`
  passent de « devoree » à « eteinte ».
- `tests/campagne.test.mjs` refondu (ancienne forme citée : le sort 3 levait).

### Point 6 : J2-60

- `src/interface/controle.js` :
  - (i) `appelSurCorps` : sur une cellule du corps (puis, après le rejeu du portrait, du sol au bord du corps) qui porte
    un gisement révélé, quand seules tes structures sont candidates, le toucher donne l'Appel « gisement ». Un autre
    candidat (épingle, cœur, rivale) passe toujours avant.
  - La feuille du corps s'ouvre par un toucher hors gisement, ou par l'appui long (`APPUI_LONG` = 500 ms, doigt et
    stylet, le doigt resté à `JEU_APPUI_LONG` = 10 px de son appui) : la feuille du premier candidat (ou la loupe), à la
    place de la lecture, qui ne reprend pas avant le relâchement. Sous 500 ms, la lecture (350 ms, `gestes.js`) reste.
  - (ii) `coupeTracee` : un tracé qui ne croise aucune veine mais passe à moins de `RAYON_COUPE` (1,5 =
    `SCALAIRES.rayonCoupe[0]`, essai) d'une cellule vivante ouvre le fantôme de la coupe sur la plus proche.
- `tests/controle-j2.test.mjs` : l'essai de la décision 90 (a) refondu (ancienne forme citée : la puce du Tronc sur un
  gisement ouvrait la feuille).
- `tests/aides/touchers-j2.mjs` : J2-55 et J2-57 demandent la feuille d'une structure du joueur par l'appui long
  (ancienne forme citée : `b.toucher(p.x + bx, p.y + by);`). Vu en échec avec l'ancien contrôle : 2 311 sur 2 400 cibles
  atteintes au paysage, 2 357 au portrait, chaque manque étant une structure qui recevait l'Appel.

### Point 7 : J2-58, captures 6 et 8, champ 4

- J2-58 (`src/interface/hud.js`) : `PUCE_MINIMUM` = 3 s ; quand sa structure quitte le champ 15, la puce reste sur sa
  dernière cellule, sous son dernier nom, jusqu'à 3 s. `tests/scripte-ecran-j2.test.mjs` : `ECOURTEES` vidé (ancienne
  liste citée), les images fantômes doivent rester sur la cellule de l'image d'avant. Vu en échec : Veine en déclin à
  2,5 s à × 4.
- Champ 4 (`src/logique/structures/selection.js`, `rangerSelection`) : la puce de chaque structure du champ 15 porte son
  rang au champ 4, même couverte par une structure d'avant. Vu en échec sur j2-detour-g2 jusqu'au tic 1 800 (attendu
  3 puces, 1 portée).
- Capture 6 (`hud.js`, `ecran-j2.js`) : la feuille du J2 porte la classe `feuille-j2` et sa forme (`data-forme`) ; ses
  décisions s'empilent dans leur colonne, Pourquoi prend deux parts sur trois au paysage, et toute la largeur, sous Vu et
  les décisions, au portrait. Avant, au paysage, les deux boutons côte à côte laissaient environ 165 px au Pourquoi de la
  feuille Traiter, et sa dernière ligne passait sous le bas des 200 px.
- Capture 8 (`lentilles.js`, `principal.js`) : l'étiquette de la flèche du cœur affamé évite les places du bandeau
  (addition, alterne, trésor, objectif, menace) que `principal.js` passe à la toile (`eviter`) : au-dessus si c'est libre,
  sinon au-dessous (symétrique). Vu en échec : étiquette `{x: 204,8, y: 79,7, l: 96, h: 18}` sur la carte d'objectif
  `{x: 189, y: 40, l: 180, h: 57}`.

### Captures reprises et regardées (outil d'images)

| Capture | Prise | Ce qu'on voit |
|---|---|---|
| c2-6-contact-paysage.png | souris sur l'écran du paysage, 823 × 707, Premier contact, tic 3 359 | feuille Traiter en pause : Vu en trois lignes, Pourquoi (Dévorer, Épargner) **entier** jusqu'à « cette Humeur, bornée à + 5 », place libre dessous ; Dévorer et Épargner empilés à droite |
| c2-6-contact-souris.png | souris, 1 280 × 720, Premier contact, tic 3 119 | la même feuille ; Pourquoi sur quatre lignes, décisions empilées |
| c2-8-lampe-portrait.png | tactile portrait, 369 × 905, La lampe, tic 1 799 | l'objectif « Flocon d'en face tenu après la lampe » et son temps « 9:00 » **lisibles, rien dessus** ; l'étiquette « Cœur affamé → flocon » sous la carte d'objectif, sur le disque ; marque « Lampe · 3:00 », cercle rouge pointillé et son « 3:00 » ; carnet « Je règle la lampe sur le grain riche. » ; pas de disque de rayon 4, moitié basse vide |

Les autres captures réécrites par ces tours (c2-1, c2-3, c2-4, c2-7, c2-9, c2-10, c2-11, c2-12) ont été remises à leur
version commise : la décision 91 (a) ne les demande pas.

## Essais vus en échec

Chaque essai a été commis seul, vu en échec sur le code d'avant, puis le code est venu dans le commit suivant.

| Essai (fichier) | Échec vu | Commit de l'essai |
|---|---|---|
| J2-46, sK dans l'état creux de version 3 ; contre-exemple j2-contact-g1 aux tics 2 700 et 3 000 (`tests/sauvegarde-j2.test.mjs`) | « not ok » : empreintes différentes, version 2 | 603d191 |
| jumelle refondue, `versionEtat` 3 (`tests/jumelle.test.mjs`) | attendu 3, obtenu 2 (a4197af) | 984b366 |
| jumelle : sK copié (`tests/jumelle.test.mjs`) | empreinte différente 300 tics plus loin | 982c69b |
| J2-46 refondu, tics sur toute la partie | Premier contact diffère (a4197af) | 5ec0aa9 |
| J2-45, navigateurs sur une partie par lieu (`tests/moteurs-j2.test.mjs`) | navigateurs sur tous les journaux | 965f7da |
| étape 4 bis et J2-38 graine 5 (`tests/scriptes.test.mjs`) | « graine 5 gagnée au tic 6330 » | c765bce |
| J2-53, campagne g1 « éteinte » (`tests/carnet-acte1.test.mjs`) ; sort 3 (`tests/campagne.test.mjs`) | « campagne : sort 3 dans le bloc (0 à 2) » ; page « dévorée » | e1b8716 |
| J2-60 (i), (ii) et décision 90 (a) refondue (`tests/controle-j2.test.mjs`) | trois « not ok » | 4ca07b4 |
| J2-55, J2-57 à l'appui long (`tests/aides/touchers-j2.mjs`) | 2 311 / 2 400 (paysage), 2 357 / 2 400 (portrait) | 851804e |
| J2-58, puce 3 s sur sa dernière cellule (`tests/scripte-ecran-j2.test.mjs`) | Veine en déclin à 2,5 s, × 4 | b6fa07b |
| champ 4 d'un Pont sur un Tronc (`tests/trame-structures.test.mjs`) | 3 attendues, 1 | 27e2639 |
| captures 6 et 8 (`tests/ecran-j2.test.mjs`) | « les décisions du J2 s'empilent dans leur colonne » ; étiquette sur l'objectif | 0e12aae |
| J2-60 (i), sol d'un gisement au bord du corps (`tests/controle-j2.test.mjs`) | aucun Appel (la feuille du corps) | 21c7d97 |

## Mesures

### J2-60 au conteneur (commandes de lot-i7.md, `tools/conteneur.mjs tools/banc/jalon2.mjs`, campagne de graine 1)

Deux tours. Le premier a servi l'arbre de travail pendant qu'il passait de 88d4f6c à b6a246d (J2-58 et champ 4 y sont
arrivés en cours de route) ; le second tourne sur 2c96fc3, arbre propre, captures prises. Les durées sont sous charge.

| Profil | Tour 1 (88d4f6c → b6a246d, sans captures) | Tour 2 (2c96fc3, captures) | lot-i7 (robot final) |
|---|---|---|---|
| tactile paysage 823 × 707 | 4 lieux gagnés au premier essai, pioche au tic 4 580, 0 erreur ; **105 joués / 103 inscrits** | 4 lieux gagnés au premier essai, 0 erreur ; **105 / 103** | 107 / 105 |
| tactile portrait 369 × 905 | Éveil gagné ; **Le détour perdu trois fois** (fin datée, partie arrêtée), 0 erreur ; **155 / 126** | 4 lieux gagnés au premier essai, 0 erreur ; **140 / 123** | 106 / 87 |
| souris 1 280 × 720 | 4 lieux gagnés au premier essai, 0 erreur ; **66 / 66** | 4 lieux gagnés au premier essai, 0 erreur ; **66 / 66** | 69 / 66 |

Lus dans les rapports JSON (`gestes.joues`, `gestes.journalises`, `lieux.*.essais`, `erreurs`) et les lignes « geste
manqué » des traces. Suppléments du tour 2, joués pour la capture 6 au paysage : paysage tactile de graine 2, 4 lieux gagnés au
premier essai, 90 / 87 (3 Appels de Premier contact) ; robot à la souris sur l'écran du paysage (823 × 707, `forme=paysage`
sans `touch` ni `doigt`), 4 lieux gagnés (La lampe en 3 essais), 131 / 125 : les 6 manques sont la même coupe de Premier
contact, (80, 55) → (80, 58) sur Azur, « geste non produit » aux tics 2 939 à 3 239 (cause non lue ; ce profil n'est pas
un des trois de J2-60).

**Les manques du tour 2, un par un.** Le robot écrit pour chacun la commande, ce qui était ouvert, le point de départ du
glisser (le corps le plus proche de la cible, `corpsProche`, bruité de 3 px) et son point d'arrivée (bruité de 12 px).

- Paysage (2) : Éveil tic 419, Appel (68, 52) par un glisser depuis (63, 51) ; Premier contact tic 479, Appel d'étendue
  (45, 61) depuis (32, 47). Rien d'ouvert ; le glisser ne produit aucune commande (`appeler → []`). Le même manque de
  l'Éveil au tic 419 est au lot I7. Cause non établie (voir plus bas).
- Portrait (17) : Éveil 8 (tics 419, 479, 539, 599, 779, 839, 1 139, 1 319 : 7 Appels sur (68, 52) depuis (63, 51), 1 sur
  (72, 30), 1 sur (30, 74)) ; Le détour 4 (tics 599 et 659 : Appel d'étendue (78, 40) depuis (58, 23) ; tics 2 399 et 2 519 :
  Appel (57, 72) depuis (52, 71)) ; Premier contact 4 (tics 659, 2 759, 5 339, 6 179) ; La lampe 1 (tic 719).
  - 3 de ces glissers commencent une feuille ouverte (« ouvert : feuille » : Éveil 539 et 779, Le détour 2 519). Le premier
    glisser ferme la feuille et n'appelle pas (J2-56 : « glisser depuis le corps … ferme la feuille », `consomme =
    ouvert() && fermerHaut()`) : c'est la règle, le robot ne refait pas le geste.
  - 1 est un toucher sur le corps (Premier contact tic 5 339, (49, 57)) puis le glisser de repli : le toucher n'a rien
    inscrit, une épingle, un cœur ou une rivale sous le doigt passant avant l'Appel (décision 91 a : seule la feuille du
    corps cède) ; cause exacte non lue.
  - Les 13 autres : glisser sans rien d'ouvert, aucune commande. À 3,3 px par cellule (portrait, palier × 1), le bruit de
    3 px du départ suffit à sortir du corps : le glisser devient alors un mouvement de vue, que la caméra bornée à la boîte
    ne suit pas, et le robot, qui ne juge le départ qu'à la caméra immobile, le compte comme un Appel manqué. C'est une
    hypothèse : le banc ne relève pas le genre du geste reconnu, et je ne l'ai pas prouvée.
- Souris (0).

**Ce que le tour 1 a appris (portrait).** Au Détour, 10 manques étaient des touchers sur le corps visant le gisement
(37, 32) : le doigt bruité tombait sur une cellule du sol voisine, dans le disque du gisement, et la feuille du corps (seule
candidate) s'ouvrait. Rejoué sous Node sur j2-detour-g1 au tic 538, échelle 3,32 px par cellule (sonde
`selectionnerJ2`, aimant 14 px) : sur la cellule (37, 32) et ses voisines, le seul candidat est la structure 1 ; deux des
voisines sont du sol (proprio 0) dans le disque du gisement 1. La décision dit « la feuille du corps s'ouvrant par un
toucher hors gisement » : l'essai 21c7d97 puis 2c96fc3 donnent l'Appel sur ce sol. Au tour 2, la partie du robot ne
demande cet Appel sur (37, 32) qu'aux tics 5 879 et 6 239, et les deux sont inscrits ; Le détour est gagné au premier
essai. Le tour 2 ne prouve donc pas à lui seul la correction sur les tics 419 à 839 : l'essai de `controle-j2` et la sonde
la portent.

### J2-38 (point 4)

`nice -n 19 node tools/arene.mjs --critere J2-38 --lieu <l> --variante scripte --graines 1-20 --sortie j238-<l>.jsonl`
pour l = contact, lampe et detour, puis `node tools/arene.mjs --agreger j238-contact.jsonl j238-lampe.jsonl
j238-detour.jsonl` (relevé : scratchpad, j238-agrege.txt ; commande corrigée par la décision 92 f, défaut 2 de
contre-d91a : la commande d'abord citée ici, `node tools/arene-j2.mjs --critere J2-38 --graines 1-20`, sort en code 0
sans rien écrire) : passe ; Premier contact
17 / 20, médiane 3 120 ; La lampe 20 / 20, médiane 4 595 ; Le détour 20 / 20 au tic 6 290 ; 10 / 10 aux graines 1 à 10 de
chaque lieu ; 0,035 heure-cœur sous charge.

### Essais et vérifications

- `nice -n 19 npm test` (2c96fc3) : 1 447 essais, 1 440 passent, 7 échouent : les six de la dette nommée (coupe de tronc
  contournée, vraie boucle, exploration clairsemée, deux famines du tiers lointain, trésor à deux nutriments) et R2
  « aucun compilateur ne compile rangerTroncons », qui passe rejoué seul (`node --test --test-name-pattern=…`). 510,5 s
  sous charge.
- `nice -n 19 npm run verifier` : « vérification : 182 fichiers, syntaxe correcte ».
- Vérification sur GitHub (run 48668852527, b6a246d) : 1 444 essais, 6 échecs, exactement les six de la dette nommée
  (coupe de tronc contournée, vraie boucle, exploration clairsemée, deux famines du tiers lointain, trésor à deux
  nutriments).
- Moteurs : run 48664285784 (38f8189) vert ; run 48672978583 (48ebe62, le code final du lot fusionné dans
  `essais/moteurs-j2`) **vert** : node, node-j2 (22 et 24), navigateurs, navigateurs-j2 (Chromium, Firefox, WebKit),
  comparer, comparer-j2 (`"parties": 21`, `"identiques": true`, `"ecarts": []`). Sa Vérification (run 48672978579) :
  1 447 essais, 6 échecs, les six de la dette nommée.

## Écarts

- **Le Scripté de Premier contact a une étape de plus (4 bis).** C'est un changement de la chronique jouée, pas des données
  de lieu ; les journaux enregistrés ne changent pas (contact g1 à g3 et campagne g1 à g3 régénérés identiques). La
  campagne g1 gagne toujours Premier contact au tic 6 380 (Azur morte au tic 6 379, aucun Dévorer) : l'étape 4 bis n'y
  joue pas. L'automate à l'écran (J2-36) suit la politique réécrite sur `observer()` (`politiques-ecran`), qui reprend
  l'étape.
- **« éteinte » contre « dévorée » se lit à `devoresAPorter`** : Azur à 0 cellule est « devoree » seulement si tu l'as
  touchée et qu'un Dévorer reste à porter ; sinon « eteinte ». La page du jour 5 sans sort porté (sort nul, Azur morte)
  garde sa variante d'avant, « dévorée » (`pageJour5`, repli) : aucune partie enregistrée ne passe par là.
- **J2-55 et J2-57 demandent la feuille d'une structure du joueur par l'appui long** (aide refondue, ancienne forme citée).
  Variante A mesurée (appui long seulement quand la puce est sur un gisement, le toucher ouvrant sinon la feuille) :
  2 400 / 2 400 au paysage, 2 399 / 2 400 au portrait (un Appel reste). Variante B retenue (appui long pour toute
  structure du joueur) : 2 400 / 2 400 aux deux formes.
- **L'appui long n'existe pas à la souris** (`appuiLong` n'est posé que pour un contact qui n'est pas la souris,
  `controle.js`) ; le clic hors gisement y ouvre la feuille du corps comme le toucher au doigt.
- **J2-60 (i) va un pas plus loin que le texte « une cellule du corps »** : le sol d'un gisement révélé au bord du corps
  donne aussi l'Appel quand seules tes structures sont candidates (2c96fc3). Je l'ai lu dans « la feuille du corps
  s'ouvrant par un toucher hors gisement » ; à confirmer.
- **j2-campagne-g1 réenregistré** (seuls les deux sorts d'Azur changent). Aucune donnée de lieu n'a changé.
- **Fusions sans pied de commit sur `essais/moteurs-j2`** : 38f8189 et cbd53de ont le message de fusion par défaut, sans
  les lignes de session. La fusion suivante (48ebe62) les porte.
- **Le tour 1 de J2-60 a servi un arbre de travail qui changeait** (de 88d4f6c à b6a246d). Le tour 2 tourne sur 2c96fc3.
- **Captures** : seules c2-6 (paysage et souris) et c2-8 (portrait) sont reprises dans ce lot. Les autres captures que
  les tours ont réécrites ont été remises à leur version commise. La capture 6 au paysage ne se prend plus avec le robot
  tactile de graine 1 ni de graine 2 (Azur n'y vient pas à merci, ou le robot ne passe pas par la feuille Traiter) :
  elle est prise par le robot à la souris sur l'écran du paysage (823 × 707), Premier contact, tic 3 359.
- **La capture 8 n'a toujours pas de disque de rayon 4** (le rayon dessiné est max(10 px, 3 cellules), `ecran-j2.js`) ;
  hors de la décision 91 (a), qui ne cite que le recouvrement. Sa moitié basse reste vide quand rien n'est ouvert.
- Toutes les durées sont sous charge.

## Au directeur

1. **J2-60, le seuil « chaque geste inscrit sa commande » n'est pas tenu au portrait** (tour 2 : 140 joués, 123 inscrits ;
   paysage 105 / 103 ; souris 66 / 66). Tous les lieux sont gagnés au premier essai aux trois profils, sans erreur.
   Sur les 17 manques du portrait, 3 sont des glissers qui ferment une feuille ouverte (la règle de J2-56) et 13 des
   glissers sans commande dont la cause n'est pas établie. Je propose d'abord d'instrumenter le banc (relever, à chaque
   geste, le genre reconnu par `gestes.js` et l'état du contrôle), puis de trancher : soit le robot part du centre de la
   cellule du corps (bruit 0 au départ, 12 px à l'arrivée), soit le contrôle prend pour intention un glisser dont le départ
   est à moins d'un jeu du doigt du corps. La seconde change une règle de geste : à toi.
2. **J2-60 (i) étendu au sol d'un gisement au bord du corps** (2c96fc3) : à confirmer, ou à retirer (l'essai 21c7d97
   tomberait avec).
3. **Étape 4 bis du Scripté de Premier contact** : elle change trois graines sur 30 (5, 16, 27), toutes vers une victoire
   plus tôt ; J2-38 passe. À valider comme chronique du Scripté.
4. **Variante de l'appui long** : B retenue (toute structure du joueur), A mesurée (2 399 / 2 400 au portrait). À valider.
5. **Capture 8** : le disque de rayon 4 et la moitié basse vide restent ; je propose de les mettre avec la passe de
   conception de l'acte I (J3), faute de règle écrite pour ce disque au J2.
6. **J2-45** : vert sur 38f8189 ; le rejeu sur le code final du lot (48ebe62, run 48672978583) est vert aussi.
