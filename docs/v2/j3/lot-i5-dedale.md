# Lot I5-dédale du J3 : l'interface du Dédale (textes, carnet, carte de fin, aide, séance de la page)

Lot I5-dédale (cahier du J3, rang 16 du § 7.1 ; partie 5 § 4, § 10.C ; décisions 44, 108 (i) et 115 (c)). Base : `j3` =
e758df9 (la contre-épreuve de L2, tâche 4). Ce lot ne touche que l'interface du Dédale : ni la logique, ni les données du
lieu (`src/logique/` et `src/logique/lieux/dedale.json` inchangés ; `git diff e758df9 -- src/logique` est vide).

**En bref.**
- Le dédale a ses textes : la page du jour 13, cinq apartés et quatre conseils, une ligne de fin par cause, l'aide de
  Déplacer le cœur. Ils sont écrits dans `src/interface/textes/acte2.js`, chacun sur une ligne de table. Ce sont des
  **propositions** au directeur (décision 44, § 7).
- `CAMPAGNE` (`textes/campagne.js`) porte les six lieux de l'acte II ; seul Le dédale a sa page.
- Le carnet de l'acte II (`creerCarnetActe2`) sort chaque ligne une fois, à son événement. Sur 30 parties du Scripté
  (graines 1 à 10, trois variantes), les 30 sont conformes.
- 115 (c) : la page et les lignes du cul-de-sac disent « ne mène(nt) nulle part », et s'ancrent sur b1 et b2.
- 108 (i) : la carte de fin dit « Ton cœur de départ est mort. » pour `plusDeCoeur` comme pour `coeurDepartMort`. La cause
  `coeurDepartMort` avait le titre « Fin datée » (repli) ; elle a désormais « Cœur de départ mort ».
- La page se joue au Dédale seul (`?banc&lieu=dedale`) : carte de titre, carte de fin, bloc de l'acte II. Pas de
  [Continuer] après Le dédale tant que L'étau n'est pas livré à l'écran.
- Les essais sont commis d'abord, vus en échec, puis le code. Les neuf mutations du lot sont toutes prises.

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après e758df9)

| Commit | Contenu |
|---|---|
| 55a28ea | essais d'abord, vus en échec (§ 4.1) ; commis seuls : `tests/carnet-acte2.test.mjs` et `tests/page-acte2.test.mjs` (neufs), et trois essais refondus (`carnet-acte1`, `textes-j2`, `campagne`, formes d'avant citées) |
| f8d983c | essais corrigés, seuls (écart E1) : la trame fabriquée de l'essai (4) avec sa maille et sans `.buffer`, la durée attendue de l'essai (6) à 7:51 ; formes d'avant citées |
| 81a3842 | code : textes, `CAMPAGNE`, carnet de l'acte II, carte de fin, aide, séance de la page, `principal.js`, sonde `carnet-dedale-i5.mjs` |
| c7445ea | essai d'abord : fumée de `tools/sondes/mutations-i5d.mjs` (script absent), vue en échec, commise seule |
| 27bd11e | outil : `tools/sondes/mutations-i5d.mjs` |
| (rapport) | ce rapport, registres (criteres.json et .md, taches.md, batteries/budget.md) |

### 1.2 Les textes du Dédale (`src/interface/textes/acte2.js`, section « lot I5-dédale »)

Tous sont proposés au directeur (décision 44 : « I5 les écrit dans la voix du laborantin, chacun avec son événement
d'ancrage mesuré sur les parties du Scripté, et les soumet au directeur avant le commit », SPEC l. 335 à 337 ; écart E2).

**Page du carnet, jour 13** (`PAGES_ACTE_II[13]`, voix du laborantin ; une seule page, sans porte) :

> Jour 13 — Trois cercles de verre autour d'elle, chacun ouvert d'un seul côté. Au fond de deux couloirs, j'ai mis un
> grain : ces couloirs ne mènent nulle part. Je ne note qu'une chose, le moment où son premier cœur passe le dernier
> cercle.

**Lignes du carnet** (`LIGNES_ACTE_II`, forme de `LIGNES_ACTE_I` ; ancrages dans `carnet.js`, `ANCRAGES_ACTE_II`) :

| Id | Voix | Texte | Ancrage (événement du champ 17) |
|---|---|---|---|
| dedale.debut | conseil | Seul ton cœur de départ compte : mène-le hors du dernier cercle de murs. Touche-le, puis [Déplacer le cœur]. | la première trame du lieu |
| dedale.faim | conseil | Ton cœur affamé avance seul, d'un pas par pouls : trop lent pour sortir à temps. Mène-le : [Déplacer le cœur]. | premier `coeurDeplace`, cause faim |
| dedale.marche | aparté | Son cœur se met en route. Il suit ses propres fils. | premier `coeurDeplace`, cause commande (§ 4.4 : « premier déplacement du cœur ») |
| dedale.culDeSac.aparte | aparté | Le couloir s'arrête sur le grain. Il ne mène nulle part. | premier `gisementAtteint` du joueur sur b1 ou b2 (115 c) |
| dedale.culDeSac.conseil | conseil | Ce couloir ne mène nulle part : son flocon te nourrit, la sortie est ailleurs. Garde la branche, ou rends-la : [Rétracter]. | idem |
| dedale.rendu.aparte | aparté | Elle a retiré une branche. Là où elle est passée, elle ne repousse pas. | premier `retracte` du joueur |
| dedale.rendu.conseil | conseil | Une branche rendue laisse sa trace : tes pointes n'y repoussent pas de sitôt. La lentille Traces la montre. | idem |
| dedale.gagne | aparté | Son premier cœur a passé le dernier cercle. | `lieuGagne` |
| dedale.perdu | aparté | Son premier cœur n'a pas passé le dernier cercle. | `lieuPerdu` |

Le conseil du cul-de-sac dit le choix que 115 (c) lit dans b2 : « tenu ou rendu ». Celui de la branche rendue dit le
mucus du noyau (partie 4 § 3.5 : la trace repousse les pointes ; la lentille Traces est complète au Dédale,
`tracesComplete` de dedale.json).

**Carte de fin** (`ISSUES_ACTE_II`, `LIGNES_ISSUE.dedale`, `ligneIssue`) : titres « Objectif tenu », « Plus de cœur », «
Fin datée », « Objectif manqué » (inchangés, `ISSUES` et `ISSUES_J2`) et « Cœur de départ mort » (neuf) ; quatrième ligne
de la carte : « Ton cœur de départ est sorti. » (objectif), « Ton cœur de départ est mort. » (`plusDeCoeur`,
`coeurDepartMort` ; 108 i), « Ton cœur de départ n'est pas sorti à temps. » (`finDatee`, `objectifManque`). Un lieu de
l'acte I garde ses trois lignes.

**Aide des gestes** (`AIDE_GESTES_ACTE_II`, `aideGestes(notions)`) : « Touche ton cœur : sa feuille. [Déplacer le cœur],
puis touche la cellule de ton corps où le mener ; le fantôme dit ses pas et leur prix, puis [Confirmer]. » Elle s'ajoute
aux gestes de l'acte I quand `deplacerCoeur` est parmi les notions du lieu, et seulement alors.

Tous ces textes passent le relevé du lexique (`tests/aides/lexique.mjs`, `relever`) : page et apartés à la voix du carnet
(aucun mot d'`INTERDITS_CARNET`), conseils, lignes de fin et aide au lexique.

### 1.3 `CAMPAGNE` et l'acte II (`src/interface/textes/campagne.js`)

`CAMPAGNE` gagne les six lieux de l'acte II à la suite de l'acte I, dans l'ordre de `LIEUX_ACTE_II` (rangs 4 à 9) : `acte:
2`, le jour du § 4.1 (7, 9, 10, 12, 13, 15), le titre « Acte II · Jour n · Nom » et la question du lieu (partie 4 § 3).
Seul Le dédale a sa page ; les autres ont `page: null`, et `pageDuLieu` rend une page vide (`{ titre: '', texte: '' }`)
jusqu'à leur I5. Pour un lieu de l'acte II, `pageDuLieu` rend la page gelée elle-même (aucune porte). Aucun autre fichier
de `src/` n'écrit « Le dédale » (essai (3)).

### 1.4 Le carnet de l'acte II (`src/interface/carnet.js`)

- Le corps de `creerCarnetActe1` devient `carnetDeLignes(lignes, ancrages, grandeurs, pages)`, commun aux deux actes ;
  `creerCarnetActe1` l'appelle avec `LIGNES_ACTE_I` et `ANCRAGES_ACTE_I` (comportement inchangé : `tests/carnet-acte1.test.mjs`
  passe).
- `CULS_DE_SAC_DEDALE = [1, 2]` (b1 et b2 de dedale.json, § 0.22), `ANCRAGES_ACTE_II` (tableau du § 1.2),
  `ANCRAGES_PAGES_ACTE_II[13]` (un cul-de-sac atteint par le joueur), `creerCarnetActe2({ lieu })`, qui expose de plus
  `page()` : `{ jour, temps }` quand l'événement de la page est venu, sinon null.

### 1.5 La carte de fin et l'aide (`src/interface/ecran-j2.js`)

`carteFinLieuModele(carte)` rend `{ titre, lignes }` ; `montrerFin` l'affiche. Titre : `ISSUES`, puis `ISSUES_J2`, puis
`ISSUES_ACTE_II`, repli « Fin datée ». `montrerAide(retour, notions)` lit `aideGestes(notions)` ; la carte de titre passe
`t.notions`.

### 1.6 La séance de la page au Dédale (`src/jeu/page.js`, `src/jeu/principal.js`)

- `LIEUX_ECRAN_ACTE_II = ['dedale']` : l'adresse admet `&lieu=dedale` et refuse les autres lieux de l'acte II.
- `creerSeance({ lieu: 'dedale' })` joue le lieu seul (rang 8 de `LIEUX_CAMPAGNE`, graine donnée, sans état porté).
- `carteTitre()` porte `notions` : notions et aides du lieu, que l'aide lit.
- `issue()` : après un lieu de l'acte II, [Continuer] seulement vers un lieu livré à l'écran dont les données sont là (au
  Dédale : [Rejouer] seul ; Choix C4). `continuer()` refuse sans [Continuer] (RangeError). L'acte I est inchangé.
- `bloc()` : au rang d'un lieu de l'acte II livré à l'écran, le bloc de l'acte II (`ecrireBlocCampagneII`, 72 octets) ;
  `creerSeance({ bloc })` relit un bloc de 72 octets par `lireBlocCampagneII`. L'acte I garde le bloc du J2 (58 octets).
- `politiqueDe('dedale')` : le conseil du Scripté du Dédale (`&automate=scripte`, `&robot=1`), comme à l'arène.
- `principal.js` : `chargerLieux` charge aussi `dedale.json` ; le lieu, le journal du banc, le carnet
  (`creerCarnetActe2` à l'acte II), l'automate à l'écran et le conseil lisent `LIEUX_CAMPAGNE` ; à l'acte II, aucune
  sauvegarde périodique, ni à l'entrée, ni à la page cachée (Choix C5). Vérifié par `node --check` seulement (§ 6).

### 1.7 Sondes (décisions 78 f et 86 j)

- `tools/sondes/carnet-dedale-i5.mjs` (`jouerAvecCarnet`, `attendues`, CLI ; fumée : essai (8) de
  `tests/carnet-acte2.test.mjs`) : la partie du Scripté du Dédale avec le carnet nourri d'une trame par tic, comme à la
  page (aux tics où le Scripté décide, la trame qu'il lit, par `envelopper` ; aux autres, une trame prise et rendue). Les
  événements bruts de la partie disent, une seconde fois et à part du carnet, quand chaque ligne doit sortir.
- `tools/sondes/mutations-i5d.mjs` (fumée : `tests/outils-diagnostic.test.mjs`, « mutations-i5d ») : les neuf mutations
  du § 4.2.

## 2. Les critères

| Critère | Part du Dédale | État au registre |
|---|---|---|
| J3-97 Carnet de l'acte II | `tests/carnet-acte2.test.mjs` (1) à (4) : source unique `CAMPAGNE`, page du jour 13 et son ancrage, aucun mot interdit au carnet, aucun autre module n'écrit le nom du lieu. Aucune ligne du Dédale ne nomme une structure, donc aucune puce n'est attendue. Pages 7, 9, 10, 12, 15 et arène (Z1) : à faire | en cours |
| J3-98 Textes de l'acte II | (2), (4), (6), (7) : relevé du lexique de chaque texte du Dédale ; (5) : chaque ligne sort une fois, à son événement, sur les parties du Scripté (graine 1, et de plus graine 2 et autoCoupe), deux lignes ensemble passent l'une après l'autre | en cours |
| J3-99 Campagne de l'acte II à l'écran | `tests/page-acte2.test.mjs` (1) à (4) : adresse, titre lu de `CAMPAGNE`, carte de fin, bloc. Le reste (La lampe vers Carmin, fin de l'acte II, reprise à Mer de sel, bloc du J2 qui ouvre Carmin, passe au conteneur) est à I5-etau, après L7 | en cours |

## 3. Le carnet sur les parties du Scripté (sonde, graines 1 à 10)

`nice -n 19 node tools/sondes/carnet-dedale-i5.mjs --graines 1-10` (trois variantes, 7 300 tics) : 30 parties, **30
conformes** (chaque ligne sortie est une ligne attendue, une fois, jamais avant son événement, l'une après l'autre). 10
gagnées (toutes en complet), 20 perdues (autoCoupe : `plusDeCoeur` ; sansDeplacer : `finDatee`). Les tics de victoire du
complet (5 770, 6 130, 6 150, 5 760, 6 440, 6 230, 6 240, 5 900, 7 100, 6 230) sont ceux du Scripté joué sans prise de
trame par la sonde : prendre une trame à chaque tic ne change pas la partie.

| Ligne | Parties où elle sort (sur 30) |
|---|---|
| dedale.debut, dedale.faim | 30 |
| dedale.marche | 10 (le complet seul : autoCoupe et sansDeplacer ne commandent aucun pas) |
| dedale.culDeSac (aparté et conseil) ; page du jour 13 | 21 (complet 8 sur 10 : graines 1 et 6 n'atteignent ni b1 ni b2) |
| dedale.rendu (aparté et conseil) | 12 (complet 4 sur 10 : graines 2, 3, 5, 9) |
| dedale.gagne | 10 |
| dedale.perdu | 20 |

Retard le plus long entre l'événement et la sortie : 6,1 s (graine 10, sansDeplacer, `dedale.perdu`, derrière une autre
ligne). Graines 1 et 2 du complet, et 1 en autoCoupe (événement en tic, sortie en secondes) :

| Partie | Lignes (tic de l'événement → sortie) |
|---|---|
| graine 1, complet | debut 0 → 0 ; faim 1 139 → 113,9 ; marche 1 809 → 180,9 ; gagne 5 770 → 577 |
| graine 1, autoCoupe | debut 0 → 0 ; faim 1 139 → 113,9 ; culDeSac aparté 4 039 → 403,9, conseil → 409,9 ; perdu 4 717 → 471,7 |
| graine 2, complet | debut 0 → 0 ; faim 1 199 → 119,9 ; marche 1 819 → 181,9 ; culDeSac 5 159 → 515,9 et 521,9 ; rendu 5 760 → 576 et 582 ; gagne 6 130 → 613 |

Aucune des 30 parties ne finit par `coeurDepartMort` : la ligne de cette cause est éprouvée par l'essai (6), sur une
carte fabriquée.

## 4. Essais et mutations

### 4.1 Essais d'abord (55a28ea), vus en échec

`nice -n 19 node --test tests/carnet-acte2.test.mjs tests/page-acte2.test.mjs tests/campagne.test.mjs` sur 55a28ea, sans
le code : 7 réussis, 3 en échec. `campagne.test.mjs` « J2-37 », essai 2 (`CAMPAGNE` sans l'acte II) ;
`carnet-acte2.test.mjs`, ERR_MODULE_NOT_FOUND (`tools/sondes/carnet-dedale-i5.mjs`) ; `page-acte2.test.mjs`, SyntaxError
(pas d'export `LIEUX_ECRAN_ACTE_II`). `carnet-acte1` et `textes-j2`, refondus, passaient sur l'ancien code. La fumée de
`mutations-i5d.mjs` (c7445ea) échouait seule (« Cannot find module »).

Après le code : `nice -n 19 node --test --test-concurrency=2` sur `carnet-acte2`, `page-acte2`, `carnet-acte1`,
`textes-j2`, `campagne`, `lexique`, `ecran-j2`, `page-j2`, `frontiere`, `page`, `carnet-fil`, `textes-eveil`,
`campagne-acte2` : 125 essais sur 125 (48,7 s, sous charge).

### 4.2 Mutations (copie jetable, une à la fois)

`git worktree add --detach /home/user/plasmode-i5d-mut 27bd11e`, puis `nice -n 19 node tools/sondes/mutations-i5d.mjs
/home/user/plasmode-i5d-mut` : **9 sur 9 prises** (24 s, sous charge ; code 0). La copie a été retirée ensuite.

| Id | Mutation | Essais qui échouent |
|---|---|---|
| M1 | le cul-de-sac ancré sur G3 au lieu de b2 | carnet-acte2 (2) et (4) |
| M2 | une ligne déclenchée non retenue (elle sort deux fois) | carnet-acte2 (5) |
| M3 | la cause `coeurDepartMort` sans sa ligne | carnet-acte2 (6) |
| M4 | Déplacer le cœur dans l'aide sans la notion | carnet-acte2 (7) |
| M5 | la page du jour 13 sans « nulle part » | carnet-acte2 (2) |
| M6 | [Continuer] offert après Le dédale | page-acte2 (3) |
| M7 | le bloc du J2 au rang du Dédale | page-acte2 (4) |
| M8 | la carte de titre lue au rang de `LIEUX_ACTE_I` | page-acte2 (2) |
| M9 | le titre de `coeurDepartMort` oublié (« Fin datée ») | carnet-acte2 (6) |

## 5. Écarts

- **E1. Deux essais corrigés après leur commit** (f8d983c, avant le code, formes d'avant citées) : l'essai (4) fabriquait
  sa trame sans maille et lisait `.buffer` d'un ArrayBuffer (la fabrique refusait la trame) ; l'essai (6) attendait «
  Durée 7:52 » pour le tic 4 716, faute de calcul (`duree` arrondit à la seconde inférieure : 471,7 s donne 7:51, comme «
  Durée 9:00 » pour le tic 5 399 de l'acte I). Aucune assertion n'est affaiblie.
- **E2. Textes commis avant l'accord du directeur.** La décision 44 dit de les soumettre « avant le commit ». Ce lot
  travaille seul, sans question possible : les textes sont commis comme propositions, chacun sur une ligne de table
  (`textes/acte2.js`), et le § 7 les soumet. Le directeur les change là seulement.
- **E3. J3-98 se relève dans `tests/carnet-acte2.test.mjs`**, non dans `tests/lexique.test.mjs` comme le dit la mesure
  du critère : l'essai du lexique n'importe aucun texte de l'acte II. Le relevé est le même (`tests/aides/lexique.mjs`).
- **E4. Essais refondus** (55a28ea, formes d'avant citées dans les fichiers) : `carnet-acte1.test.mjs` (1) et (2),
  `textes-j2.test.mjs` (titres et pages de l'acte I), `campagne.test.mjs` (J2-37, 2) lisaient `CAMPAGNE` comme les seuls
  quatre lieux de l'acte I ; ils lisent désormais sa part de l'acte I et vérifient que l'acte II suit.
- **E5. J3-98 sur la graine 1 seule ne voit ni le cul-de-sac ni la branche rendue** (la graine 1 du complet n'atteint ni
  b1 ni b2 et ne rétracte rien). L'essai (5) joue donc aussi la graine 2 (complet) et la graine 1 en autoCoupe.

## 6. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, deux processus lourds au plus, sous charge)

| Quoi | Valeur | Commande |
|---|---|---|
| sonde du carnet, 30 parties | 30 conformes sur 30 ; 130 s en tout (2,2 à 6,5 s par partie), sous charge | `nice -n 19 node tools/sondes/carnet-dedale-i5.mjs --graines 1-10` |
| mutations | 9 sur 9 prises, 24 s, sous charge | `nice -n 19 node tools/sondes/mutations-i5d.mjs <copie jetable>` |
| essais ciblés | 125 sur 125, 48,7 s, sous charge | `nice -n 19 node --test --test-concurrency=2 tests/carnet-acte2.test.mjs tests/page-acte2.test.mjs …` (§ 4.1) |
| fumée de mutations-i5d | 1 sur 1 | `nice -n 19 node --test --test-name-pattern="mutations-i5d" tests/outils-diagnostic.test.mjs` |
| `principal.js`, `page.js` | syntaxe valide | `node --check src/jeu/principal.js` ; `node --check src/jeu/page.js` |
| suite complète | voir § 9 | `nice -n 19 npm test` |

Pas de navigateur au conteneur dans ce lot : le chemin de `principal.js` (chargement de dedale.json, carnet de l'acte II
à l'écran, cartes, aide) n'est pas joué dans une page. Aucune capture n'est prise (§ 8).

## 7. Au directeur

1. **Les textes du Dédale (décision 44).** Le tableau du § 1.2 et la page du jour 13 sont proposés tels quels. Chaque
   ancrage est mesuré au § 3. Sont-ils adoptés ?
2. **Choix C1, la page du jour 13 sans porte.** Une seule page. Son ancrage est le premier cul-de-sac atteint (b1 ou b2) :
   21 parties sur 30, et 8 sur 10 en complet ; jamais à la graine 1 du complet. Le carnet l'expose (`page()`), mais aucun écran ne
   la montre en cours de partie : la carte de titre la montre déjà, comme à l'acte I. Faut-il une page qui s'ouvre au
   cul-de-sac ?
3. **Choix C2, les ancrages neufs.** `faim` (premier pas de faim), `marche` (premier pas commandé, § 4.4), `culDeSac`
   (b1 ou b2, 115 c), `rendu` (première rétractation du joueur). `faim` ne lit pas l'organisme (la trame de
   `coeurDeplace` ne le porte pas) : au Dédale, sans rivale, c'est le joueur ; un lieu à rivales devra lire le cœur.
4. **Choix C3, le titre « Cœur de départ mort »** pour la cause `coeurDepartMort`, qui tombait sur « Fin datée ».
5. **Choix C4, pas de [Continuer] après Le dédale** tant que L'étau n'est pas livré à l'écran (`LIEUX_ECRAN_ACTE_II`).
6. **Choix C5, aucune sauvegarde à l'acte II dans `principal.js`.** La sauvegarde du J2 écrit le bloc du J2, que le J2 ne
   relit pas au-delà du rang 4. Le conteneur de l'acte II et la reprise sont de J3-99, avec I5-etau. Le crochet de banc
   `sauver()` reste ouvert : au Dédale, il écrirait un bloc illisible.
7. **`CAMPAGNE` porte les six lieux de l'acte II**, cinq avec `page: null`. Quatre essais sont refondus (E4).
8. **L'acte II n'a pas encore de lignes du laborantin communes.** Le Dédale a un observateur (dedale.json : laborantin,
   lampe, sel, antibiotique) ; ses annonces et ses interventions n'ont aucune ligne au carnet de l'acte II. Faut-il des
   lignes communes à l'acte II, ou une par lieu ?
9. **La ligne du Dédale de J3-89** (D6 de lot-l2-4.md, proposée pour I5-dédale) n'est pas faite : le cahier la lie à la
   tâche 4 du lot du lieu (J3-89 : « une ligne par lieu à la tâche 4 de chaque lot de lieu »). À quel lot revient-elle ?
10. **Les lignes de `controle-acte2` du lieu** (106 f) restent à I4, et les versos des allèles de l'acte II (106 g, laissés
    à « I5 » par lot-i3.md) ne sont propres à aucun lieu. L'aparté `mortPhage` (lot-r4.md) attend Trois cœurs.
11. **`tools/carnet.mjs` (J3-97, arène)** est en Z1 ; il n'est pas écrit ici.

## 8. Non fait

- Captures de la carte de titre, du carnet et de la carte de fin : aucun navigateur au conteneur dans ce lot (B1, B2).
- La page qui s'ouvre au cul-de-sac (C1), les lignes communes du laborantin (point 8), la ligne de J3-89 (point 9).
- La reprise et le conteneur de sauvegarde de l'acte II, la carte de fin de l'acte II, le passage de La lampe à Carmin
  (J3-99, I5-etau).
- Les textes des autres lieux de l'acte II (leurs I5).

## 9. Suite complète, vérificateur, registres

- `nice -n 19 npm test` à 27bd11e : 2 164 essais, 2 158 réussis, 6 en échec, exactement les six de la dette : 440 (coupe
  de tronc contournée), 441 (vraie boucle), 558 (exploration clairsemée), 560 et 561 (famines du tiers lointain), 2035 («
  trésor : à deux nutriments … base de non-régression prise à 05807ab »). 16 min 39 s de temps mural, 50 min de temps
  de calcul (user), sous charge.
- `nice -n 19 npm run verifier` : code 0 (« recalages : 1 lieu livré, 0 clé changée, toutes inscrites » ; « vérification :
  223 fichiers, syntaxe correcte »).
- Registres : `docs/v2/j3/criteres.json` (J3-97, J3-98, J3-99 « en cours », part du Dédale, commit 81a3842), table rendue
  par `node tools/verif-j3.mjs --criteres-md` ; `docs/v2/j3/taches.md` (ligne de la tâche I5-dédale ; `node
  tools/verif-j3.mjs --taches` : ok, aucune violation, « aucune contre-épreuve inscrite » en attente) ;
  `docs/v2/j3/batteries/budget.md` (ligne I5-dédale : aucun run, 0 heure-cœur au plafond ; travail local d'environ 0,9
  heure-cœur, dont 0,83 pour la suite complète).
