# Contre-épreuve du lot 0b « structures et observateur » (J2)

**Libellé de l'agent : contre-epreuves** (P13, § 0.3 et décision 40 du § 0.8). Cet agent n'a codé aucun des lots 0a, 0b,
R ou E.

- **Objet** : la branche j2-structures à `06c842d` (rapport docs/v2/j2/lot-0b.md), base j2 à `1b9b754`.
- **Copie propre** : `git worktree add --detach /tmp/contre-j2-0b 06c842d`. Copies annexes : une pour l'historique et les
  bases (`1b9b754`, `e540083`, et chaque commit du lot), une jetable pour les mutations. Toutes sont retirées à la fin.
- **Méthode** : le § 7.1 du cahier. Chaque chiffre ci-dessous vient d'une commande lancée pour cette contre-épreuve. Les
  temps et les essais d'allocation sont **sous charge** (machine de 4 cœurs partagée ; la charge est donnée).

## Verdict : **renvoyé**

Le lot est rendu partiel. Deux raisons suffisent chacune à le renvoyer :

1. **R2 est en défaut, et le lot en est la cause.**
   - L'essai de zéro allocation de la passe échoue **11 fois sur 30** sous charge à `06c842d`.
   - Il ne tombe jamais à la base `1b9b754` (**0 sur 30**, sous une charge plus forte), ni à `e540083` (0 sur 30). Il ne
     tombe pas non plus quand on éteint le seul détecteur de la Veine en déclin (0 sur 30, charge 6 à 11).
   - Il fait aussi échouer `npm test`, qui finit donc sur **5 échecs** au lieu des 4 de la dette.
2. **Les critères des tâches 4 à 7 ne sont pas livrés** : J2-14, J2-15 (règle), le premier passage de J2-25, les options
   des replis, J2-43d, et les premiers passages de J2-16, J2-17, J2-18, J2-19 (a), J2-21 et J2-22.

## Verdict par critère porté (§ 7.3)

| Critère | Verdict | Constat (commande) |
|---|---|---|
| J2-20 (a) : un Tronc tranché quitte la liste à la passe suivante | **tenu** | Les cas dessinés du J1 passent dans `node --test tests/structures-suivi.test.mjs` (41 réussis sur 41 à `163f59c` comme à HEAD). |
| J2-20 (b) : D5, Avancée visible à 10, latente à 11, finie à 26 ; Pont latent à 55, fini à 56 | **tenu** | Mêmes cas dessinés, verts. `parametres.js` ne change aucune durée de sursis ni de latence (`git diff 1b9b754 HEAD`). |
| J2-20 (c) : Veine en déclin | **non reproduit en entier** | Ce qui est tenu : la détection (8 cellules, 3 passes, part < 2 %, imp < 0,5) ; les refus à 7 cellules, à 3 % et à imp 0,6 ; `structureSous`. Ce qui manque : la clause « rendre l'accepte ». L'essai ne vérifie que la visibilité et l'absence de cellule de cœur, et `src/logique/rendre.js` est encore une souche vide (`export function rendre(monde, commande) { void monde; void commande; }`). Le rapport coche ce critère comme atteint, mais ses propres renvois au directeur disent l'inverse. |
| J2-20 (c) : Anneau autour de 3 murs | **tenu** | L'essai Anneau passe ; il passait déjà avant le code, comme l'auteur l'écrit. |
| J2-19 (b), R8 : retours des Troncs par vie sous 0,2, avec D5 inchangé | **tenu** | `nice -n 19 node tools/stabilite-structures.mjs --scene jeu --graines 7,8,9` : Tronc 0,00 dans l'ancienne lecture, 0,07 dans la lecture stricte (2/28) ; Pont 0,14, Charnière 0,22. `--scene obstacle` : Tronc 0,00 (0/27) ; Pont 0,28, Charnière 0,41. Ce sont les chiffres du rapport. La scène « jeu » est bien celle de la « partie de référence » du protocole du J1 (docs/v2/j1/lot-0b.md, ligne 195). |
| R3 : retours en lecture stricte | **tenu** | L'essai R3 était en échec à `77b0c2a` et passe à `e540083`. La ligne R3 est publiée par l'outil. Elle est recoupée par la colonne « noms repris < 30 s » de l'ancien relevé : Tronc 2 sur jeu, 0 sur obstacle. |
| R2 : zéro allocation de la passe, 30 fois sous charge, aucun échec | **non reproduit** (défaut bloquant 1) | Mon script `r2.sh` (deux processus parasites sous nice, l'essai « une partie neuve » de `tests/structures-moteur.test.mjs` 30 fois). À `06c842d`, charge 0,5 à 5,4 : **11 échecs sur 30**, tous sur l'assertion `nonNuls === 0` (de 1 584 à 23 568 octets alloués après la 300e passe). Base `1b9b754`, charge 3,2 à 7,5 : 0 sur 30. `e540083` : 0 sur 30. |
| J2-04, part de 0b : passe de l'organisme 2 au tic ≡ 3, champ 32 rempli et trié, territoires en sortie de passe | **tenu**, avec réserve | L'essai « passes à plusieurs organismes » était en échec à `90f6bbf` et passe à `163f59c`. La réserve : « territoires en sortie de passe » n'est vérifié que par l'ordre des étapes. Aucune assertion ne regarde le territoire calculé (défaut 7). |
| J2-14, J2-15 (règle) : observateur | **non livré** | `src/logique/observateur.js` est la souche de 11 lignes. `tests/observateur.test.mjs` n'existe pas. `git log j2-corps \| grep -ci "palier 2"` rend 0. |
| J2-25, premier passage (aperçus) | **non livré** | `src/logique/apercus.js` est la souche de 6 lignes. Pas de `tests/apercus.test.mjs`. |
| Options des replis (moyeu, etalee, echangeTournant, veines) | **non livré** | Aucune occurrence dans `src/logique/structures/` ni dans `tests/`. |
| J2-43d (coût de la passe) | **non livré** | Aucune mesure. Le coût des lignes des autres souches reste à mesurer (défaut 7). |
| J2-16, J2-17, J2-18 (a, b), J2-19 (a), J2-21, J2-22 : premiers passages publiés | **non livré** | Rien n'est publié. `tools/murray.mjs` n'existe pas. Le § 7.1 demande à la contre-épreuve de vérifier ces premiers passages publiés sans les juger : il n'y a rien à vérifier. |

## Tests avant le code (historique)

Chaque test neuf a été relancé à son commit de tests puis à son commit de code :
`node --test tests/structures-suivi.test.mjs tests/trame-format.test.mjs`.

| Commit de tests | Échecs à ce commit | Commit de code | Résultat au commit de code |
|---|---|---|---|
| `77b0c2a` | R8 (n° 28) et R3 (n° 29) | `e540083` | 37 réussis sur 37 |
| `87f6a06` | les deux essais J2-20 (c), et `RANG_SELECTION` (trame-format) | `6b3d1ff` | 40 sur 40 |
| `90f6bbf` | « passes à plusieurs organismes » | `163f59c` | 41 sur 41 |

L'ordre est tenu : chaque test a été commis et vu en échec avant son code. Deux réserves pourtant :

- Les commits de code `e540083` et `6b3d1ff` touchent eux aussi des tests :
  - la littérale d'empreinte du tic 1 200 dans `tests/jumelle.test.mjs` ;
  - les empreintes de `tests/donnees/j1-01-g1.json` ;
  - trois assertions ajoutées à l'essai J2-20 (c) ;
  - une exclusion ajoutée dans `tests/etat.test.mjs` ;
  - un exemple ajouté dans `tests/lexique.test.mjs`.

  Pour des empreintes enregistrées, c'est inévitable. C'est en revanche contraire à la lettre du § 8 pour les assertions
  ajoutées (défaut 5).
- `tests/etat.test.mjs` reçoit l'exclusion `organismes[].structJ2` (« la scène n'en confirme aucune »). Aucune assertion
  n'est retirée.

## Preuves par mutation

Copie jetable. Chaque mutation est appliquée seule, puis annulée (`git checkout`). Commande de base :
`nice -n 19 node --test tests/structures-suivi.test.mjs tests/jumelle.test.mjs tests/trame-format.test.mjs`, à laquelle
s'ajoutent les fichiers nommés dans le tableau.

| # | Mutation | Origine | Résultat |
|---|---|---|---|
| M1 | `declinPart` à 0,035 | auteur | Tuée : « 7 cellules, part à 3 % … » échoue. |
| M2 | tenue sans `bref` (`P.tenue : P.dureeMin`) | auteur | Tuée : la détection J2-20 (c) échoue. |
| M3 | R8 retiré (`seuil = partBas`) : test refondé | contre-épreuve | Tuée : l'essai R8 échoue, ainsi que `jumelle` « restaurerPartie … versionEtat 1 », qui porte l'empreinte refondue. |
| M3b | R8 retiré, avec `tests/arene.test.mjs` | contre-épreuve | Tuée : le rejeu du journal J1-01 (empreintes refondues) échoue. |
| M4 | **signe** : normale retournée dans `autres.js` (`ny > 0` au lieu de `ny < 0`) | contre-épreuve | Tuée : « passes à plusieurs organismes » échoue (normale [0, −1000]). |
| M5 | **ordre** : champ 32 parcouru par organisme puis par rang (`trame.js`) | contre-épreuve | Tuée : « passes à plusieurs organismes » échoue (ordre pont, tronc, pont, tronc). |
| M6a | **oubli d'état déclaré** : `structJ2` non déclaré, créé à la volée dans `suivi.js` | contre-épreuve | Tuée, mais de biais : `etat.test` « scène de tous les champs » échoue parce que l'exclusion ajoutée par l'auteur ne trouve plus le champ. Aucun essai d'instantané ne la voit. |
| M6b | **oubli d'état déclaré** : `structAutres` non déclaré, créé à la volée dans `autres.js` | contre-épreuve | **Survit** à `structures-suivi`, `etat`, `jumelle`, `sauvegarde`, `determinisme`, `structures`, `trame-j2`, `trame` et `lecteur-trame` (133 réussis sur 133). Dans la suite entière, elle n'est tuée que de biais : l'essai des désoptimisations de `tests/tic.test.mjs` échoue (`bilan`, « wrong map », tic 1 300, graine 8), parce que la propriété ajoutée à la volée change la forme de l'objet organisme. Aucun essai d'état ne la voit. |

Les preuves des tests refondés (M3 et M3b) sont faites ici, et elles mordent. Le rapport ne les donne pas, et il ne cite ni
l'ancienne ni la nouvelle valeur des empreintes. C'est contraire au § 8, « Test d'une règle retirée » (défaut 6).

## Lecture du diff, ligne à ligne (`git diff 1b9b754 06c842d -- src tools`)

- **Déterminisme** : aucun `Math.random`, aucun `Date`. La normale est calculée sans trigonométrie, avec `Math.sqrt`
  seulement. Les parcours se font dans un ordre fixe ; les départages se font par indice (puce) et par numéro (lignes).
- **Allocations** :
  - `declins` et `lignesAutres` écrivent dans des tableaux de travail préalloués (`X.vis`, `X.pile`, `X.tampon`, timbres
    monotones). La déstructuration de `X` n'alloue pas.
  - L'essai R2 montre pourtant des allocations après la 300e passe, et elles disparaissent quand on éteint `declins`.
  - Hypothèse, **non démontrée** : le chemin de `declins` (dépôt du type 12) ou celui du suivi de bref ne sert que tard
    dans la partie. Il provoque alors une désoptimisation ou une recompilation après la chauffe. La chauffe du moteur ne
    le prend pas.
- **État caché** :
  - `structJ2` et `structAutres` sont déclarés (`champOrganisme`, `j2: true`).
  - Aucun essai ne vérifie que `structAutres` survit à un instantané ou à une copie entre deux passes : la mutation M6b
    n'est tuée que de biais, par l'essai des désoptimisations. Or le champ 32 se lit à chaque tic, alors que les lignes ne sont refaites qu'au tic de la passe de l'organisme.
    C'est donc un état véritable.
- **Tests affaiblis** : aucun retrait ni relâchement d'assertion n'a été trouvé. L'assertion de R2 n'est pas relâchée.
- **Seuils recalés** :
  - Aucun seuil d'essai n'est recalé.
  - Trois seuils de maintien neufs ne viennent pas du cahier : `declinLongBas` 6, `declinPartBas` 0,08, `declinImpBas`
    0,8. L'auteur les déclare et les soumet.
  - Deux règles neuves ne viennent pas non plus du cahier, et sont déclarées comme écarts : l'exclusion des rayons d'un
    gisement vivant, et le rang 7 de la Sélection.
- **Divers** :
  - `1 << (g - 1)` rend un entier négatif pour le gisement 32. C'est sans effet une fois écrit en Int32 dans la trame,
    mais le cas n'est pas testé.
  - Les essais ne voient la normale que pour des squelettes horizontaux.

## `npm test` et `npm run verifier`

- `nice -n 19 npm test` à `06c842d`, dans la copie propre (5 min 1 s sous charge, charge de 4,6 à 7,8) : **736 essais,
  731 réussis, 5 échecs**, aucun sauté ni à faire. Les échecs sont les quatre de la dette (n° 136, 195, 196, 705) **et**
  le n° 581, « une partie neuve : la passe alloue au plus 1 Kio … » (« 19 passes sans événement sur 596 allouent encore
  après la 300e (4224 octets en tout) »). L'auteur annonçait 4 échecs.
- `nice -n 19 npm run verifier` : code 0 (144 fichiers, syntaxe correcte).
- Suite entière avec la mutation M6b (`nice -n 19 npm test` dans la copie jetable) : 736 essais, 731 réussis, 5 échecs.
  Ce sont les quatre de la dette et le n° 670 (désoptimisations, « wrong map » dans `bilan`). Le n° 670 est rejoué seul
  avec et sans M6b : il échoue avec, et passe sans (3 réussis sur 3). R2 est passé dans ce tour, ce qui rappelle que son
  échec est intermittent.

## Défauts

1. **Bloquant. R2 régressé par la Veine en déclin.**
   - Reproduction : `bash r2.sh <copie> 30` (deux parasites `node -e "for(;;)…"` sous nice ; 30 fois
     `node --test --test-name-pattern="une partie neuve" tests/structures-moteur.test.mjs`).
   - `06c842d` : 11 échecs sur 30. `1b9b754` : 0 sur 30. `e540083` : 0 sur 30. `06c842d` avec `declins` éteint
     (`if (X) return;` en tête) : 0 sur 30.
   - Attendu : 0 échec sur 30, et `npm test` sans autre échec que la dette.
   - Piste pour le correcteur : le détecteur `declins` (`lignes.js`) et son passage dans le suivi. Ajouter les chemins du
     type 12 à la chauffe du moteur, ou supprimer la désoptimisation tardive.
2. **Majeur. Tâches 4 à 7 non faites.**
   - Observateur et aperçus à l'état de souches ; aucune option des replis ; aucune mesure de premier passage ; pas de
     `tools/murray.mjs`.
   - Critères non livrés : J2-14, J2-15, J2-25, J2-43d, les options des replis Cadran et Veines, et les premiers passages
     de J2-16, J2-17, J2-18, J2-19 (a), J2-21 et J2-22.
3. **Mineur. `structAutres` n'est gardé par aucun essai d'état.**
   - Reproduction : mutation M6b (ôter le `champOrganisme('structAutres', …)` d'`installation.js` et créer le tableau à
     la volée dans `lignesAutres`). Aucun essai d'état, d'instantané ou de trame n'échoue. Seul l'essai des
     désoptimisations la tue, de biais. Une variante qui créerait le tableau dès la naissance de l'organisme, sans le
     déclarer, ne serait pas vue.
   - Attendu : un essai qui copie ou restaure le monde entre deux passes d'un organisme ≥ 2 et compare le champ 32, octet
     pour octet, à la partie continue. Cet essai doit tuer M6b.
4. **Majeur. J2-20 (c) : la clause « rendre l'accepte » n'est pas éprouvée.**
   - `rendre.js` est une souche. L'essai remplace l'appel par deux conditions nécessaires.
   - Le rapport coche pourtant le critère comme atteint.
   - Attendu : un essai qui appelle la commande rendre sur une Veine en déclin et vérifie qu'elle est acceptée. Il est
     écrit avant le code, et tourne une fois rendre livré par 0a.
5. **Mineur.** Des tests sont modifiés dans les commits de code `e540083` et `6b3d1ff` (trois assertions neuves de J2-20
   (c), exclusion d'`etat.test`, exemple de `lexique.test`), au lieu de passer par un commit de tests préalable.
6. **Mineur.** Le rapport ne donne ni les anciennes et nouvelles valeurs des empreintes refondues (4252065937 → 270398188
   au tic 1 200 ; minutes 2 à 8 de `j1-01-g1.json`), ni leur preuve par mutation (§ 8). La contre-épreuve l'a faite (M3,
   M3b) et elle mord.
7. **Mineur.** « Territoires en sortie de passe » n'est vérifié que par l'ordre des étapes. La normale du champ 32 n'est
   testée que sur des squelettes horizontaux. Le coût de `lignesAutres` n'est pas mesuré : jusqu'à 32 parcours du corps
   par passe et par organisme ≥ 2, alors que J2-43d n'est pas fait.

## Au directeur (constats ; les propositions sont celles de la contre-épreuve)

- **R2.** La bissection proposée par l'auteur est faite, et elle désigne la Veine en déclin. Proposition : renvoyer 0b à
  sa tâche 2 pour ce seul point avant toute fusion, puis rejouer `r2.sh` 30 fois.
- **Seuils de maintien, exclusion des rayons, rang 7 de la Sélection.** Ce sont des écarts déclarés, que le cahier ne
  tranche pas. La contre-épreuve n'a pas de raison mesurée de s'y opposer ; c'est au directeur de les arrêter.
- **Clause « rendre » de J2-20 (c).** Elle dépend de 0a. Proposition : un essai écrit maintenant, qui tourne après la
  fusion du rendre de 0a.
