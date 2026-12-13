# Lot I3 du J3 : le site, l'organe, la pioche de l'acte II et les refus 29 à 31

Lot de l'interface (cahier du J3, partie 5 ; rang d'après R4, décisions 99 et 103). Branche `j3`, de 6c2f076 à la tête de ce
rapport. Toutes les mesures de temps sont prises sous charge (conteneur de 4 cœurs partagés, `nice -n 19`), sans verdict
de temps. Aucun lieu de l'acte II n'est livré : tout se joue sur les aides de test (trames fabriquées par
`tests/aides/fabrique-trame.mjs`) et sur la scène du Phage (`scenePhage`, scène de partie `'phage'`). Ce qui reste à
rejouer sur L2 est au § 6.

Le lot est trop gros pour un passage : il s'arrête proprement après la paire 3 et la décision 96 (d). Ce qui manque est au
§ 2, en tête.

## 1. Ce qui est fait

Chaque paire suit la méthode : l'essai d'abord, vu échouer et commis seul, puis le code dans un autre commit.

| Paire | Essais (vus échouer) | Code |
|---|---|---|
| 1. Trame : champs 40 et 41, décision 97 (e) | 6c2f076, 4b6ab06 | 66c1e43 |
| 2. Feuilles du site et de l'organe, sélection, gestes vouer, Sphincter et Soin, fantôme des actes de site | 534b1da (12 sur 39 en échec avant le code) | ebd9489 |
| 3. Pioche passable, cartes de greffe, refus 29 à 31 | 22db0ac (5 sur 5 en échec) | 98edc3a |
| Décision 96 (d) | bd59acd (2 sur 2 en échec), 42a6a0f (essai refondu) | d125668 |
| Sonde des mutations | 7171f32 (fumée, vue échouer sans le script), 288e193 (essai ajouté après la sonde) | 3175754 |

### 1.1 Trame (J3-85, champs 40 et 41 ; décision 97 e)

- `trame-format.js` :
  - les constantes PI_* de la pioche, dont PI_PASSABLE (3) et CASE_GREFFE (8) ;
  - les colonnes SG_* du champ 41 (32 lignes de 16) ;
  - PH_ECHELLE du champ 40 (Uint8 = round(255·ι)) ;
  - VOCATIONS_SITE et ETATS_SITE.
- `trame.js` écrit une greffe en attente (champ 30) et une greffe exprimée (événement expression) en 8 + case, numéro.
- `vue-ecran.js` :
  - `iotaDe` lit le champ 40 ;
  - `siteDe` lit le champ 41. Une ligne à piste −1 est vide, et une ligne à piste 0 aussi : la logique numérote ses
    structures à partir de 1 (Choix, § 5).
- `docs/v2/trame.md` : les lignes des champs 30, 40, 41 et 45, et l'événement expression.
- Essais : `tests/trame-acte2-i3.test.mjs` (5), avec la reprise de `tests/lecteur-j2.test.mjs` (forme d'avant citée).

### 1.2 Site, organe, vouer, Sphincter, Soin (J3-88, J3-91, J3-96 a)

- **Sélection** (`selection.js`) : le disque d'un site ou d'un organe (RAYON_SITE = 1) vient après l'épingle, l'épingle
  rivale et le cœur, avant les gisements et les structures.
- **Contrôle** (`controle.js`) :
  - la feuille suit sa ligne du champ 41 : elle se ferme si le site disparaît ou si sa piste change, et passe de
    « site » à « organe » quand le site est voué ;
  - [vouer] ne passe que sur un site mûr, pour une carte dont la notion est ouverte ;
  - [Fermer] et [Ouvrir] ne passent que pour un Sphincter actif, avec la notion sphincter, et sont refusés s'il est déjà
    dans cet état ;
  - [Nourrir d'abord] soumet `appeler { typeAppel: 'soin', x, y }` sur une cellule du corps (`cibleSoin`) ; il est
    refusé sans jeton libre, sans cellule, sur un site déjà soigné, ou sans la notion soin.
- **Feuilles** (`hud.js`, `textes/acte2.js`) :
  - celle du site (germe ou mûr) dit la maturité, les cartes mûres, le Soin, et l'aperçu de vouer ou son refus prévu ;
  - celle de l'organe dit la vocation, le construit, et le Sphincter ouvert ou fermé avec l'aperçu de la bascule ;
  - chaque feuille tient dans 200 px au paysage et 344 au portrait, et ses textes passent le lexique.
- **Fantôme** (`src/jeu/fantome.js`) : vouer, fermer et ouvrir écrivent le champ 45. Les colonnes sont un Choix du lot,
  § 5 :
  - code ;
  - cible : la place du site, y·L + x, ou −1 sans site ;
  - k1 : le site ;
  - x : l'effet dans la jumelle après la commande (code de vocation ; 1 fermé, 0 ouvert) ;
  - coût 0 ;
  - raison du refus prévu.

  L'essai vérifie que ces valeurs égalent l'exécution de la même commande au tic suivant, dans 7 cas.
- **Partie** : la scène `'phage'` (`partie.js`).
- **Touchers mesurés** (`tests/gestes-acte2.test.mjs`) :
  - vouer en 3 : le site, la carte, [Confirmer] ;
  - Sphincter en 3 : l'organe, [Fermer] ou [Ouvrir], [Confirmer] ;
  - Soin en 2 : le site, [Nourrir d'abord].

### 1.3 Pioche passable, cartes de greffe, refus 29 à 31 (J3-91 Passer, J3-88, J3-95 en partie)

- **Pioche passable** : l'état 3 du champ 30 (PI_PASSABLE) ouvre l'écran de la pioche comme l'état 1. [Passer] n'y est
  montré qu'à l'état 3 (décision 96 h) et soumet `{ type: 'pioche', passer: true }` en 1 toucher. À l'état 1, le contrôle
  refuse le bouton.
- **Cartes de greffe** : une carte écrite locus −1, allèle −1, greffe n prend le nom de la greffe (Arborescence, Trésor
  gonflé, Symbiose).
  - Quand un allèle visible du joueur l'exclut (champ 23, SO_ALLELES, 2 bits par locus), son revers dit
    « Exclue avec <allèle> » et [Prendre] reste gris quand elle a le focus.
  - La table `EXCLUSIONS_ECRAN` (textes/acte2.js) recopie celle de `greffes.js`, que l'écran ne lit pas. Un essai les
    compare ligne à ligne.
  - Une carte d'allèle garde son nom quelle que soit sa troisième colonne. Seul locus < 0 et greffe > 0 fait une greffe :
    la fixture de `tests/hud-j2.test.mjs` porte un 1 dans cette colonne pour un allèle, et elle passe inchangée.
- **Refus 29 à 31** : le contrôle garde le dernier refus du tic dont la raison est 29, 30 ou 31 (RAISONS_ANNONCEES)
  pendant DUREE_REFUS = 90 tics. Le modèle du HUD en fait `m.refus = { texte: « Refus : <TEXTES_REFUS> » }`, et la page
  l'écrit sur une ligne de 16 px sous le bandeau.
  - Le refus 31 vient d'une partie : la scène du Phage, un germe fabriqué, vouer, un tic joué. Puis trame, contrôle,
    modèle et page, au paysage et au portrait.
  - Les refus 29 et 30 viennent de trames fabriquées (écart, § 3).

### 1.4 Décisions 96 (d), 96 (j) et 97 (e)

- **96 (d)** : le champ 45 d'un déplacement non refusé porte en k2 le cœur déplacé, rang + 1 (0 au refus prévu). La
  feuille du cœur écrit « Déplacement du cœur n : … ». L'essai J3-96 (a) du lot I2 attendait k2 = 0 ; il est refondu une
  fois, forme d'avant citée (42a6a0f). `trame.md` et le commentaire de `trame-format.js` sont mis à jour.
- **96 (j)** était déjà fait avant ce lot : observer() reçoit fantome, notions et nutriment (71c8d99, essai acfb514).
- **97 (e)** est au § 1.1.

## 2. Ce qui n'est pas fait (arrêt du lot)

Ces points du lot I3 restent à faire. Rien n'en est commencé dans le code.

1. **Le rendu du Phage** (champ 40) : le voile violet d'alpha ι, qui clignote une fois par pouls quand ι > 0,5 (lentilles,
   essai sur toile factice). Le champ est lu (`iotaDe`) mais ne se dessine pas.
2. **Le glyphe du site sur la carte** : seul le disque de sélection existe.
3. **observer()** pour le site, l'organe et le Phage. Aussi les lignes 40 et 41 de `grandeurs-affichees.js`, et la
   décision 96 (f) : les quatre lignes d'I1 (satisfaction P, stock P, type de tissu, Retenue) calculées par
   `tools/grandeurs.mjs`.
4. **La décision 96 (g)** : l'aimantation à 14 px de la cible de Déplacer le cœur (essai d'abord sur le couloir d'une
   case à ± 12 px, ≥ 12 sur 13).
5. **L'automate à l'écran** (`jouerJ2`) pour vouer, fermer, ouvrir, soin et passer.
6. **NOTION_DE_COMMANDE et A1 (8)** (`tools/arene-acte2.mjs`) : ce lot n'ajoute aucune commande à la logique, donc aucune
   notion de commande. Je n'ai pas vérifié que soin, vouer et sphincter y sont déjà.
7. **J3-95 au complet** : I4 porte les raisons 21 à 28 et 32, et les annonces. La liste RAISONS_ANNONCEES s'y allonge.
8. **observer() de la pioche** ne rend pas encore la greffe des cartes.

## 3. Écarts

1. Le commit de code ebd9489 porte deux corrections de l'aide de test, formes d'avant citées dans l'essai :
   - la mesure de hauteur des boutons en grille ;
   - le `bouton` de `bancSites`, qui passe k.

   Elles auraient dû être dans un commit d'essai à part.
2. J3-95 demande « une partie fabriquée produit le refus ». Les refus 29 et 30 sont produits par des trames fabriquées :
   aucune partie de l'acte II n'ouvre encore une pioche à greffes, ce qui vient avec le lot E3. Seul le refus 31 vient
   d'une partie.
3. L'événement refus de la trame ne porte pas l'organisme (a1 la commande, a2 la raison, a3 l'épingle). Un refus 29 à 31
   d'une rivale serait donc annoncé au joueur. Aujourd'hui, aucune rivale ne voue ni ne pioche à l'acte II. Au
   directeur, § 5.
4. La sonde `tools/sondes/mutations-i1.mjs` suit le motif K7 (`contenuCarte` prend les allèles visibles). C'est une sonde
   d'un autre lot ; forme d'avant citée.
5. Les planches des greffes (`assets/pioche/greffe-<n>-A.png`, `-B.png`) ne sont pas livrées. Leur image va au banc B1.
6. Les textes des effets de vocation (EFFETS_VOCATION, 13 caractères au plus) et des feuilles du site et de l'organe sont
   provisoires, relus à I5.

## 4. Mesures

| Quoi | Valeur | Commande |
|---|---|---|
| Mutations du lot | 17 sur 17 prises : S1 à S6, P1 à P6, R1 à R3, D1, D2. S2 « vouer : un germe accepté » survivait au premier passage (le germe de l'aide n'avait pas de carte) ; elle est prise après l'essai ajouté 288e193 (1 échec sur 12). | `nice -n 19 node tools/sondes/mutations-i3.mjs <copie jetable de 7171f32>`, puis `--seules=S2` après 288e193 |
| Motifs des sondes I1 à I3 | chacun trouvé une fois | `node tools/sondes/mutations-i3.mjs . --verifier`, idem i1, i2, i2b |
| Essais du lot | trame-acte2-i3 5, feuilles-acte2 23, gestes-acte2 12, fantome-acte2 7, pioche-acte2 3, refus-acte2 2 : tous passent | `nice -n 19 node --test tests/<fichier>` |
| Jeu de non-régression de l'interface (20 fichiers) | 253 sur 254 avant la correction « locus < 0 » de la greffe, puis hud-j2 avec pioche-acte2 et refus-acte2 : 19 sur 19 | `nice -n 19 node --test …` (1 min 11 s sous charge) |
| npm test | 2 044 sur 2 050 ; les 6 échecs sont les dettes connues (§ 7) ; 21 min 51 s sous charge (charge 5,87 au départ) | `nice -n 19 npm test` |
| npm run verifier | code 0 : « 220 fichiers, syntaxe correcte », « 0 lieu livré, 0 clé changée » | `nice -n 19 npm run verifier` |

## 5. Au directeur

1. **Colonnes du champ 45 pour vouer, fermer et ouvrir** (Choix du lot) :
   - cible : la place du site ;
   - k1 : le site ;
   - x : l'effet dans la jumelle ;
   - coût 0.

   Proposition : les garder. Une autre colonne demanderait une ligne de trame.md et un essai refondu.
2. **cibleSoin** : la trame ne porte pas l'empreinte du site. L'écran vise la cellule du corps de la structure la plus
   proche de la place du site (champ 4, rang + 1), et à défaut la place elle-même. C'est un risque si l'empreinte dépasse
   les 128 cellules publiées. Proposition : une colonne « cellule de Soin » au champ 41, si le risque se montre sur L2.
3. **Ligne à piste 0 lue vide** au champ 41 : la logique numérote ses structures à partir de 1. Une ligne fabriquée à
   piste −1 et colonnes non nulles reste ambiguë. Je l'ai écrit dans trame.md (ligne du champ 41). Proposition : s'en tenir là.
4. **Greffes portées** : la trame n'en a aucune source. L'écran ne voit donc ni les exclusions entre greffes, ni une
   greffe déjà portée. Proposition : une colonne au champ 23, les greffes portées en 2 × 4 bits, au lot E3.
5. **L'organisme d'un refus** : l'événement refus ne le porte pas (écart 3). Proposition : a3 = organisme pour les refus
   29 à 32, l'épingle restant aux refus d'Appel. C'est un changement de trame, donc une décision.
6. **PI_ETAT 3 et [Passer]** ne se jouent que sur trames fabriquées jusqu'au lot E3, où la logique refuse encore
   `pioche { passer: true }`.
7. **Ce qui ne se voit qu'à l'image** va au banc B1 : ligne du refus, [Passer], feuilles, disque du site, et les planches
   des greffes absentes. Rien de cela n'est déclaré tenu.
8. **Textes provisoires** : effets des vocations, « Refus : … », « Exclue avec … ».

## 6. À rejouer sur L2

- J3-91 : vouer, Sphincter, Soin et Passer, sur le premier lieu livré (le chemin de l'automate, § 2 point 5).
- J3-95 : le refus 31 en partie ; les refus 29 et 30 quand une pioche à greffes s'ouvre (E3).
- J3-88 : les feuilles du site et de l'organe sur des sites nés en partie, pas fabriqués.
- cibleSoin sur une empreinte réelle (§ 5 point 2).

## 7. npm test et npm run verifier

`nice -n 19 npm test` à 3175754, avec les registres de ce rapport dans l'arbre de travail : 2 050 essais, 2 044 passent,
6 échouent. Les 6 échecs sont les dettes admises, ni plus ni moins :

- 426 « une coupe de tronc est contournée … » ;
- 427 « la coupe d'une vraie boucle … » ;
- 540 « l'exploration sans cible reste clairsemée … » ;
- 542 et 543, les deux famines du tiers lointain ;
- 1943 « trésor : à deux nutriments … base de non-régression prise à 05807ab ».

Aucune intermittence d'allocation R2 dans ce passage. Durée : 21 min 51 s, sous charge (4 cœurs partagés, charge 5,87
au départ).

Trois fichiers relus après les dernières retouches de trame.md et des registres, faites pendant le passage :
`tests/trame-format.test.mjs`, `tests/criteres-j3.test.mjs` et `tests/frontiere.test.mjs`, 32 sur 32.

`nice -n 19 npm run verifier` : code 0, « vérification : 220 fichiers, syntaxe correcte ».
