# Jalon 1, lot B : l'interface (B1 à B6)

Ce rapport rend le lot B du jalon 1 (cahier du J1, § 7.6), après B0. Branche `j1-interface`, commits locaux, rien de poussé.
Chaque chiffre vient d'une commande passée sur cette branche ; la commande est donnée à côté.

**En bref.**
- Six étapes, six commits : l'horloge et la touche Maj (B6), le contrôle, la sélection, les paliers et les marges (B1), les
  textes d'Éveil et le carnet (B4), l'observateur et l'automate à l'écran (B5), l'écran au-dessus de la toile (B2), la
  toile des lentilles (B3).
- Les essais du lot B : 101 essais dans 10 fichiers, 96 passent, 0 échoue, 5 sont sautés. Les 5 sautés attendent les
  fichiers du lot A (`src/jeu/partie.js`, `src/logique/lieux/eveil.json`, les trames de J1-01), absents de cette
  branche.
- La suite entière, passée en trois morceaux de moins de 2 minutes : 458 essais, 452 passent, 0 échoue, 6 sautés. Le
  vérificateur est correct.
- Chaque fichier d'essais a été vu en échec avant le code qu'il essaie.
- J1-17 (gestes) et la règle du bouton droit sont tenus. La part B de J1-24 (l'horloge) aussi.
- J1-11, J1-14, J1-15, J1-16 et J1-18 sont écrits et passent sur des trames fabriquées. Leur mesure sur les parties
  réelles attend le lot A.

Le lot A (le lieu, `src/jeu/partie.js`) s'écrit en parallèle. Sa branche `j1-lieu` est encore à `ac0e1e2` d'après
`git worktree list`. Le lot B a donc codé contre le contrat du § 3 et des trames fabriquées par la fabrique de B0
(`tests/aides/eveil-trame.mjs`, au-dessus de `fabriquerTrame`), sans écrire aucun fichier du lot A.

## Commits

| Commit | Étape | Titre |
|---|---|---|
| `f9ceb11` | B6 | v2 : horloge du J1, crédit de 4 ms par image, × 0,5 tenu par Maj et vitesse effective (lot B, B6) |
| `44bc836` | B1 | v2 : contrôle et sélection du J1, paliers et marges de la caméra, touchers bruités (lot B, B1) |
| `fd2c126` | B4 | v2 : textes d'Éveil et file du carnet, apartés et conseils une fois chacun, 6 s par ligne (lot B, B4) |
| `a81494a` | B5 | v2 : observateur et automate à l'écran, décisions sur ce que l'écran montre, gestes bruités au contrôle (lot B, B5) |
| `d4cc77a` | B2 | v2 : bandeau, feuille du bas, question, carte de lecture et loupes, puces des premières apparitions, cartes de titre et de fin (lot B, B2) |
| `cc1a66d` | B3 | v2 : lentille Flux, épingles, taches floues, flèche du cœur affamé, contours, cœur et Lobe gras sur la toile 2D (lot B, B3) |

Le présent rapport fait le septième commit.

## Fichiers

Seuls les fichiers que le § 3.2 et l'en-tête de tâche donnent au lot B sont touchés, plus des essais et des aides d'essai.
Aucun essai déjà là n'est retouché : ceux du socle sur la caméra, les gestes et l'horloge passent tels quels.
Liste tirée de `git show --name-status` sur les six commits ; tailles par `wc -l`.

| Fichier | Étape | Nouveau ou ajout | Lignes | Rôle |
|---|---|---|---|---|
| `src/interface/controle.js` | B1 (et B2) | nouveau | 325 | les gestes deviennent des commandes, des changements de vue et des états de l'écran |
| `src/interface/selection.js` | B1 | nouveau | 158 | ce que désigne un toucher, l'aimant, la loupe de sélection, la cible d'un Appel |
| `src/interface/camera.js` | B1 | ajout (+108) | — | paliers × 1, × 1,5, × 2 ; marges de 58 px ; garder la cible au-dessus de la feuille |
| `src/interface/gestes.js` | B6 | ajout (+7) | — | `TOUCHES_J1` : la table du socle, plus Maj des deux côtés |
| `src/jeu/horloge.js` | B6 | ajout (+135, −13) | — | règle du crédit, × 0,5 tenu par Maj, vitesse effective |
| `src/interface/textes/eveil.js` | B4 (et B2) | nouveau | 234 | page Jour 1, apartés, conseils, étiquettes, modèles de phrase, feuilles, cartes |
| `src/interface/carnet.js` | B4 | nouveau | 121 | la file du carnet : une ligne à la fois, 6 s chacune, une fois par événement |
| `src/interface/observer.js` | B5 | nouveau | 105 | ce que l'écran montre (§ 3.7) |
| `src/interface/automates/ecran.js` | B5 | nouveau | 142 | l'automate à l'écran : les décisions du scripté d'Éveil sur observer, jouées par gestes |
| `src/interface/hud.js` | B2 | nouveau | 735 | bandeau, boutons, feuille du bas, question, carte de lecture, loupes, puces, cartes de titre et de fin |
| `src/interface/lentilles.js` | B3 | nouveau | 280 | la toile 2D : Flux, épingles, taches, flèche de faim, contours, cœur, Lobe gras, ruban |
| `tests/aides/eveil-trame.mjs` | B1 | nouveau | 190 | trames d'Éveil fabriquées, et les états fabriqués de J1-18 |
| `tests/aides/touchers.mjs` | B1 | nouveau | 171 | touchers bruités, règle D13, intervalle de Wilson |
| `tests/aides/dom.mjs` | B2 | nouveau | 78 | un document factice (éléments, attributs, écouteurs, contexte 2D qui note ses appels) |
| `tests/horloge-j1.test.mjs` | B6 | nouveau | 208 | 14 essais |
| `tests/gestes-j1.test.mjs` | B6 | nouveau | 51 | 3 essais |
| `tests/camera-j1.test.mjs` | B1 | nouveau | 139 | 8 essais |
| `tests/controle.test.mjs` | B1 (et B2) | nouveau | 420 | 18 essais (J1-17) |
| `tests/selection.test.mjs` | B1 | nouveau | 256 | 16 essais (J1-18) |
| `tests/textes-eveil.test.mjs` | B4 (et B2) | nouveau | 253 | 9 essais (J1-16) |
| `tests/observer.test.mjs` | B5 | nouveau | 261 | 6 essais (J1-14, J1-11) |
| `tests/hud.test.mjs` | B2 | nouveau | 368 | 14 essais |
| `tests/puce.test.mjs` | B2 | nouveau | 197 | 8 essais (J1-15) |
| `tests/lentilles.test.mjs` | B3 | nouveau | 149 | 5 essais |

Le lexique du J0 (`src/interface/textes/lexique.js`, `tests/aides/lexique.mjs`, `tests/lexique.test.mjs`) est employé
tel quel : il n'a changé que dans le commit du directeur (`b9f8fce`), d'après `git log 3302be4..HEAD` sur ces trois
fichiers.

Chaque module de `src/interface/` n'importe de `src/logique/` que par `lecteur-trame.js`, et rien de `src/jeu/` :
`tests/frontiere.test.mjs` passe (10 essais sur 10).

## API

### `src/jeu/horloge.js` (ajouts, B6)
- `BUDGET_IMAGE = 4` (ms par image), `CREDIT_MAX = 8` (ms), `SEUIL_ECART = 0.05`.
- `creerHorloge({ dt = 0.1, ticsMax = 5 })` → `{ dt, ticsMax, vitesse, alpha }`. C'est la forme du socle ; l'état du J1
  est rangé à part, dans une table faible.
- `regler(horloge, vitesse)` : 0, 1, 2 ou 4, comme au socle. Maj tenue, la vitesse prend effet au relâchement.
- `ralentir(horloge, oui)` : × 0,5 tant que `oui`, la vitesse réglée ensuite. La pause l'emporte. TypeError si `oui`
  n'est pas un booléen.
- `vitesseChoisie(horloge)` → 0, 0,5, 1, 2 ou 4.
- `avancerHorloge(horloge, secondesReelles, coutTic = 0)` → les tics à jouer maintenant, de 0 à ticsMax. Règle du crédit :
  crédit ← min(8 ; crédit + 4) à chaque image ; un tic se joue tant qu'il est dû, que moins de ticsMax tics sont joués et
  que crédit > 0, puis crédit −= coutTic. À `coutTic = 0`, la conduite du socle reste la même : les 13 essais de
  `tests/horloge.test.mjs` passent tels quels.
- `vitesseEffective(horloge)` → les tics des images finies dans la dernière seconde réelle, fois dt. null en pause, et
  avant une seconde entière de mesure.
- `ecartAffiche(choisie, effective)` → vrai au-delà de 5 % d'écart.
- `vitesseAffichee(horloge)` → `{ choisie, effective }`, effective valant null sauf écart de plus de 5 %.

### `src/interface/gestes.js` (ajout, B6)
- `TOUCHES_J1` : `{ ...TOUCHES, ShiftLeft: 'lent', ShiftRight: 'lent' }`, figée. L'action « lent » est émise à l'appui
  (phase `'bas'`) et au relâchement (phase `'haut'`). `TOUCHES` reste telle quelle.

### `src/interface/camera.js` (ajouts, B1)
- `PALIERS = [1, 1.5, 2]`, `MARGE_VUE = 58`.
- `poserBoite(c, { cx, cy, rayon })` : la boîte qui fixe le palier × 1, montrée entière, centrée dans la zone utile.
- `echellePalier(c, n)` → px par cellule. À 823 × 707 : 7,07 au palier × 1 ; 3,69 en portrait 369 × 905.
- `palierProche(c, echelle?)` : le palier le plus proche, en échelle logarithmique.
- `allerAuPalier(c, n, xEcran?, yEcran?)`. Le palier × 1 recadre la boîte ; × 1,5 et × 2 gardent le point visé sous le
  doigt.
- `changerPalier(c, pas, x?, y?)` : un palier par appel.
- `ajusterPalier(c)` : après `redimensionner`.
- `dansMarges(c, x, y, marge = 58)`.
- `garderAuDessus(c, x, y, hauteurFeuille)` : la cible reste au-dessus de la feuille du bas, avec 24 px de jeu.

### `src/interface/selection.js` (B1)
- `RAYON_EPINGLE = 8` px, `RAYON_COEUR = 0.6`, `RAYON_COEUR_GONFLE = 1` (cellules), `PORTEE_STRUCTURE = 1.5` (cellules),
  `ECHELLE_LOUPE = 8` (px par cellule), `PUCES = 4`.
- `rayonCoeur(vue, rang)` : 0,6 ; 1 quand trésor_S ≥ plafond_S > 0 ; 0 pour une ligne vide.
- `selectionner(vue, x, y, echelle, aimant)` → `{ candidats, cellule, proprio, gisement, tache }`. Les candidats sont
  rangés par priorité : épingle, cœur, structures dans l'ordre de la Sélection.
- `sousLeDoigt(vue, x, y, echelle, aimant)` → `{ choisi, selection }` : le choix dans la loupe.
- `loupeOuverte(selection, echelle)` : deux candidats au moins, et une cellule de moins de 8 px.
- `cibleAppel(vue, x, y, echelle, aimant)` → `{ x, y, typeAppel: 'gisement' | 'etendue' }` | null.
- `surCorps(vue, x, y, rayon)`.
- `memeCible(a, b)`.

### `src/interface/controle.js` (B1, boutons ajoutés en B2)
- `LOUPE_RAYON = 80`, `LOUPE_FACTEUR = 2`, `HAUTEUR_FEUILLE = 200`, `VITESSE_CLAVIER = 600` (px/s), `VITESSES = [1, 2, 4]`,
  `LENTILLES = 2`.
- `creerControle({ camera, soumettre, regler, ralentir, hauteurFeuille = 200 })` → `{ gestes, trame(vue), image(t,
  secondes), bouton(nom, k), etat() }`.
  - `gestes` : la machine de gestes.js sur `TOUCHES_J1`, à passer à `ecouter()`.
  - `soumettre` reçoit les commandes du § 3.4 sans org : `appeler`, `remplacer`, `rappeler`. `regler(v)` et `ralentir(oui)`
    se branchent sur l'horloge.
  - `bouton(nom, k)` : 'plus', 'moins', 'pause', 'vitesse', 'lentille', 'lever', 'bilan', 'puce' (k), 'remplacer'
    (k : numéro d'épingle), 'structure' (k : numéro de structure), 'fermer'. Rend vrai si le bouton a agi.
  - `etat()` → `{ feuille, question, loupe, ruban, lecture, pause, vitesse, lent, lentille, palier, lectures,
    ouverturesFlux, appels, remplacements, levees }`. `lecture` et la loupe sont en px de l'écran.

### `src/interface/textes/eveil.js` (B4, ajouts en B2)
- Données :
  - la page et les lignes : `PAGE_JOUR_1`, `APARTES`, `CONSEILS`, `ETIQUETTES` ;
  - les classes et les noms : `CALIBRES`, `CLASSES`, `NOMS_STRUCTURES` ;
  - le bilan et la fin : `BILAN`, `ISSUES`.
- Fonctions, regroupées :
  - la page et les nombres : `pageJour1()`, `nomStructure(t, c)`, `calibreDe(D)`, `classeDe(total)`, `rnd(x)`,
    `duree(tics)`, `dixieme(x)` ;
  - le bandeau : `addition(b)`, `additionCourte(b)`, `tresor(t, plafond)`, `delie(n, x)`, `objectifAbrege(o)`,
    `decompteVerrou(tics)`, `vitesse(choisie, effective)` ;
  - la lentille Flux et la flèche : `etiquetteDebit`, `etiquetteReste`, `etiquetteRevenu`, `etiquetteFaim(versFlocon)` ;
  - les feuilles : `phraseCause(cause)`, `phraseDistance(d)`, `feuilleEpingle`, `feuilleCoeur`, `feuilleStructure`,
    `feuilleFlocon`, `feuilleTache`, `feuilleBilan(bilan, lignes)` ;
  - la carte de lecture et les cartes : `carteLecture(l)`, `lignePlanche(nom, tic)`, `carteTitre({ sauvegarde })`,
    `carteFin(f)`.
- Les feuilles rendent `{ vu, pourquoi, decision }`.

### `src/interface/carnet.js` (B4)
- `DUREE_LIGNE = 6` (s), `LECTURE_ATTENDUE = 600` (tics), `CLE_CONSEILS = 'plasmode.v2.conseils'`.
- `memoireLocale()` : localStorage, lu et écrit sous try/catch.
- `creerCarnet({ memoire })` → `{ commencer(temps), trame(vue, temps, ecran), avancer(temps), ligne(), historique(),
  fin() }`.
  - `ligne()` → `{ cle, voix: 'aparte' | 'conseil', texte, debut, fin, puce? }`.
  - `fin()` → `{ cle, texte }` | null : l'aparté de l'issue.

### `src/interface/observer.js` (B5)
- `FAIM_AFFAME = 3`.
- `observer(vue, ecran)` → `{ tic, jetons, epingles, flocons, taches, coeur, bilan, delie, objectif, structures, ligne }`.
  Ce sont les champs du § 3.7, plus quelques-uns (écart 23).

### `src/interface/automates/ecran.js` (B5)
- `APPELS_MAX = 2`, `MARGE_REMPLACEMENT = 1.5`, `BRUIT_GESTES = 12` (px).
- `deciderEcran(o, sortie)` : les règles de politiqueEveil, lues sur la sortie d'observer.
- `creerAutomateEcran({ controle, camera, graine = 1, bruit = 12, genre = 'doigt' })` → `{ trame(vue), decisions(),
  gestes() }`. Il agit par gestes passés au contrôle.

### `src/interface/hud.js` (B2)
- Constantes : `ETAGE = 40`, `BOUTON = 56`, `TEXTE_MIN = 14`, `PUCE_TOUCHER = 48`, `DUREE_PUCE = 6` (s), `ALTERNANCE = 3`
  (s), `CARTE_LARGEUR = 240`, `STYLE` (la feuille de style).
- Couche pure, lue sous Node :
  - `disposition(largeur, hauteur)` → `{ largeur, hauteur, portrait, disque, marges, places }`. À 823 × 707 : disque
    (411,5 ; 353,5), rayon 353,5, marges nulles. À 369 × 905 : marges { haut: 80, bas: 456 }, feuille à y = 705.
  - `bandeau(vue, temps, { portrait })` → `{ addition, alterne, tresor, jetons, decompte, objectif }`.
  - `debitStructure(vue, rang)` → débit | null.
  - `causeDe(vue, x, y)` → `{ source, pas, calibre }` | null.
  - `lectureDe(vue, x, y)` → `{ biomasse, concentration, stock, calibre, debit, reste, cache, flocon, tache }` | null.
  - `feuilleDe(vue, feuille)` → `{ genre, vu, pourquoi, decision }` | null.
  - `questionDe(vue, question)` → `{ texte, annonce, epingles }` | null.
  - `carteDe(vue, lecture, camera, d)` → `{ lignes, x, y, l, h, loupe }` | null.
  - `pucesRangee(vue, feuille)` → `[{ k, texte, ouverte }]`.
  - `creerEmergences({ capturer })` → `{ trame(vue, temps), actives(vue, temps, ligne), planche() }`.
  - `pucesEcran(vue, actives, camera)` → `[{ numero, nom, x, y, dessus }]`.
  - `modeleHud({ vue, etat, ligne, temps, vitesse, camera, disposition, emergences })` → `{ bandeau, temps, lentille,
    feuille, question, puces, carnet, lecture, loupe, emergences }`.
  - `carteTitreModele({ sauvegarde })`, `carteFinModele(fin, planche)`.
- Couche DOM : `creerHud({ document, racine, controle, commencer, continuer, rejouer, toiles })` → `{ racine,
  disposer(largeur, hauteur), image(modele), titre({ sauvegarde }), fin(fin, planche), cacher(), modele() }`.
  - Chaque bouton appelle `controle.bouton(nom, k)` et ne prend pas le clavier (`tabIndex = −1`).
  - Un texte n'est réécrit que s'il change.

### `src/interface/lentilles.js` (B3)
- `TAILLE_TEXTE = 14`, `HAUTEUR_ETIQUETTE = 18`, `largeurTexte(texte)` (8 px par signe, plus 8).
- `etiquettesFlux(vue, camera, { mesurer })` → `{ posees, cachees }`.
- `contour(vue, cellules)` → les côtés `[x0, y0, x1, y1]` en coordonnées du monde.
- `scene(vue, etat, camera, { emergences, mesurer })` → `{ taches, epingles, coeurs, lobes, contours, fleche, ruban,
  etiquettes }`, en px de l'écran.
- `creerLentilles({ toile, densite })` → `{ dessiner(vue, etat, camera, { largeur, hauteur, emergences }) }`. dessiner
  redimensionne la toile à l'écran fois la densité, efface, dessine, et rend la scène.

### Branchement (pour le lot C)
`principal.js` n'est pas du lot B. Voici ce que les modules attendent d'elle :
- **Au départ.** Créer la caméra, `redimensionner` avec `disposition(...).marges`, puis `poserBoite` sur (52, 52, 50).
  Créer `creerControle({ camera, soumettre, regler: v => regler(horloge, v), ralentir: o => ralentir(horloge, o) })` et
  passer `controle.gestes` à `ecouter()`.
- **Aux cartes.** `hud.titre({ sauvegarde })` au départ ; à [Commencer], `carnet.commencer(temps)` ; à la fin,
  `hud.fin(fin, emergences.planche())`.
- **À chaque trame prise.** Appeler `controle.trame(vue)`, `carnet.trame(vue, temps, controle.etat())` et
  `emergences.trame(vue, temps)`.
- **À chaque image**, dans cet ordre :
  - `controle.image(t, s)` ;
  - `carnet.avancer(temps)` ;
  - `lentilles.dessiner(vue, controle.etat(), camera, { largeur, hauteur, emergences: emergences.actives(vue, temps,
    carnet.ligne()) })` ;
  - `hud.image(modeleHud({ ... }))`, avec `vitesse: vitesseAffichee(horloge)`.

## Essais

Chaque fichier d'essais du lot B a été écrit avant son code et vu en échec : ERR_MODULE_NOT_FOUND tant que le module
manquait, ou essai rouge pour un ajout (boutons de l'écran de controle.js). Pour B3, dans cette session :
`node --test tests/lentilles.test.mjs`, module ôté → « Cannot find module …/src/interface/lentilles.js », 0 sur 1 ;
module remis → 5 essais sur 5.

Les dix fichiers du lot B ensemble (`node --test` sur ces dix fichiers) : **101 essais, 96 passent, 0 échoue, 5 sont
sautés**, en 4,8 s. Détail :

| Fichier | Essais | Passent | Sautés | Ce qui est essayé |
|---|---|---|---|---|
| `horloge-j1.test.mjs` | 14 | 14 | 0 | crédit (coût 0 → 2 tics par image ; 3 ms → 4 tics toutes les 3 images ; 20 ms → 1 tic toutes les 5 images ; > 8 ms), tics dus seulement, pas de rattrapage au-delà de ticsMax, vitesse effective, mesure neuve, seuil de 5 %, Maj (× 0,5 puis la vitesse d'avant, sans tic perdu ni rejoué), forme publique du socle |
| `gestes-j1.test.mjs` | 3 | 3 | 0 | table du J1 = socle + Maj ; « lent » au début et à la fin, une fois malgré la répétition ; perte de focus |
| `camera-j1.test.mjs` | 8 | 8 | 0 | trois paliers, 7,07 / 7,2 / 3,69 px par cellule, + et −, enchaînement pendant la visée, palier proche, redimensionnement, marges de 58 px, cible au-dessus de la feuille |
| `controle.test.mjs` | 18 | 18 | 0 | J1-17 : les cases de la table état × geste (§ 6.4), les règles du § 6.2 (ruban et non loupe au-delà de 10 px avant 0,35 s, marges, pause), bouton droit, molette et pincement, Maj, Échap, boutons de l'écran |
| `selection.test.mjs` | 16 | 15 | 1 | constantes, aimant, cœur, structures à 1,5 cellule, priorité, Appel et aimant des gisements, loupe, choix sous le doigt ; J1-18 sur états fabriqués (D13, Wilson) ; **sauté** : J1-18 sur J1-01 |
| `textes-eveil.test.mjs` | 9 | 8 | 1 | J1-16 : textes du cahier, relevé du lexique sur tous les textes, modèles de phrase, file du carnet (une fois, 6 s, l'une après l'autre, saut de temps, conseils et effacements, préférence locale, fin) ; **sauté** : file rejouée sur J1-01 |
| `observer.test.mjs` | 6 | 4 | 2 | J1-14 : forme du § 3.7, grandeurs aux ancrages (trames fabriquées), décisions de l'automate = politiqueEveil, gestes au contrôle ; **sautés** : J1-14 et J1-11 sur la graine 1 |
| `hud.test.mjs` | 14 | 14 | 0 | mise en page (paysage, portrait), bandeau, phrase de cause, feuilles, question, carte de lecture, puces, modèle de l'écran, cartes et planche, lexique, DOM (textes, boutons, loupes, aucun texte sous 14 px) |
| `puce.test.mjs` | 8 | 7 | 1 | J1-15 : chronique fabriquée à × 0,5, × 1, × 2, × 4 (caméra qui change de palier et se déplace), pause, aparté du premier Tronc, ancrage ; **sauté** : J1-15 sur J1-01 |
| `lentilles.test.mjs` | 5 | 5 | 0 | Flux (ordre, chevauchements), contour, scène (épingles, attentes, taches, cœur 0,6 / 1, Lobe gras, contours), flèche et ruban, dessin sur un contexte 2D factice |

Les cinq essais sautés le disent : « les parties du lot A ne sont pas encore là (jeu/partie.js manque) », ou « les trames
de J1-01 ne sont pas encore là ». Les quatre fichiers attendent les trois mêmes fichiers du lot A : `src/jeu/partie.js`,
`src/logique/lieux/eveil.json` et `tests/donnees/j1-01-g1.json`. Les essais s'ouvrent seuls dès que les trois existent.

## Mesures

| Quoi | Valeur | Commande |
|---|---|---|
| J1-18, touchers dans le disque de 12 px, palier × 1, loupe comprise, états fabriqués (10 graines × 100) | 990 sur 1 000 ouvrent la cible (99,0 %), Wilson à 95 % [0,9817 ; 0,9946] : passe au premier plan de D13 ; 1 000 sur 1 000 atteintes par la puce ou la loupe ; 39 loupes | `node --test tests/selection.test.mjs` |
| J1-18, par genre (disque) | tache 264/264 ; flocon 17/17 ; cœur 144/144 ; épingle 154/154 ; structure 411/421 ouvrent, 421/421 atteintes | idem |
| J1-18, autre lecture du bruit (chaque axe uniforme sur ± 12 px, jusqu'à 17 px) | 990 sur 1 000 ouvrent (99,0 %), Wilson [0,9817 ; 0,9946] ; 999 sur 1 000 atteintes ; 38 loupes ; la seule non atteinte : graine 7, instant 6, structure 32, bruit (−11,3 ; −11,2) px | idem |
| Essais du lot B | 101 essais, 96 passent, 0 échoue, 5 sautés, 4,8 s | `node --test` sur les dix fichiers du tableau ci-dessus |
| Suite entière, fichier par fichier | 49 fichiers, 458 essais, 451 passent, 1 échoue (`structures-moteur`, voir les limites), 6 sautés ; 226,6 s cumulées | `chrono.sh` du bloc-notes : `node --test <fichier>` pour chaque fichier, en quatre passes de moins de 2 min |
| Suite entière, en trois morceaux parallèles (dernière section) | 458 essais, 452 passent, 0 échoue, 6 sautés ; 49,7 s, 61,7 s et 70,2 s | `node --test <liste>` pour chaque morceau |
| `npm test` d'un seul tenant | arrêté par le délai de 115 s après 284 essais passés, aucun en échec | `timeout 115 nice -n 10 npm test` |
| Essai d'allocation `structures-moteur` (hors lot B) | branche : 5 échecs sur 12 passes ; base `3302be4` (avant le lot B) : 4 échecs sur 7 passes | `node --test tests/structures-moteur.test.mjs`, en alternance sur la branche et sur `git archive 3302be4` |
| Charge de la machine pendant ces passes | moyenne de charge sur 1 min de 1,98 à 7,67 (4 cœurs) | `uptime`, à cinq reprises |
| Durée des fichiers d'essais du lot B | de 0,1 s à 1,3 s chacun | `chrono.sh` |
| Vérificateur | « vérification : 95 fichiers, syntaxe correcte » | `node tools/construire.mjs --verifier` |

Les vérifications finales sont dans la dernière section.

## Textes écrits

Tous sont dans `src/interface/textes/eveil.js`, sauf deux glyphes de hud.js. Tous passent `relever` du lexique, avec
`{ carnet: true }` pour la voix du carnet (essais « J1-16 : aucun terme hors du lexique… », « B2 : tous les textes du
bandeau, des feuilles et des cartes passent le relevé du lexique », et le dernier essai de lentilles.test.mjs).
L'apostrophe est typographique (’), le signe moins est « − », la virgule est décimale.

**Repris du cahier, mot pour mot.** L'essai « J1-16 : les textes sont ceux du cahier » le vérifie.
- La page Jour 1 :
  - titre : « Jour 1 » ;
  - texte : « Boîte 7, premier jour. Une goutte jaune sur un grain de flocon, quatre autres autour. Elle ne les voit pas
    encore. ».
- Les apartés :

  | Clé | Texte |
  |---|---|
  | gisementRevele | « Elle a senti un grain avant de le toucher. » |
  | coeurRepu | « Le centre ne grossit plus. Le reste pousse. » |
  | coeurAffame | « Le centre se met en marche vers ce qu’elle mange. » |
  | premierTronc | « Un de ses chemins épaissit. Tout passe par lui. » |
  | lieuGagne | « Trois grains tenus à la fois. Elle ne lâche plus rien. » |
  | finDatee | « Le soir est venu. Elle n’a pas tenu ses grains. » |
  | inerte | « Boîte 7 inerte ce matin. Je réensemence. » |

- Les conseils :

  | Clé | Texte |
  |---|---|
  | appel | « Glisse depuis ton corps vers un flocon. » |
  | deuxJetons | « Deux Appels au plus. Touche une épingle pour la lever, ou glisse encore pour en remplacer une. » |
  | atteint | « Ton Appel est atteint, son jeton revient. Glisse depuis ton corps pour le reposer. » |
  | lire | « Appui long (au doigt) ou survol (à la souris) : lire ce qui est sous le pointeur. » |
  | lentille | « Tab ou le bouton Lentille : voir ce que portent les veines. » |

- Les modèles du cahier :
  - « Remplacer quelle épingle ? » ; « jeton libre dans 1 pouls » ;
  - l'addition « + 74 − 60 − 12 ± 0 = + 2 » et sa forme courte « + 15 − 2 = + 13 » ;
  - « 60 / 60 S » ; « Délié : 2 corps déliés, −14 S » ; « Flocons tenus 1/3 » puis « hors le premier · 8:00 » ;
  - « × 4 → × 2,6 » ; « Cœur repu », « Cœur affamé », « Cœur affamé → flocon » ;
  - la phrase de cause « Le débit vient {d’un flocon | de ton corps} ; il freine le plus à {d} cellules en amont, {dans un
    capillaire | dans une veine | dans un tronc | dans une artère}. » ;
  - les termes et les lignes de l'addition (Revenu, Entretien, Pertes, Échanges, Surplus ; « extraction des gisements »,
    « détritus repris », « entretien du tissu et des veines », « pompe », « part non recyclée », « autodigestion et
    famine », « trop-plein au-delà du Lobe gras », « vers le sol ») ; « écart » et « arrondi » ;
  - les noms des structures du lexique ;
  - Lever, Temps, Lentille, Flux, Commencer, Continuer, Rejouer.

**Écrits pour le lot B**, là où le cahier ne donne que le contenu :
- **Étiquettes.**
  - Les titres de la feuille : « Vu », « Pourquoi », « Décision ».
  - « repu » (après le Revenu), « + » et « − ».
  - La carte de titre : « PLASMODE », « Éveil ». La rangée de puces : « Épingle », « Cœur ». La planche : « Planche
    datée ». Le ruban : « Appel ».
  - Les noms lus par un lecteur d'écran (aria-label) : « jeton libre », « jeton pris », « jeton verrouillé » ; « pause » et
    « reprendre » pour la moitié gauche de Temps ; « Temps », « Lentille », « + », « − » pour les autres boutons.
  - « Fermer » et « aucune » sont écrites mais pas encore employées par hud.js, pas plus que « Flux », qui vient du
    cahier.
- **Bandeau.** Le décompte du verrou après l'annonce : « jeton libre dans 0:12 ».
- **Carte de fin.**
  - Les issues : « Objectif tenu », « Fin datée », « Plus de cellule », « Plus de cœur ». Le cahier les donne en
    minuscules dans une liste.
  - Les lignes : « Durée 3:42 », « Pic de cellules : 412 », « Flocons tenus 3/3 ».
- **Planche datée.** Une entrée : « Tronc · 1:12 ».
- **Feuille d'une épingle.**
  - Vu : « Cible : flocon de classe moyenne · âge 0:42 » ; « Cible : tache petite · âge 0:42 » ; « Cible : sol · âge
    0:42 ».
  - Pourquoi : « Son jeton est pris tant qu’elle tient. », ou « jeton libre dans 1 pouls » après un retrait.
- **Feuille du cœur.** « Trésor 20 / 60 S · Cœur repu » (ou « · Cœur affamé », ou rien) ; « Surplus du pouls : + 2 S ».
- **Feuille d'une structure.** « Tronc · longueur 12 · débit 40 S par pouls » (« débit — » sans tronçon). Sans flux
  entrant : « Aucun débit n’entre dans sa puce. ».
- **Flocon et tache.**
  - Flocon : « Flocon de classe riche · reste 1 200 S · débit 14 S par pouls · tenu » (ou « pas tenu »).
  - Tache : « Tache moyenne · reste caché ».
  - Distance : « Ta cellule la plus proche est à 3,4 cellules. » ; « Une de tes cellules y touche. ».
- **Feuille du bilan.**
  - Chaque terme : « Revenu + 74 S ».
  - Ses lignes : « · extraction des gisements 70,3 S » (au dixième).
  - Pourquoi : « écart 0,0 S », « arrondi 1,0 S ».
- **Carte de lecture.**
  - « biomasse 87 % », « concentration 0,42 », « Stock 3,1 S ».
  - « calibre veine · débit 2,4 S par pouls », ou « calibre — · débit — ».
  - « reste 299 S », ou « reste caché ».
- **Lentille Flux.** Les étiquettes : « 40 » (débit d'un tronçon), « 299 S » (reste), « + 15 S repu » (Revenu).
- **Flèche de faim.** « Cœur affamé » seul, quand la cible n'est pas un flocon révélé.
- **Glyphes (hud.js).** Le bouton de pause montre « ❚❚ », ou « ▶ » en pause ; il est nommé « pause » ou « reprendre ».

Aucun nom ne manque au lexique pour ces textes.

## Critères portés

| Critère | Tenu | Preuve |
|---|---|---|
| J1-17 Gestes | oui | `tests/controle.test.mjs`, 18 essais sur 18, sur des suites d'entrées enregistrées. Ils couvrent chaque case de la table état × geste du § 6.4, les règles du § 6.2, le glisser au bouton droit (vue sans commande), le doigt qui bouge de plus de 10 px avant 0,35 s (ruban, jamais loupe), et les boutons de l'écran |
| Règle du bouton droit | oui | essai « J1-17 : un glisser au bouton droit déplace la vue sans commande, même depuis le corps » |
| J1-24, part B (l'horloge) | oui | `tests/horloge-j1.test.mjs`, 14 essais sur 14 : règle du crédit (4 ms par image en moyenne), au plus ticsMax tics par image, vitesse effective publiée au-delà de 5 % d'écart. La mesure au banc du PC est du lot C |
| J1-18 Touchers | non (mesure réelle en attente) | Sur états fabriqués (10 graines, 10 instants, 100 touchers par graine), 990 sur 1 000 ouvrent la cible. La borne basse de Wilson est 0,9817 > 0,95, donc D13 conclut au premier plan ; 1 000 sur 1 000 sont atteintes par la puce ou la loupe. Le bloc sur les trames de J1-01 est écrit et sauté (lot A absent) ; le passage final se fait au lot C |
| J1-16 Textes | non (file rejouée en attente) | Tous les textes passent le relevé du lexique (liste close, `{ carnet: true }` pour le carnet). La file du carnet tient sur des événements fabriqués : une fois par événement, 6 s, deux lignes à la suite. La file rejouée sur les événements de la graine 1 de J1-01 est écrite et sautée |
| J1-15 Puce ancrée | non (mesure réelle en attente) | Sur une chronique fabriquée à × 0,5, × 1, × 2 et × 4, la caméra change de palier et se déplace : chaque premier nom (Tronc, Avancée, Delta, Étoile, Artère, Fragment, Éventail) a sa puce à moins d'une cellule de son empreinte, à chaque image, au moins 3 s d'affichage. Un second Tronc n'en a pas. L'essai sur la graine 1 de J1-01 est écrit et sauté |
| J1-14 Couverture des décisions | non (mesure réelle en attente) | Aux ancrages de trames fabriquées, chaque grandeur de la décision ouverte est présente, et égale à la valeur de la description fabriquée. L'essai sur la graine 1 est écrit et sauté ; l'égalité avec le monde est du lot C |
| J1-11 Automate à l'écran | non (mesure en attente) | L'automate est écrit. Il décide sur observer seulement, comme politiqueEveil sur la trame, et joue par gestes bruités au contrôle (essais J1-14 sur trames fabriquées). L'essai court sur la graine 1 est sauté ; la part de victoires (D13, graines 1 à 100) passe par l'arène au lot C |

## Écarts et interprétations

Chaque point est un choix là où le cahier ne tranche pas, ou un ajout sans retrait. La raison suit ; une proposition au
directeur suit quand le point reste à trancher.

**Horloge et gestes (B6).**
1. **Une table `TOUCHES_J1`** au lieu de retoucher `TOUCHES`. L'essai du socle fige les clés de `TOUCHES`. Le contrôle
   passe `TOUCHES_J1` à `creerGestes`. Les phases `'bas'` et `'haut'` sont le « début et fin » du cahier.
2. **× 0,5 par `ralentir(horloge, oui)`**, et non par `regler(horloge, 0.5)` : le `regler` du socle refuse 0,5, et son
   essai le fige. *Proposition* : au banc, « &vitesse=0.5 » se joue par `regler(h, 1)` puis `ralentir(h, true)`.
3. **L'état du J1 de l'horloge dans une table faible.** Il s'agit du crédit, du retard, de Maj et de la fenêtre de mesure.
   L'essai du socle fige la forme publique `{ dt, ticsMax, vitesse, alpha }`.
4. **Un tic dû que le crédit retient attend l'image suivante**, au plus ticsMax tics en retard ; au-delà, l'excédent est
   abandonné, comme pour une image trop longue. Le cahier ne dit pas ce que devient un tic retenu.
5. **Mesure de la vitesse effective.** Elle vaut null avant une seconde entière de mesure, et la mesure repart à chaque
   changement de la vitesse choisie (regler, Maj). Sinon l'affichage mêlerait deux vitesses.

**Contrôle, sélection, caméra (B1).**

6. **Les marges de 58 px longent les quatre bords de l'écran.** À 823 × 707, celles des côtés sont exactement la place
   hors du disque.
7. **Paliers.** Le palier × 1 recadre la boîte entière ; × 1,5 et × 2 gardent le point visé sous le doigt ou le pointeur.
   Le passage se fait en douceur (`viser`, `animer`). Deux appels rapprochés enchaînent deux paliers depuis le palier visé.
8. **La molette cumule ses crans** : 100 px (un cran) valent un palier.
9. **Le pincement** zoome librement pendant le geste, puis se pose sur le palier le plus proche, en échelle logarithmique.
10. **Distances de la sélection.**
    - Épingle : au bord de son glyphe de 8 px.
    - Cœur : au bord de son disque.
    - Structure : aux carrés des cellules de son empreinte (champ 4), candidate à 1,5 cellule au plus.
    - Aimant : 14 px au doigt, 3 px à la souris.
11. **L'aimant de l'Appel** : une cellule d'un gisement révélé dans l'aimant attire l'Appel, et la plus proche devient la
    cible. J1-18 attend l'Appel sur le flocon pour un toucher sur un flocon révélé ; l'aimant étend aux flocons la règle
    des autres cibles.
12. **Toucher son propre corps hors de toute cible ne produit rien.** Sur le corps, seule une cellule d'un flocon révélé est
    une cible, et l'aimant n'y attire pas. Sinon chaque toucher sur le corps poserait un Appel sous lui.
13. **Dans la loupe**, « choisit sous le doigt » se lit ainsi : la forme dessinée la plus proche du doigt, à l'échelle de
    la loupe et à l'aimant près ; à égalité, l'ordre de la priorité. Sans forme sous le doigt, le toucher vaut celui du
    sol, du flocon ou de la tache.
14. **Puces de la rangée.** Ce sont des boutons du DOM (hud.js → `bouton('puce', k)`). Toucher la puce ouverte passe au
    candidat suivant.
15. **Un bouton « bilan »** : toucher l'addition ouvre la feuille du bilan (§ 5.1). C'est un bouton du DOM.
16. **La moitié droite de Temps reprend la partie en pause**, à la vitesse d'avant la pause. Elle ne fait pas tourner les
    vitesses pendant la pause.
17. **Les Appels en vol** : soumis, mais pas encore dans la trame, ils comptent comme des jetons pris jusqu'à la trame du
    tic suivant. Sinon un troisième glisser, venu avant cette trame, soumettrait un troisième Appel.
18. **Une feuille se ferme quand sa cible quitte la trame** (épingle, structure ou cœur). Seule la feuille d'une épingle
    levée reste, avec son annonce.

**J1-18 (B1).**

19. **Mesuré sur des états fabriqués.** Ils imitent Éveil : 10 instants par graine, 10 graines, 100 touchers par graine,
    des cibles de chaque genre. Les trames de J1-01 manquent ; le bloc sur elles est écrit et sauté.
20. **« ± 12 px » est lu comme un tirage uniforme dans le disque de 12 px de rayon.** C'est sur cette lecture que J1-18
    est compté, et l'automate bruite ses gestes de même. L'autre lecture, chaque axe uniforme sur ± 12 px (jusqu'à
    17 px), est mesurée et publiée : 990 sur 1 000 ouvrent, 999 sur 1 000 sont atteintes. *Proposition* : que le
    directeur fixe la lecture ; les deux passent le seuil de 95 %.

**Carnet et textes (B4).**

21. **Durée des lignes.** Une ligne reste exactement 6 s, et une ligne commencée n'est jamais raccourcie. Un conseil
    effacé avant son tour quitte la file. Un conseil sorti ou effacé ne revient pas dans les parties suivantes : c'est une
    préférence locale, sous la clé `plasmode.v2.conseils`, lue et écrite sous try/catch.
22. **La phrase de cause accorde « cellule » au singulier quand d vaut 1** : « à 1 cellule en amont ». Le modèle du
    cahier écrit « cellules ».

**Observateur et automate (B5).**

23. **observer rend plus que le § 3.7, sans rien ôter.**
    - Chaque flocon gagne `rayon` et `touche` (une cellule du joueur dans son disque), en plus des champs du § 3.7.
    - Le § 3.7 nomme `jetons`, `bilan`, `delie` et `structures` sans en donner les champs. observer les remplit ainsi :
      - `jetons` : la forme de `jetonsVus` ;
      - `bilan` : les sept valeurs du bloc S ;
      - `delie` : `{ n, x }` ;
      - `structures` : `[{ numero, type, classe, nom, x, y, longueur, sursis }]`.

    Ce sont des grandeurs que l'écran montre et dont l'automate a besoin.
24. **L'automate décide sur observer seulement.** Le point de départ de son glisser (la cellule du corps la plus proche de
    la cible) se lit dans `vue.proprio`, c'est-à-dire le corps tel qu'il est dessiné. C'est le geste, pas la décision.
25. **J1-14 sur trames fabriquées** : les grandeurs sont comparées à la description qui a fabriqué la trame. L'égalité avec
    le monde, « avec la même définition », se juge au lot C sur les parties réelles.

**Écran (B2).**

26. **Durée des puces de première apparition.** Une puce reste `DUREE_PUCE = 6` s d'affichage ; le cahier dit « au moins
    3 s ».
27. **Les premières apparitions se lisent par nom au champ 15** (`nomStructure` du type et de la classe), et non par
    l'événement « premier », qui vaut par type. Les deux classes du Plexus et du Fragment se confondent donc par leur
    nom ; Tronc et Artère sont deux noms.
28. **Pose de la puce.**
    - Elle se pose au centre de la cellule de sa puce (champ 15), avec son étiquette au-dessus, ou au-dessous près du
      haut de l'écran.
    - Elle part avec sa structure si celle-ci disparaît avant 3 s.
    - Pendant l'aparté du premier Tronc, la puce de ce Tronc revient, ancrée à son identité (a1).
29. **La puce d'une première apparition se touche** (48 px). Elle vaut un toucher sur sa structure : bouton
    `'structure'`.
30. **La question liste les épingles posées comme des boutons** (`'remplacer'`), la plus ancienne d'abord. Toucher
    l'épingle sur la carte reste possible.
31. **Carte de lecture.** La veine la plus forte est l'arête de plus grand D parmi les 8 ; à égalité de D, le plus fort
    |Qm|.
32. **Phrase de cause.**
    - d est le rang, de 1 à 200, de l'arête qui freine sur le chemin depuis la puce.
    - À égalité de h, l'arête la plus proche de la puce freine.
    - Sans flux entrant dans la puce : « Aucun débit n’entre dans sa puce. ».
33. **La cellule du milieu d'un tronçon** est le milieu de ses deux bouts, arrondi.
34. **Les termes du champ 12 sont lus comme signés**, l'entretien et les pertes négatifs, pour que le surplus soit leur
    somme (§ 5.1 : « la somme des quatre termes affichés »). *Proposition* : que le lot A confirme ce signe dans la trame.
35. **La planche datée** donne l'heure de jeu en m:ss du tic de chaque apparition, dans l'ordre du temps.
36. **La ligne du carnet** se pose au bas du disque. Elle monte au-dessus de la rangée de puces quand une feuille est
    ouverte.
37. **Le bouton Temps.**
    - Moitié droite : « × 4 », ou sur deux lignes « × 4 » puis « → × 2,6 » quand la vitesse effective s'écarte.
    - Moitié gauche : « ❚❚ », ou « ▶ » en pause.
38. **Le bouton Lentille garde le texte « Lentille ».** Son état se lit à `aria-pressed` et à son fond.
39. **La feuille d'une épingle sur une tache dit aussi sa classe** (« tache petite »). C'est une grandeur de la décision
    ouverte à `remplacer` (§ 4.7) ; le tableau du § 5.6 écrit « tache ».
40. **J1-15 réel juge l'empreinte visible au champ 4.** Une cellule couverte par deux structures n'y porte que le rang de
    la première. *Proposition* : le lot C dit s'il faut juger sur les observations à la place.

**Toile des lentilles (B3).**

41. **Flèche de faim.** Son étiquette est « Cœur affamé → flocon » vers un flocon révélé, et « Cœur affamé » si la cible
    n'en est pas un.
42. **Les taches floues** sont des disques fondus, plus denses pour une classe plus riche, sans texte.
43. **Les cibles en attente** des jetons verrouillés (champ 10) sont des épingles pointillées.
44. **Le ruban de l'Appel** se dessine sur la toile des lentilles, avec l'étiquette « Appel ». Il est plein s'il porte,
    pointillé sinon.
45. **Étiquettes de la lentille Flux.**
    - Les restes et le Revenu se posent d'abord, et ne se cachent jamais.
    - Le Revenu se pose sous le disque du cœur, à y + rayon·échelle + 18 px.
    - Une étiquette dont le centre sort de l'écran n'est pas posée.

## Limites

- **Le lot A manque sur cette branche** : ni `src/jeu/partie.js`, ni `src/logique/lieux/eveil.json`, ni
  `tests/donnees/j1-01-g1.json`. Cinq essais sont sautés :
  - J1-18 sur J1-01 ;
  - J1-16, file rejouée ;
  - J1-14 et J1-11 sur la graine 1 ;
  - J1-15 sur la graine 1.

  Les seuils de J1-11, J1-14, J1-15, J1-16 et J1-18 restent à juger sur les parties réelles, puis par l'arène au lot C.
- **Rien n'est vu à l'œil.** hud.js et lentilles.js sont essayés sous Node, sur un document et un contexte 2D factices :
  textes, places, appels de dessin, tailles de texte. Le rendu se juge au banc (J1-19, lot C). Le coût d'une image
  (DOM, toile) n'est pas mesuré ; `scene` alloue ses listes à chaque image.
- **`npm test` d'un seul tenant dépasse 2 minutes sur cette machine chargée.** Arrêté à 115 s, il avait 284 essais passés
  et aucun en échec. La suite est donc passée par morceaux de moins de 2 minutes (dernière section).
- **Un essai hors du lot B échoue par intermittence** : `tests/structures-moteur.test.mjs`, qui mesure les allocations de
  la passe des structures dans un processus neuf.
  - Branche : 5 échecs sur 12 passes. Base `3302be4` (avant tout commit du lot B) : 4 échecs sur 7.
  - Deux assertions tombent selon la passe : « monde 2 : médiane 1822.76 octets par passe », et « 1554 (ou 1124) octets
    par passe sans événement en moyenne sur 896 passes ».
  - Il ne charge que `src/logique/` et `tests/aides-structures.mjs`, que le lot B ne touche pas. Depuis la base, seul
    `src/logique/distances.js` y a changé, par les commits du directeur (`b9f8fce`, fusionné en `339fb15`).
  - Il n'est ni retiré ni affaibli. *Proposition* : le lot des structures le rend robuste à la charge (passes répétées,
    ou mesure hors de la suite parallèle).
- **Les décisions de l'automate à l'écran n'ont été comparées à politiqueEveil que sur des trames fabriquées.**
- **La loupe de lecture grossit les toiles qu'on lui donne** (`toiles`). Sans elles, elle ne montre que son cadre.
- **Le portrait** reprend les paliers et la loupe du paysage, comme le cahier le veut pour le J1.

## Vérifications finales

Faites sur `cc1a66d`, le code de ce rapport, qui n'ajoute qu'un document.

**La suite entière, en trois morceaux.** Ce sont les 49 fichiers que prend `npm test`
(`node --test "tests/**/*.test.mjs"`), répartis par durée en trois listes. Chaque morceau est passé par `node --test`
sur sa liste, en moins de 2 minutes :

| Morceau | Fichiers | Essais | Passent | Échouent | Sautés | Durée |
|---|---|---|---|---|---|---|
| 1 (avec `structures-moteur`) | 16 | 158 | 157 | 0 | 1 | 49,7 s |
| 2 | 17 | 116 | 112 | 0 | 4 | 61,7 s |
| 3 | 16 | 184 | 183 | 0 | 1 | 70,2 s |
| **Total** | **49** | **458** | **452** | **0** | **6** | — |

Les six essais sautés sont les cinq du lot B qui attendent le lot A, et celui de `trame-format.test.mjs` (B0). Ce
dernier attend `docs/v2/trame.md`, écrit par le lot A. Sur cette passe, l'essai d'allocation `structures-moteur`
a passé ; il reste instable (voir les limites).

**Le vérificateur.** `node tools/construire.mjs --verifier` (le script `npm run verifier`) rend « documents : 6 actes, un
épilogue, 23 lieux, tableau des actes à jour » et « vérification : 95 fichiers, syntaxe correcte ».
