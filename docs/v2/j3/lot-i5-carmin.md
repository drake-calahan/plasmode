# Lot I5-carmin du J3 : l'interface de Carmin (textes, carnet, carte de fin, aide, grammaire d'U1, banc)

Lot I5-carmin (cahier du J3, rang 22 du § 7.1 ; partie 5 § 4 ; décisions 44, 108 (i), 119 (f), 144 (c) et (d)). Lieu 5,
Carmin (rang 4 de l'acte II, jour 7), question « Que gardes-tu, sachant que ça pourrit ? ». Base : `j3` = 4ea90e6 (la
seconde contre-épreuve de L3-4). Ce lot ne touche que l'interface, la page et les outils : ni la logique, ni les données
du lieu (`git diff 4ea90e6 -- src/logique` est vide).

**En bref.**
- Carmin a ses textes (`src/interface/textes/acte2.js`) : la page du jour 7 (deux textes, choisis par la porte
  `lampeEvitee`), un conseil de départ, quatre apartés et trois conseils ancrés à leurs événements, une ligne de fin par
  cause, l'aide de la Retenue, les titres « Stock trop bas » et « Colonie trop basse » de la carte de fin. Ce sont des
  **propositions** au directeur (décision 44).
- Décision 144 (c), à la grammaire d'U1 (Carmin seul, `grammaireU1` de `page.js`) : un panneau Objectif chiffré
  (« Stocke 100 P / 2 colonies à plus de 60 P / Manque 86 P / Temps restant 12:00 », pastilles des colonies tenues), un
  panneau Menace du raid daté dès 0:00 (« Carmin : raids dans 6:00 », puis « Carmin peut lancer un raid », puis
  « Raid · 0:16 » et « Raid en cours »), quatre bulles de première rencontre (la colonie et sa Retenue, la Citerne,
  Carmin, le raid), la légende de la lentille Besoins (« Ce qui manque, et le P qui pourrit » ; −9,9 % de P par pouls hors
  Citerne, −5 % dans une Citerne).
- Décision 144 (d) : Carmin se joue seul au banc (`&banc&lieu=carmin`, `LIEUX_BANC_ACTE_II`), jamais hors banc ni dans
  la campagne (`LIEUX_ECRAN_ACTE_II` reste `['dedale']`).
- Captures au banc d'ui-u1 (1400 × 966 et 369 × 905 portrait) : 0:00, les bulles, le raid daté, le raid annoncé, le raid
  en cours, la lentille Besoins, une fin perdue. **Pas de fin gagnée** : le Scripté ne gagne Carmin sur aucune des 60
  graines jouées comme la page (§ 4). **Pas de raid joué par la page** : le raid des captures vient d'un journal rejoué,
  celui du Scripté qui décide dès le tic 0 comme l'arène (écart E1).
- Les essais sont commis d'abord, vus en échec, puis le code, à chaque pas.

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 4ea90e6)

| Commit | Contenu |
|---|---|
| 3be3bb4 | essais seuls : `tests/carmin-i5.test.mjs` (1) à (10) neufs ; `carnet-acte2` (1) et (4) refondus (formes d'avant citées). Rejoués à 3be3bb4 (worktree jetable) : `carmin-i5` en échec au chargement (exports absents), `carnet-acte2` (4) en échec ; 12 essais, 10 passent, 2 échouent |
| e41fa95 | essais refondus seuls : `boutons-u1d` (l'aide de la Retenue au Dédale), `carnet-acte2` (7), `page-acte2` (1) (Carmin seul au banc), `rencontres-u1` U1-9 (les bulles de l'acte II à la suite). Rejoués à e41fa95 : 29 essais, 24 passent, 5 échouent (U1-14, I5-dédale (4), (7), (1), U1-9) |
| b2e8382 | code : textes, `CAMPAGNE`, carnet (`ANCRAGES_ACTE_II` de Carmin, `COLONIES_CARMIN`), carte de fin, aide, `hud.js` (`panneauStock`, raid daté), `eveil.js` (légende Besoins), `vue-ecran.js` (`celluleSouche`), `rencontres.js` (quatre bulles), `page.js` (`ecranDuLieu` : raid daté et objectif ; `LIEUX_BANC_ACTE_II`, `grammaireU1`, `portePageDe`), `principal.js` ; sonde `tools/sondes/carnet-carmin-i5.mjs` |
| 54f3e6d | code : la ligne de parade du raid annoncé au seul lieu qui date ses raids (régression vue à la suite complète : `lentilles-acte2` n° 1145, l'épingle de raid d'I4 attendait une ligne vide) |
| 8bd6293, b3d0874 | essai refondu (vu échouer : « Manque 68 P · 1 colonie à tenir : 31 signes ») puis code : une ligne par texte du panneau Objectif en 1400 × 966 |
| f813cac, 645999d | essai (vu échouer : « … : 28 signes ») puis code : « 2 colonies à plus de 60 P » (25 signes) |
| 2f370ff, 33a2aea | essai (vu échouer : la bulle disait « la rivale rouge », Carmin est peinte en bleu) puis code : « Carmin, l'autre culture. » |
| 8eb8cf1, 07a342a | essai (vu échouer : « stockInsuffisant : un titre à lui ») puis code : titres de fin « Stock trop bas », « Colonie trop basse » |
| 23486e4, 863690f | fumée de `tools/sondes/carmin-page-i5.mjs` (vue échouer : module absent) puis l'outil |
| 0307f53 | banc `tools/banc/i5-carmin-captures.mjs`, captures et journal de la graine 26 |
| 49d959f, 913b99b | essai refondu (vu échouer : « 5 lignes : Stocke 100 P / … / Jugé à la fin de la ronde 4. ») puis code : le panneau Objectif en quatre lignes (vu au banc : il débordait de 11 px sur la Menace) |
| b73fc98 | captures 1400 × 966 refaites après ce correctif (aucun chevauchement relevé) |
| (rapport) | ce rapport, registres (taches.md, batteries/budget.md) |

### 1.2 Les textes de Carmin (`src/interface/textes/acte2.js`, section « lot I5-carmin »)

Tous sont **proposés au directeur** (décision 44 ; écart E2 : rien n'est soumis avant le commit, comme au lot I5-dédale).

**Page du carnet, jour 7** (`PAGES_ACTE_II[7]`, `pageJour7`, voix du laborantin ; § 4.1 de la partie 5 : deux textes) :

> `lampeEvitee` = 1 : « Elle quitte le côté où je pose la lampe, avant que je l'allume. »
> sinon : « Elle est restée sous la lampe et a repoussé ailleurs. »

`page()` de `campagne.js` lit la porte (`CAMPAGNE[r].jour === 7 ? pageJour7(porte) : p`) ; `portePageDe` (page.js) la
tire de la porte de la campagne. **Au directeur (D3)** : la logique n'écrit jamais `etat.lieu.lampeEvitee` (`grep -rn
lampeEvitee src/logique` est vide) ; la porte vaut donc toujours 0 et la page dit toujours « restée ».

**Lignes du carnet** (`LIGNES_ACTE_II` ; ancrages `ANCRAGES_ACTE_II` de `carnet.js`) :

| Id | Voix | Texte | Ancrage |
|---|---|---|---|
| carmin.debut | conseil | Il te faut 100 P en stock et tes 2 colonies au-dessus de 60 P à la fin de la ronde 4. Le P pourrit : garde-le dans une Citerne. | la première trame |
| carmin.colonie.aparte | aparté | Elle a trouvé la colonie. Elle y boit. | premier `gisementAtteint` du joueur sur C1 ou C2 (gisements 7 et 8) |
| carmin.colonie.conseil | conseil | Une colonie repousse si tu lui en laisses. Touche-la : [Récolter] la garde au-dessus de 60 P ; [Piller] la vide pour de bon. | idem |
| carmin.siteMur | conseil | Un site mûr offre la Citerne : le P y pourrit deux fois moins vite. Touche le site, la carte Citerne, puis [Confirmer]. | premier `siteMur` du joueur qui offre la Citerne, notion ouverte |
| carmin.citerne | aparté | Elle a fait une poche. Ce qu'elle y garde tourne moins vite. | premier `organeActif` du joueur de vocation Citerne |
| carmin.raid.aparte | aparté | L'autre culture se masse contre son pont. | premier `raidAnnonce` |
| carmin.raid.conseil | conseil | Raid de Carmin sur ton pont : un second chemin te garde la colonie. Sinon, [Poussée] vers le pont, puis [Morsure] sur elle. | idem |
| carmin.lysat | aparté | Une colonie est vide. Elle ne repoussera pas. | premier `lysat` |
| carmin.gagne | aparté | Elle a gardé de quoi bâtir, et ses deux colonies vivent. | `lieuGagne` |
| carmin.perdu | aparté | Ce qu'elle gardait n'a pas tenu. | `lieuPerdu` |

**Carte de fin** : titres `stockInsuffisant` « Stock trop bas », `colonieSousSeuil` « Colonie trop basse » (ils tombaient
sur le repli « Fin datée ») ; lignes : « Tu as gardé 100 P, et tes 2 colonies au-dessus de 60 P. » (gagné), « Moins de
100 P en stock à la fin de la ronde 4. », « Une colonie sous 60 P à la fin de la ronde 4. ».

**Aide des gestes** (`AIDE_GESTES.retenue`, montrée quand la notion `retenue` est ouverte) : « Touche une colonie : sa
feuille. [Cueillir], [Récolter] ou [Piller] règle ce que tu y prends ; l'aperçu dit l'équilibre de chaque cran. »

**Campagne** (`textes/campagne.js`) : Carmin, jour 7, sa question, sa page par la porte.

### 1.3 Décision 144 (c), la mission explicite à la grammaire d'U1

- **Panneau Objectif** (`panneauStock` de `hud.js`, `PANNEAU_STOCK` d'acte2.js ; `ecranDuLieu(lieu).objectif` de
  page.js donne la lettre, 100, 60 et le nombre de colonies) : but « Stocke 100 P », condition « 2 colonies à plus de
  60 P », étape « Manque N P » (ou « Stock tenu ») à côté de deux pastilles (les colonies au-dessus de 60 P), « Temps
  restant m:ss » jusqu'au tic 7 200, la barre d'OA_PROGRES. Quatre lignes, comme les panneaux de l'acte I (913b99b).
- **Panneau Menace du raid daté** (`ecranDuLieu` : `raids.desRonde` 3 de carmin.json donne une menace datée au tic
  (3 − 1) × 1 800 = 3 600) : « Carmin : raids dans 6:00 » / « Elle coupera un pont vers une colonie. Un second chemin te la
  garde. » ; après 6:00, « Carmin peut lancer un raid » ; annoncé (l'épingle de genre 10 d'I4), « Raid · 0:16 » /
  « Sur ton pont : Poussée vers lui, Morsure sur elle. » ; puis « Raid en cours ».
- **Bulles de première rencontre** (`rencontres.js`, quatre bits à la suite des sept d'avant) : la colonie (« Colonie :
  du P qui repousse. Ta Retenue règle ce que tu y prends. Touche-la : [Récolter] la garde, [Piller] la vide. »), la
  Citerne au premier site mûr qui l'offre (« Ce site mûr peut devenir une Citerne : le P y pourrit deux fois moins vite.
  Touche-le, la carte Citerne, puis [Confirmer]. »), Carmin à sa première cellule vue (« Carmin, l'autre culture. Son
  Trésor n'a pas de plafond ; elle lance des raids. »), le raid annoncé, sur le pont (« Raid de Carmin dans 0:16 : elle
  coupera ce pont. Poussée vers lui, Morsure sur elle. »).
- **Lentille Besoins** (`LEGENDES_LENTILLE[3]` d'eveil.js) : « Lentille Besoins / Ce qui manque, et le P qui pourrit /
  −9,9 % de P perdu par pouls, hors Citerne / −5 % dans une Citerne » (λ 0,0993 et 0,0497 de la partie 4 § 3.1).

### 1.4 La page et le banc

- `LIEUX_BANC_ACTE_II = ['carmin']` : l'adresse admet `&banc&lieu=carmin`, la refuse hors banc ; `chargerLieux` charge
  carmin.json au banc seulement ; `creerAutomateMonde` joue le Scripté de Carmin (`politiqueCarmin`, lot L3).
- `grammaireU1(nom)` : l'acte I et Carmin ; Le dédale garde l'écran de son I5.
- `tools/banc/i5-carmin-captures.mjs` (banc d'ui-u1, `tools/conteneur.mjs`) : carte de titre, 0:00, chaque bulle,
  chaque changement du panneau Menace, `ARRETS`, `BESOINS` (le bouton Lentille jusqu'à l'index 3), carte de fin ;
  `JOURNAL=1` rejoue un journal de commandes (`&journal=`).
- Sondes (décisions 78 f, 86 j ; fumées dans `carmin-i5` (10) et (11)) : `tools/sondes/carnet-carmin-i5.mjs` (le carnet
  nourri d'une trame par tic sur les parties du Scripté), `tools/sondes/carmin-page-i5.mjs` (le Scripté joué comme la
  page, `--decision0` comme l'arène, `--journal` pour le banc).

### 1.5 Les lignes de `controle-acte2` du lieu

Déjà là depuis I4 (J3-92) : la Retenue (`tests/controle-acte2.test.mjs`, essai « J3-92 (Retenue, I1) », commande
`{ type: 'retenue', gisement: 0, cran: 2 }`) et vouer la Citerne (essai « J3-92 (vouer et Sphincter, I3) », `{ type:
'vouer', site: 0, carte: 'citerne' }`). Ce lot n'y ajoute rien (Carmin n'a pas de geste neuf) ; aucune commande neuve,
donc rien dans `NOTION_DE_COMMANDE` ni dans A1 (8).

## 2. Non fait

- **Capture d'une fin gagnée** : aucune partie du Scripté ne gagne Carmin, ni jouée comme la page (0 sur 60, § 4), ni à
  l'arène (L3-3 et L3-4 : 0 victoire, lot-l3-3.md l. 63). Je n'ai pas fabriqué de victoire.
- **Un raid joué par la page** : 0 raid sur 60 graines jouées comme la page ; les captures du raid rejouent le journal
  de la graine 26 décidée comme à l'arène (E1).
- **La grammaire d'U1 en portrait** : `disposition(..., { u1: u1 && !portrait })` la coupe en portrait par conception
  (lot U1a) ; le portrait de Carmin montre l'écran d'avant (§ 5.3).
- **Une sonde de mutations** du lot : non demandée par la tâche ; les essais de `carmin-i5` sont nommés, la
  contre-épreuve les mutera.

## 3. Écarts

- **E1, le raid des captures.** La page (`principal.js` l. 284) joue le tic 0 au chargement sans décision du Scripté ;
  l'arène (`tools/automates/scriptes.mjs`) et la sonde `--decision0` décident sur la trame du tic 0. Les deux parties
  divergent dès là : graine 26, page 0 raid et perte à 7 200 ; `--decision0`, raid annoncé au tic 4 222 (pont 6 214,
  effet 4 402) puis plantage de la logique au tic 4 559 (§ 4). Les captures du raid (`carmin-1400-g26j-*`,
  `carmin-369-g26j-*`) rejouent à la page le journal des commandes de cette partie (`carmin-g26-journal.json`, 34
  commandes, `--fin 4550`), arrêtées au tic 4 540, avant le plantage : pas de carte de fin dans cette série.
- **E2, les textes proposés et commis** avant l'accord du directeur (décision 44), comme I5-dédale.
- **E3, les bulles au banc.** Leur durée se compte en temps d'affichage ; le banc avance par pas de 2 s de jeu
  (`window.__v2.avancer`) : une bulle y reste des centaines de tics (la bulle du raid, posée au tic 4 240, dit encore
  « dans 0:00 » au tic 4 420), et une bulle en file (la Citerne) sort plus tard qu'en jeu.
- **E4, l'issue du panneau Objectif retirée** (913b99b) : « à la fin de la ronde 4 » (décision 144 c) est dit par le
  temps restant, le conseil de départ et la carte de fin, plus dans le panneau (cinq lignes le faisaient déborder).
- **E5, captures écartées du dépôt** : les relevés JSON gardent toutes les captures prises ; le dépôt garde 24 images,
  réduites à 256 couleurs (3,7 Mo).

## 4. Mesures (au conteneur, sous charge : J4 tourne à côté ; durées non comparables)

| Quoi | Valeur | Commande |
|---|---|---|
| Carnet sur les parties du Scripté (arène) | 10 parties, 0 gagnée, 10 perdues (`stockInsuffisant` au tic 7 200), 10 conformes sur 10 ; lignes sorties : debut, colonie (aparté et conseil), siteMur, citerne, perdu 10 fois chacune, lysat 1 ; aucun raid | `nice -n 19 node tools/sondes/carnet-carmin-i5.mjs --graines 1-10 --variantes complet` |
| Scripté joué comme la page, graines 1 à 60 | 60 parties, 0 raid, 0 gagnée, 60 perdues : 54 `stockInsuffisant` au tic 7 200, 5 `plusDeCellule` (17 à 5 042, 37 à 3 542, 39 à 3 432, 44 à 4 582, 53 à 6 542), 1 `plusDeCoeur` (49 à 5 081) ; 0 erreur | `nice -n 19 node tools/sondes/carmin-page-i5.mjs --graines 1-60 --fin 7300` |
| Graine 26 décidée dès le tic 0 | raid annoncé au tic 4 222 (pont 6 214, effet 4 402) ; « Cannot set properties of undefined (setting 'etat') » au tic 4 559, pile `verrouiller` (intention.js:164) ← `remplacerEpingle` (:328) ← `remplacer` (commandes.js:194) ; déjà relevé par L3-3 (lot-l3-3.md § 4.1) | `nice -n 19 node tools/sondes/carmin-page-i5.mjs --graines 26-26 --fin 7300 --decision0` |
| Journal du banc | 34 commandes (graine 26, `--decision0`, jusqu'au tic 4 550) | `node tools/sondes/carmin-page-i5.mjs --graines 26-26 --fin 4550 --decision0 --journal docs/v2/j3/captures/i5-carmin/carmin-g26-journal.json` |
| Banc 1400 × 966, graine 2 | 13 captures, 0 erreur de page, carte de fin au tic 7 200, 0 chevauchement relevé ; 229 s réel | `GRAINE=2 PREFIXE=carmin-1400-g2 ARRETS=1800,5400 FIN=7300 nice -n 19 node tools/conteneur.mjs tools/banc/i5-carmin-captures.mjs --largeur 1400 --hauteur 966 --attente 3000 --requete "mute&touch&banc&campagne=1&lieu=carmin&graine=2&automate=scripte&vitesse=0&dpr=0.5"` |
| Banc 1400 × 966, journal de la graine 26 | 15 captures, 0 erreur, 0 chevauchement relevé ; 150 s réel | `JOURNAL=1 GRAINE=26 PREFIXE=carmin-1400-g26j BESOINS=3600 ARRETS=4300,4420 FIN=4540 nice -n 19 node tools/conteneur.mjs tools/banc/i5-carmin-captures.mjs --largeur 1400 --hauteur 966 --attente 3000 --requete "mute&touch&banc&lieu=carmin&graine=26&journal=docs/v2/j3/captures/i5-carmin/carmin-g26-journal.json&vitesse=0&dpr=0.5"` |
| Banc portrait 369 × 905 | graine 2 : 7 captures, fin au tic 7 200 ; journal 26 : 7 captures ; 0 chevauchement relevé ; 0 erreur | les mêmes, `--largeur 369 --hauteur 905`, `PREFIXE=carmin-369-…` (relevés `carmin-369-*-releve.json`) |
| Avant 913b99b (même commande, graine 2) | chevauchement objectif / menace 300 × 11 px à chacune des 13 captures | relevé de la première passe (remplacé, b73fc98) |
| Essais du lot | `carmin-i5` 11 sur 11 | `nice -n 19 node --test tests/carmin-i5.test.mjs` |
| `npm run verifier` | code 0 (« vérification : 231 fichiers, syntaxe correcte ») | `nice -n 19 npm run verifier` |
| `npm run verifier-ecran` | code 0 ; Le dédale gagné au tic 5 760 ; « tous les seuils tiennent » | `nice -n 19 npm run verifier-ecran` |
| Suite complète | voir § 8 | `nice -n 19 npm test` |

## 5. Captures regardées (Read), en second relecteur d'U1

Dossier `docs/v2/j3/captures/i5-carmin/`. Regardées une à une : en 1400 × 966, g2-01 (titre), g2-02 (0:00), g2-04
(bulle colonie), g2-07 (bulle Citerne), g2-08 (bulle Carmin), g2-11 (Lampe), g2-13 (fin perdue), g26j-08 (lentille
Besoins), g26j-09 et g26j-10 (raid annoncé), g26j-12 (raid en cours), g26j-15 ; en portrait, 369-g2-02 (0:00),
369-g2-07 (fin) et la série 369-g26j.

### 5.1 Ce que je dois faire (une phrase)

Garder 100 P en stock et mes deux colonies au-dessus de 60 P jusqu'à la fin du temps (12:00), en ne pillant pas les
colonies et en gardant le P dans une Citerne, parce qu'il pourrit.

> Tiré de : Objectif « Stocke 100 P / 2 colonies à plus de 60 P / Manque 86 P / Temps restant 12:00 » (g2-02) ; bulle
> colonie « … [Récolter] la garde, [Piller] la vide. » (g2-04) ; bulle et carnet de la Citerne « le P y pourrit deux fois
> moins vite » (g2-07) ; légende Besoins « −9,9 % de P perdu par pouls, hors Citerne / −5 % dans une Citerne » (g26j-08).

### 5.2 Ce qui me menace (une phrase)

À 6:00, Carmin pourra lancer un raid qui coupe un pont vers une colonie : un second chemin me la garde ; annoncé, j'ai
16 s pour pousser vers le pont et mordre Carmin.

> Tiré de : Menace « Carmin : raids dans 6:00 / Elle coupera un pont vers une colonie. Un second chemin te la garde. »
> (g2-02) ; « Raid · 0:16 / Sur ton pont : Poussée vers lui, Morsure sur elle. » et la bulle du raid (g26j-09) ;
> « Raid en cours » (g26j-12).

### 5.3 Pourquoi perdu (pas de gagné, § 2)

La carte de fin dit « Stock trop bas » et « Moins de 100 P en stock à la fin de la ronde 4. » (g2-13), avec, derrière
elle, « Manque 24 P » et les deux pastilles pleines : j'ai tenu les colonies, pas le stock. C'est lisible.

### 5.4 Ce que je ne comprends toujours pas (du plus gênant au moins gênant)

1. **Où est Carmin ?** Le panneau Menace parle d'« elle » dès 0:00, mais rien sur la boîte ne la montre ; sa bulle
   (g2-08, tic 3 380) pointe un point bleu au bord du disque. Peinte de la couleur de la souche 2 (le bleu d'Azur au
   Premier contact), elle ne se distingue pas d'Azur (au directeur, D5).
2. **La barre de l'Objectif à 57 % à 0:00** (relevé portrait : « Amasser un stock · 57 % » ; la barre aux trois cinquièmes
   en g2-02) alors qu'il manque 86 P : OA_PROGRES mêle le stock et les colonies (0,5·S/100 + 0,5·N/60,
   objectifs-acte2.js l. 201), les colonies pleines au départ comptent pour moitié.
3. **Deux formats du même raid** : la Menace dit « Raid · 0:16 », l'épingle d'I4 « Raid dans 17 s » (g26j-09) ; après
   l'effet, l'épingle dit « Raid dans 0 s » et la bulle « dans 0:00 » pendant que la Menace dit « Raid en cours »
   (g26j-12 ; la bulle est en partie un effet du banc, E3).
4. **La Lampe en fin de partie** (g2-11, tic 5 400) : « Lampe dans 2:59 / Elle brûlera le flocon marqué. » remplace le
   raid dans la Menace ; aucun flocon ne se lit comme « marqué » sur l'image, et Carmin n'en a rien dit avant.
5. **« 0 P » au bandeau** (g2-02 à g2-13) à côté de « Manque 86 P » : le chiffre du bandeau n'est pas le stock de
   l'objectif ; rien ne dit lequel compte.
6. **La bulle et le carnet disent la même chose en même temps** (g2-07 : bulle Citerne et conseil siteMur).
7. **Les pastilles** ne sont pas nommées : je devine qu'elles sont les deux colonies (une pleine en g2-04).
8. **« Cœur affamé → flocon »** (g2-04 à g2-08) : l'étiquette ne dit pas lequel.
9. **Portrait** (369-g2-02) : pas de grammaire d'U1 ; « Carmin : raids dans » coupé (le « 6:00 » est caché), et le
   « 12:00 » de la ligne d'en dessous, qui est le temps restant, se lit comme le délai du raid ; « Amasser un stock ·
   57 % » ne dit ni 100 P ni 60 P ; pas de bulle.

## 6. Choix (pas écrits au cahier ; au directeur)

- **C1** `LIEUX_BANC_ACTE_II` (Carmin seul au banc) et `grammaireU1` (l'acte I et Carmin ; Le dédale garde son écran).
- **C2** le raid daté au tic (`desRonde` − 1) × 1 800, puis « peut lancer un raid » (la logique ne date pas le raid
  suivant) ; la souche 3 écrite en dur dans `ecranDuLieu` et `rencontres.js` (la seule qui raide à l'acte II).
- **C3** le stock du panneau lu à l'écran (stocks P des cellules du joueur, champ 36, et trésors de ses cœurs, champ
  11) : une approximation de `stockMarque` (la logique ne compte que le corps relié à un cœur et ses chantiers) ; la
  trame ne porte pas le stock de l'objectif.
- **C4** tous les textes du § 1.2 et § 1.3, leurs ancrages, les titres de fin, la légende Besoins (statique : la carte
  ne colore pas le P qui pourrit), et l'issue du panneau retirée (E4).
- **C5** pas d'ancre de page en jeu pour le jour 7 (la page sort à la carte de titre).
- **C6** les PNG des captures réduits à 256 couleurs et triés (E5).

## 7. Au directeur

- **D1** La page ne fait pas décider le Scripté au tic 0 (principal.js l. 284), l'arène si : les chiffres de L3 (arène)
  ne se transportent pas à la page (§ 3 E1, § 4).
- **D2** Plantage de la logique à la graine 26 décidée dès le tic 0 (tic 4 559, `remplacer` → `verrouiller` sur un
  jeton absent) : connu de L3-3 (lot-l3-3.md § 4.1), toujours là.
- **D3** `lampeEvitee` n'est jamais écrit par la logique : la page du jour 7 dit toujours « restée ».
- **D4** La clé de session `plasmode.v2.seul` porte la **graine** du lieu joué seul (`creerSeance({ bloc, seul })` :
  graine = seul) ; `tools/banc/ui-u1-captures.mjs` y met le rang (`LIEUX_ACTE_I.indexOf(LIEU)`) et `dedale-l25.mjs`
  « 2 » : leurs parties ne jouent pas la graine de leur requête.
- **D5** Carmin peinte en bleu (souche 2 de l'écran), comme Azur ; son corps ne se voit presque pas (§ 5.4, 1).
- **D6** La Lampe de l'observateur à Carmin prend la Menace en fin de partie (§ 5.4, 4).
- **D7** Le raid est rare : 0 sur 60 graines comme la page, 1 sur 30 à l'arène (lot-l3-3.md l. 63).
- **D8** Pas de grammaire d'U1 en portrait (§ 5.4, 9).

## 8. Suite complète et vérificateurs

- `nice -n 19 npm test` sur b73fc98 (le code final ; ce commit de rapport ne touche que `docs/`) : 2 592 essais,
  2 586 passent, 6 échouent, les six de la dette (n° 533 coupe de tronc contournée, 534 vraie boucle, 661 exploration
  clairsemée, 663 et 664 famines du tiers lointain, 2381 « trésor : à deux nutriments … ») ; 1 981 s, sous charge.
- Première suite, sur b2e8382 : 2 591 essais, 2 584 passent, 7 échouent : les six de la dette et n° 1145 de
  `lentilles-acte2` (« lot I4 : l'épingle d'un Troc proposé … », la ligne de parade du raid montrée hors de Carmin),
  corrigé par 54f3e6d ; `lentilles-acte2` et `carmin-i5` rejoués seuls ensuite : 18 sur 18.
- `nice -n 19 npm run verifier` : code 0. `nice -n 19 npm run verifier-ecran` : code 0.
- Registres : `node tools/verif-j3.mjs --taches` ok (attente : « I5-carmin : aucune contre-épreuve inscrite ») ;
  `--registre` ok (114 critères) ; `--criteres-md` régénère criteres.md (J3-97, J3-98, J3-99 : la part de Carmin, état
  « en cours » inchangé).
