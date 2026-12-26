# Lot I3b du J3 : le Phage et le site à l'écran, observer() et les grandeurs, les gestes de l'automate

Lot de l'interface (cahier du J3, partie 5 ; décision 106 h, rang 16 bis). Il reprend ce que le lot I3 laissait (lot-i3.md
§ 2). Branche `j3`, de bb79bb0 à la tête de ce rapport.

Conditions des mesures :

- Toutes les mesures de temps sont prises sous charge, sans verdict de temps : conteneur de 4 cœurs partagés,
  `nice -n 19`, au plus 2 processus lourds.
- Aucun lieu de l'acte II n'est livré. Tout se joue sur deux supports :
  - les trames fabriquées des aides de test (`tests/aides/fabrique-trame.mjs`) ;
  - la scène du Phage (`PARTIE.creerPartie({ scene: 'phage', sphincter: true }, { graine: 1 })`).

## 1. Ce qui est fait

Chaque paire suit la méthode : l'essai d'abord, vu échouer et commis seul, puis le code dans un autre commit.

| Paire | Essais (vus échouer) | Code |
|---|---|---|
| A. n1 de contre-i3-b, décision 96 (g), décision 106 (d) | bb79bb0 (96 g : « couloir horizontal : 3 sur 13 » ; 106 d : « refus 31 : a3 = 1, le joueur » ; n1 : passe sur le code, échoue sous la mutation X1) | ff6246f |
| B. Rendu du Phage, glyphe du site, observer() du site et du Phage, lignes 40 et 41, décision 96 (f) | a904f18 (5 en échec avant le code : voile, glyphe, observer, comparaison au monde, J3-90 m1) | 7bec0a5 |
| C. Cas de jouerJ2 (vouer, fermer, ouvrir, Soin, Passer) | eae69e1 (4 sur 4 en échec : rien de soumis) | 40cffb8 |
| Sonde des mutations, essai ajouté après la sonde | 3213f91 (voir § 1.5 et § 3) | 3213f91 (outil seulement) |

### 1.1 Paire A : n1, décision 96 (g), décision 106 (d) (J3-88, J3-91, J3-95)

**n1 de contre-i3-b (mutation X1).** La feuille d'un site reste celle du site tant que le site est mûr.

- Un essai neuf dans `tests/gestes-acte2.test.mjs` (« J3-88 (suivi, contre-i3-b n1) ») le vérifie : une trame sans
  changement laisse la feuille d'un site mûr à « site », et [Vouer] y est accepté.
- Le code était juste : l'essai passe sur ff6246f^ et échoue sous X1 (`l.etat <= ETATS_SITE.mur` changé en `<`).

**Décision 96 (g).** La cible de [Déplacer le cœur] s'aimante à 14 px au doigt (3 px à la souris), comme l'Appel.

- `celluleCorpsAimantee(vue, x, y, echelle, aimant)` est neuve dans `selection.js`. Elle rend :
  - la cellule du corps sous le point ;
  - sinon la cellule du joueur la plus proche à `aimant / echelle` cellules au plus (distanceCellule, à égalité le plus
    petit indice) ;
  - sinon −1.
- `cibleCoeur` de `controle.js` l'emploie ; la forme d'avant est citée en commentaire.
- L'essai neuf « J3-91 (Déplacer le cœur, décision 96 g) » joue sur un couloir d'une case :
  - échelle 7,07 px par cellule, 823 × 707 px ;
  - 13 touchers à ± 12 px en travers d'un couloir horizontal et d'un vertical ;
  - il demande au moins 12 sur 13 sur la bonne cellule, puis à 30 px le refus « hors du corps » ;
  - avant le code : 3 sur 13.

**Décision 106 (d).** Errata de trame : les refus 29 à 32 portent en a3 l'organisme refusé.

- `trame.js` (`REFUS_ORGANISME_MIN`, `REFUS_ORGANISME_MAX`) : a3 vaut l'organisme pour ces raisons, l'épingle pour les
  autres.
- `controle.js` (refusDuTic) n'annonce que les refus dont a3 vaut 1, le joueur.
- `docs/v2/trame.md` : la colonne a3 du refus est mise à jour.
- Essais :
  - `tests/refus-acte2.test.mjs`, essais 2 et 3 refondus (a3 : 1 dans leurs événements), formes d'avant citées ;
  - essai neuf « J3-95 (décision 106 d) » sur la scène du Phage : vouer un germe donne l'événement [16, 31, 1] ; le refus
    d'un `rappeler` garde a3 = 7 (l'épingle) ; le contrôle n'annonce pas a3 ∈ {0, 2, 3} et annonce a3 = 1.

### 1.2 Paire B : rendu du Phage et glyphe du site (J3-88, § 2.4 et § 5.2)

**Le voile du Phage.**

- `lentilles.js`, `couchesActe2(…).phage` (couchesPhage) : un carré par cellule du champ 40 où ι > 0.
  - Opacité ι (octet / PH_ECHELLE).
  - À ι > SEUIL_CLIGNOTEMENT_PHAGE (0,5), opacité 1 pendant les CLIGNOTEMENT_PHAGE (6) premiers tics de chaque pouls
    (tic mod 60).
  - Sous toute lentille (0, 1, Besoins).
  - Objets repris d'un appel à l'autre.
- `ecran-j2.js` le dessine en `rgb(150, 80, 210)` (fillRect par cellule, globalAlpha = opacité, remis à 1 ensuite).

**Le glyphe du site** (« puce du site toujours »).

- `couchesActe2(…).sites` (glyphesSites) : un glyphe par ligne du champ 41 lue par siteDe.
  - Champs : `{ rang, x, y, r, vocation, genre }`.
  - Centré sur la place du site, de rayon `max(4, RAYON_SITE · échelle)` px.
  - Genre : 'germe', 'mur' ou 'organe' (construction, actif, étiolé).
- `ecran-j2.js` dessine :
  - un arc en tirets [5, 4] pour un germe ;
  - un trait plein pour un site mûr ;
  - un trait plein rempli (`rgba(255, 236, 170, 0.35)`) pour un organe.

Essais `tests/phage-site-ecran.test.mjs` :

- J3-95 (annonce du Phage) : opacité attendue à 1/255 près, aux tics 630, 600, 605, 606, 659 et 660 et sous les trois
  lentilles ; aucun voile sans Phage.
- J3-88 (glyphe) : les couches et les appels de la toile (arc, tirets du germe d'abord, remplissages).

### 1.3 Paire B : observer() et tools/grandeurs.mjs (J3-89, J3-90, décision 96 f)

**`observer.js`, sortie `acte2`.** Trois ajouts :

- `phage: { iota }` : ι par case (champ 40 : octet / PH_ECHELLE), toujours.
- `sites` : les lignes du champ 41 lues par siteDe, copiées, toujours.
- Avec la feuille d'un site ou d'un organe ouverte : `feuille: { genre: 'site' | 'organe', site }`, par feuilleDe de
  `hud.js`.

**`grandeurs-affichees.js`.**

- Lignes 40 et 41 :
  - phage : chemin `acte2.phage.iota`, définition `acte2(monde).phage.iota` ;
  - site : chemin `acte2.sites`, définition `acte2(monde).sites` ;
  - condition « toujours » pour les deux (Choix, § 5), lot I3b.
- Les quatre lignes d'I1 renvoient à leur calcul par `tools/grandeurs.mjs` (décision 96 f) : satisfactionP, stockP,
  typeTissu, retenue.

**`tools/grandeurs.mjs`.** `acte2(monde, { …, besoins, gisement })` calcule sur le monde, sans les fonctions qui écrivent
la trame :

- `tissus` (K ≥ 2) : typeTissu, plus TI_ATTENTE si typeCible (≠ 255) diffère.
- `besoins` (avec `besoins`) :
  - `sat` = monde.travail.sK[1] ;
  - `stock` = (capacite[1]·m + capaciteVeine[1]·vol)·phi[1] + provision[1] ;
  - sur les cellules du joueur, 0 ailleurs et partout à monde.K < 2.
- `phage.iota` : monde.iota sur les cases révélées et tenues, 0 ailleurs et sans Phage.
- `sites` : les lignes occupées de org.sitesOrgane, cartes et scores au millième, fin de verrou −1 si passée.
- `gisement` (avec le numéro d'un gisement à colonie) : la feuille du gisement.
  - Cran de org.retenue et son plafond (CRANS_POULS, −1 sans plafond).
  - N : la somme de la réserve des cases du gisement.
  - N* : equilibreColonie au P prévu.
  - Épuisement et P prévu de org.retenueSuivi.

**`comparerActe2`** compare chacun de ces champs (Float32 de la trame : à Math.fround près ; ι à un demi-octet près).
Un champ absent d'un côté vaut null, pour les sorties faites à la main des essais m5 (§ 3).

**Essais (`tests/phage-site-ecran.test.mjs`).**

- J3-89 : observer() du Phage, des sites et des feuilles du site et de l'organe, sur trame fabriquée.
- J3-89 (lignes 40 et 41, 96 f), sur la scène du Phage, graine 1 :
  - à chaque fin de pouls jusqu'au tic 900, nutriments 0 et 1, lentille Besoins, feuille du gisement à colonie :
    `comparerActe2` rend 0 écart ;
  - au moins 10 pouls, dont 5 avec du Phage ;
  - l'outil mord : chaque grandeur faussée à l'écran (ι, maturité d'un site, un site ôté, sat, stock, tissu, colonie,
    cran) est relevée.
- Essai ajouté après la sonde (§ 3, E2) : sur le même monde, une cellule tenue rendue cachée au joueur (ι à 0) et une
  cellule du joueur en attente de type (bit 7) ; observer() égale encore l'outil.
- `tests/observer-acte2.test.mjs` refondu, formes d'avant citées : la trame fabriquée porte le Phage et deux sites, et
  ATTENDU leurs valeurs.

### 1.4 Paire C : les cas de jouerJ2 (J3-100) ; NOTION_DE_COMMANDE et A1 (8)

**`automates/ecran.js`.** Chaque commande se joue par les gestes passés au contrôle, la géométrie lue sur
`observer().acte2.sites` :

- vouer { site, carte } : toucher la place du site (sa feuille), la carte de ce nom parmi les cartes de sa ligne, puis
  [Confirmer] si le fantôme est celui voulu. 3 touchers.
- fermer et ouvrir { site } : toucher la place du site (la feuille de l'organe), [Fermer] ou [Ouvrir], [Confirmer].
  3 touchers.
- Le Soin, `appeler { typeAppel: 'soin', site }` : toucher la place du site, [Nourrir d'abord]. 2 touchers.
  - La cible de l'Appel est celle du contrôle (cibleSoin).
  - Sans `site`, (x, y) est la place du site visé (Choix, § 5).
- Passer, `pioche { passer: true }` : [Passer]. 1 toucher.
- notionCommande (privée) : vouer porte la notion de sa carte, et l'Appel de soin la notion soin, comme NOTION_DE_COMMANDE
  de `tools/arene-acte2.mjs`. `notionDe('vouer')` reste 'citerne' : essai J3-100 inchangé.

**Essais (`tests/automate-ecran-sites.test.mjs`, 4 essais).**

- Graines 1 à 3 pour vouer, fermer et ouvrir.
- Notion de la carte : vouer Bouche sans `bouche`, et Citerne sans `citerne`, sont filtrés.
- Manqués :
  - une carte absente ;
  - un germe ;
  - [Fermer] d'un Sphincter fermé ;
  - un Soin sans cellule ;
  - [Passer] à la pioche ouverte (état 1).
- [Prendre] reste joué par la carte.

**Vérification de NOTION_DE_COMMANDE et A1 (8) (décision 90 e).** Le lot ne livre aucune commande de notion neuve.

- NOTION_DE_COMMANDE porte déjà :
  - vouer (sa carte) ;
  - fermer et ouvrir (sphincter) ;
  - l'Appel de soin (soin).
- L'essai A1 (8) de `tests/arene-acte2.test.mjs` les éprouve déjà :
  - vouer citerne, sphincter, bouche ;
  - fermer, ouvrir ;
  - appeler soin ;
  - `fermerNotion` de bouche, citerne, sphincter.
- `pioche` n'a pas de notion (ni dans NOTION_DE_COMMANDE, ni à la logique) : Passer n'en ajoute pas.
- Rien n'est ajouté ; `tests/arene-acte2.test.mjs` passe (§ 4).

### 1.5 La sonde (décisions 78 f et 86 j)

`tools/sondes/mutations-i3b.mjs` (29 mutations), sur le modèle de mutations-i3.mjs, avec sa fumée dans
`tests/outils-diagnostic.test.mjs`.

**Premier passage**, dans une copie jetable de 40cffb8 : 31 mutations, 27 prises. Quatre survivaient.

- O2 (copie des cartes du site ôtée) : équivalente. siteDe et feuilleDe rendent un objet et des listes neufs à chaque appel.
  Ôtée.
- W3 (N de la colonie pris au reste du gisement) : équivalente. Le reste est recompté comme la somme de la réserve
  (sol.js, ajouterReserve). Ôtée.
- W2 (ι sur les cases cachées) et W4 (bit d'attente oublié) : la scène n'a ni cellule cachée ni cellule en attente.
  L'essai ajouté les prend.

**Passage final**, dans une copie jetable de 3213f91 : 29 sur 29 prises (détail au § 4).

## 2. Ce qui n'est pas fait

- **Les images au banc B1.**
  - Non vues dans un navigateur : voile du Phage, clignotement, glyphe du site.
  - Les essais lisent les couches et les appels de la toile du faux DOM.
  - À voir au banc, comme pour I2 et I3.
- **La feuille du site ou de l'organe n'est pas comparée au monde par comparerActe2.**
  - Elle est la ligne du champ 41 du même rang (feuilleDe), et `acte2.sites` est comparé.
  - Pas de comparaison propre de `acte2.feuille.site`.
- **Le glyphe ne montre pas la vocation par une icône.** La vocation est dans le modèle (`vocation`), sans dessin.
- **Passer ne se joue que sur trames fabriquées.** La logique refuse encore `pioche { passer: true }` jusqu'au lot E3
  (lot-i3.md § 1.3).
- **Aucune politique ne décide encore vouer, fermer, ouvrir, le Soin ou Passer.** Les cas de jouerJ2 sont éprouvés par des
  décisions posées à la main. Les politiques viennent avec les lieux (lots L, tâche 4).
- **L'Appel de route** (`typeAppel: 'route'`) n'a pas de geste. Il n'est pas de ce lot.

## 3. Écarts

- **E1. Motifs suivis dans deux sondes d'autres lots.** Les changements du lot touchaient leurs motifs ; formes d'avant
  citées en commentaire.
  - `tools/sondes/mutations-i2b.mjs`, C2 (cibleCoeur passe par celluleCorpsAimantee).
  - `tools/sondes/mutations-i2b.mjs`, V1 (le voile du Phage porte la même instruction que celui des Traces : motif
    allongé).
  - `tools/sondes/mutations-i3.mjs`, C4 (la ligne de l'annonce gagne la garde a3 = joueur).
  - Leurs fumées passent (§ 4).
- **E2. Un essai écrit après le code.**
  - « J3-89 (lot I3b, ajout après la sonde) » passe sur le code. Il a été vu échouer sous les mutations W2 et W4
    seulement, comme 288e193 au lot I3.
  - Il retouche à la main le monde arrêté (org.revele, monde.typeTissu/typeCible) puis republie la trame.
- **E3. En-tête de `tests/automate-ecran-sites.test.mjs` corrigé après la sonde** (3213f91, forme d'avant citée).
  - Il nommait « [Confirmer] sans contrôle du site du fantôme ».
  - Cette mutation survit, 0 échec sur 4 : le contrôle ne lance que le fantôme du site touché. Même cas que N1
    d'automate-ecran-acte2.
- **E4. `comparerActe2` lit un champ absent comme null.** Sans cela, les sorties faites à la main de l'essai m5
  (`tests/grandeurs-acte2.test.mjs`, inchangé) jetaient une erreur.
- **E5. Ligne de piste 0.** `acte2().sites` saute la ligne de piste 0, comme siteDe (Choix du lot I3 : la logique numérote
  ses structures à partir de 1).

## 4. Mesures

Toutes sous charge.

| Quoi | Valeur | Commande |
|---|---|---|
| Mutations du lot, passage final | 29 sur 29 prises (X1, A1, A2 1 sur 16 ; T1 2 sur 4, T2 1 sur 4 ; P1 à P4, G1 à G3, Q1 à Q5, W2, W4 1 sur 5 ; O1 4 sur 10 ; W1, L1 2 sur 5 ; J1 à J7 1 sur 4) ; 1 min 2 s | `nice -n 19 node tools/sondes/mutations-i3b.mjs <copie jetable de 3213f91> --json` |
| Mutations du lot, premier passage | 27 sur 31 (O2, W2, W3, W4 survivent) ; 1 min 11 s | `nice -n 19 node tools/sondes/mutations-i3b.mjs <copie jetable de 40cffb8>` |
| W2 et W4 après l'essai ajouté | 2 sur 2 prises (1 sur 5) | `nice -n 19 node tools/sondes/mutations-i3b.mjs <copie> --seules=W2,W4` |
| Garde du fantôme de vouer ôtée (E3) | survit, 0 échec sur 4 | `sed` sur la copie, puis `node --test tests/automate-ecran-sites.test.mjs` |
| 96 (g), avant le code | 3 sur 13 sur la bonne cellule (couloir horizontal) | `node --test tests/gestes-acte2.test.mjs` à bb79bb0 |
| Échelle du couloir de 96 (g) | 7,07 px par cellule ; 14 px = 1,98 cellule | `creerCamera` 104 × 104, `redimensionner` 823 × 707, `poserBoite` (52, 52, 50) |
| Paire B, essais ciblés | 36 sur 36 | `nice -n 19 node --test tests/observer-acte2.test.mjs tests/phage-site-ecran.test.mjs tests/grandeurs-acte2.test.mjs tests/grandeurs.test.mjs tests/observer-j2.test.mjs` |
| Paire C, essais ciblés | 51 sur 51, 46 s | `nice -n 19 node --test --test-concurrency=2 automate-ecran-sites.test.mjs automate-ecran-acte2.test.mjs automate-ecran-j2.test.mjs automate-ecran-lieux-j2.test.mjs automates.test.mjs frontiere.test.mjs arene-acte2.test.mjs` (dans tests/) |
| Fumées des sondes | 6 sur 6 (i1, i2, i2b, i3, i3b, i5d) | `nice -n 19 node --test --test-name-pattern="mutations-i" tests/outils-diagnostic.test.mjs` |
| Reste de la colonie et N (W3) | égaux par construction | sol.js, ajouterReserve (« écrit la somme dans fiche.reste ») |

npm test et npm run verifier : § 6.

## 5. Au directeur

Choix du lot, à trancher. Aucune règle neuve n'est posée dans la logique hors de l'errata 106 (d).

1. **Clignotement du Phage.**
   - CLIGNOTEMENT_PHAGE = 6 tics au début de chaque pouls (tic mod 60), opacité 1.
   - Pour les cellules à ι > 0,5 (SEUIL_CLIGNOTEMENT_PHAGE).
   - La lettre du § 2.4 ne chiffre ni la durée ni le seuil.
2. **Couleurs.** Voile `rgb(150, 80, 210)` ; trait du site `rgba(255, 236, 170, 0.95)` ; remplissage de l'organe
   `rgba(255, 236, 170, 0.35)`.
3. **Glyphe du site.**
   - Germe en tirets [5, 4], mûr en trait plein, organe rempli ; rayon `max(4, RAYON_SITE · échelle)` px.
   - Pas d'icône de vocation.
4. **Aimant de 96 (g).**
   - Un point sur un mur s'aimante aussi à la cellule du corps la plus proche.
   - À égalité, le plus petit indice.
   - 3 px à la souris (l'aimant du contrôle).
5. **GRANDEURS_AFFICHEES.** Condition « toujours » pour les lignes 40 et 41 : le voile et la puce du site se montrent
   toujours, et la feuille du site passe par `acte2.feuille.site`.
6. **106 (d).**
   - Les événements d'un organisme autre que 0 et 1 n'entrent pas dans la trame du joueur (`coder`, trame.js l. 182).
   - a3 d'un refus 29 à 32 vaut donc 1 ou 0 dans la trame du joueur ; le filtre de l'annonce (a3 = 1) est une garde.
   - À confirmer : la lettre voulue pour une trame d'observateur.
7. **Forme de la décision de Soin de l'automate.** `appeler { typeAppel: 'soin', site }` ; sans `site`, (x, y) est la
   place du site visé (le plus proche, à égalité le plus petit rang).
8. **Observation sur vouer.**
   - La logique ne vérifie que la notion `vouer` (une vocation ouverte, commandes.js) et la présence de la carte au site.
   - L'écran et l'automate demandent la notion de la carte.
   - Les cartes ne sont tirées que parmi les vocations ouvertes (sites-organe.js, vocationsOuvertes) : l'écart ne se voit
     pas en partie.
9. **Nom du champ de l'outil.** `acte2(monde, { gisement }).gisement` porte la feuille du gisement, et la ligne
   GRANDEURS_AFFICHEES de la Retenue y renvoie.

## 6. npm test et npm run verifier

Sous charge, à 3213f91 (le code du lot ; le commit du rapport ne touche que docs/).

`nice -n 19 npm test` :

- 2 178 essais, 2 172 passent, 6 échouent ; 17 min 49 s.
- Les six échecs sont ceux de la dette :
  - 444, coupe de tronc contournée ;
  - 445, vraie boucle ;
  - 562, exploration clairsemée ;
  - 564 et 565, les deux famines du tiers lointain ;
  - 2049, « trésor : à deux nutriments … base de non-régression prise à 05807ab ».
- Aucun intermittent d'allocation R2.

`nice -n 19 npm run verifier` : code 0, 5,5 s.

- « vérification : 223 fichiers, syntaxe correcte ».
- « recalages : 1 lieu livré, 0 clé changée, toutes inscrites ».

Registres :

- `node tools/verif-j3.mjs --taches` : ok. Deux attentes : P0-2, et I3-2, la contre-épreuve de ce lot, à désigner.
- `node tools/verif-j3.mjs --registre` : ok, 114 critères.
- `node tools/verif-j3.mjs --criteres-md` : criteres.md régénéré. J3-88, J3-89, J3-90, J3-91, J3-95 et J3-100 gagnent leur
  ligne I3b et restent « en cours ».
