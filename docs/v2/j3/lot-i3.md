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
| 3. Pioche passable, cartes de greffe, refus 29 à 31 | 22db0ac (4 en échec pour node : pioche-acte2 3 sur 3 ; refus-acte2 en échec d'import, `DUREE_REFUS` absent, ses 2 essais non vus échouer sur leurs assertions ; relevé corrigé après contre-i3.md m5, forme d'avant « 5 sur 5 en échec ») | 98edc3a |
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
9. **J3-92, les lignes neuves d'I3** de la table état × geste (partie 5 § 3.3 : « Les gestes neufs sans étape (Retenue,
   vouer, Sphincter, Déplacer le cœur, Accepter, Tribut, Ambition, [Passer]) s'ajoutent en lignes de la table du J2 ») :
   `tests/controle-acte2.test.mjs` n'existe pas. Les lignes de vouer, du Sphincter et de [Passer] ne sont pas écrites,
   pas plus que celles de la Retenue (I1) et de Déplacer le cœur (I2). Ajouté après contre-i3.md (m6) ; proposition au
   § 5, point 11.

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
9. **DUREE_REFUS = 90 tics** (`controle.js`, Choix du lot) : l'annonce d'un refus 29 à 31 reste 90 tics (9 s à × 1), puis
   se retire ; le cahier dit « au plus tard à l'image qui suit le tic du refus » pour son
   apparition (J3-95), rien pour sa durée. Proposition : la garder ; l'essai n'exige que ≥ 30 tics. Ajouté après
   contre-i3.md (m7).
10. **RAYON_SITE = 1 cellule** (`selection.js`, Choix du lot) : le disque de sélection d'un site ou d'un organe autour de
   sa place (x, y du champ 41), plus l'aimant ; la trame ne porte pas l'empreinte du site. Proposition : le garder
   jusqu'aux 1 000 touchers bruités de J3-93 (I6), qui le jugeront. Ajouté après contre-i3.md (m7).
11. **J3-92, lignes neuves d'I1 à I3** (§ 2, point 9) : la table du § 3.3 ne donne pas les cases de ces lignes (« bouton
   de la feuille, puis fantôme en attente pour les actes à fantôme »). Proposition : I4, qui crée
   `tests/controle-acte2.test.mjs` pour le Troc, y écrit aussi les lignes de la Retenue, de Déplacer le cœur, de vouer,
   du Sphincter et de [Passer], chaque case non écrite au cahier portée au directeur comme Choix.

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

## 8. Corrections après contre-épreuve

Contre-épreuve : docs/v2/j3/contre-i3.md (acad803), verdict **non tenu** : D1 majeur, mineurs m1 à m7. Chaque défaut a été
rejoué avant d'être traité, dans une copie jetable d'acad803 (`git worktree add --detach /home/user/ci3-mut`, retirée à
la fin), ou par une commande sur la tête. Méthode : l'essai d'abord, vu en échec (au code d'avant, ou sous la mutation
qui survivait), commis seul ; puis le code dans un autre commit. Toutes les durées sont prises **sous charge** (4 cœurs
partagés, `nice -n 19`). Aucune batterie, aucune poussée vers `essais/**` ni `batteries/**` ; la poussée de j3 lance la
vérification de CI, dont ce rapport ne cite aucun résultat.

| Défaut | Rejoué | Essai (commit) | Code (commit) | Issue |
|---|---|---|---|---|
| D1 (majeur) : le suivi de la feuille par sa ligne du champ 41 sans essai | oui : C5 0 échec sur 37, C6 0 sur 35 | 0de0b65, vu en échec sous C5 et C6 (1 sur 40, 1 sur 37) | d8fed5b (C5, C6 à la sonde) ; le code était juste | corrigé : C5 et C6 prises (1 sur 14 chacune) |
| m1 : gardes C9 et C10 sans essai | oui : C9 et C10 0 sur 12 | 0de0b65, vu en échec sous C9 et C10 (1 sur 14) | d8fed5b (C9, C10) | corrigé |
| m2 : « le dernier refus du tic » sans essai | oui : C4 0 sur 2 | 0de0b65, vu en échec sous C4 (1 sur 3) | d8fed5b (C4) | corrigé |
| m3 : « Exclue avec Métabolisme » | oui : « Exclue avec Métabolisme » | 0de0b65, vu en échec au code (1 sur 4) | 321610b, puis N1 à la sonde (d8fed5b) | corrigé : « Exclue avec Métabolisme · Phototrophe » |
| m4 : `verif-j3 --taches` rouge | oui : `"ok": false`, « commit hors tâche » b74166b | — | — (registre) | corrigé : la ligne I3-1 porte d8fed5b en « Dernier commit », et un verdict de la forme (« rendue, partielle ») ; `--taches` rend `ok: true` (attentes : P0-2, et la seconde contre-épreuve d'I3-1) |
| m5 : relevé « 5 sur 5 » de 22db0ac | oui : à 22db0ac, node rend 4 essais, 4 échecs, dont `tests/refus-acte2.test.mjs` en échec d'import (« does not provide an export named 'DUREE_REFUS' ») | — | — (rapport) | corrigé au § 1 (forme d'avant citée) ; le message du commit 22db0ac reste tel quel (pas de réécriture de l'historique) |
| m6 : J3-92 non dit | oui : pas de `tests/controle-acte2.test.mjs`, aucun « J3-92 » au rapport | — | — | dit au § 2 (point 9), proposé au § 5 (point 11) ; les lignes ne sont pas écrites |
| m7 : DUREE_REFUS et RAYON_SITE non portés | oui (lecture des § 1.3 et § 5) | — | — | portés au § 5 (points 9 et 10) |

### 8.1 D1 : la feuille suit sa ligne du champ 41

**Rejoué.** Dans la copie jetable d'acad803, une à la fois : C5 (`else { … genre: g … }` → `else { }`) laisse passer
feuilles-acte2, gestes-acte2 et refus-acte2 (0 échec sur 37) ; C6 (`if (l === null || l.piste !== feuille.piste)` →
`if (l === null)`) laisse passer feuilles-acte2 et gestes-acte2 (0 sur 35). Le code était juste ; c'est l'essai qui
manquait.

**Essai** (0de0b65, `tests/gestes-acte2.test.mjs`, « J3-88 (suivi, contre-i3 D1) »). Sur le banc des sites :
- la feuille ouverte sur le site mûr de la ligne 1 (piste 2) ;
- une trame où la ligne 1 passe à l'état 2 (vouée Citerne, en construction) : la feuille devient `organe`, ligne 1,
  piste 2 ;
- une trame où la même ligne porte la piste 5 : la feuille se ferme ;
- une feuille d'organe ouverte, puis la ligne vidée (piste −1, colonnes nulles) : la feuille se ferme ;
- rien n'est soumis ni lancé.

Il passe au code, et échoue sous C5 et sous C6 (1 échec chacune). Sous C5, l'essai dit « vouée : la feuille de
l'organe, même ligne, même piste » (site au lieu d'organe). Remarque : [Confirmer] ferme la feuille (`case 'confirmer'`,
`feuille = null`) ; le passage de « site » à « organe » sert donc quand la ligne change sous une feuille ouverte sans que
le joueur ait confirmé ce vœu (une commande d'avant, ou l'automate).

### 8.2 m1, m2 : trois gardes éprouvées

- **m1** (0de0b65, gestes-acte2, « J3-91 (gardes, contre-i3 m1) ») : le Sphincter de la ligne 2 posé en construction
  (état 2) — sa feuille est celle de l'organe, et [Fermer] comme [Ouvrir] sont refusés ; le germe de la ligne 0 posé au
  drapeau SG_SOIN — [Nourrir d'abord] est refusé. Vu en échec sous C9 et sous C10 (1 sur 14 chacune).
- **m2** (0de0b65, refus-acte2, « J3-95 (contre-i3 m2) ») : deux refus annoncés au même tic, dans deux ordres (29 puis
  31, 31 puis 30) ; l'annonce et la ligne de la page disent le second. Vu en échec sous C4 (1 sur 3).

### 8.3 m3 : les noms des allèles de l'acte II

`nomCarte(4, 3)` rendait « Métabolisme » : NOMS_ALLELES (textes/acte1.js) ne portait que les allèles de l'acte I.
L'essai (0de0b65, pioche-acte2, « J3-88 (contre-i3 m3) ») attend en clair « Exclue avec Métabolisme · Phototrophe » au
revers de la Symbiose, et, pour chaque (locus, allèle) de 0 à 7 × 1 à 3, le nom du lot ALLELES (21 allèles) ou null
hors du lot. Vu en échec au code : `'Exclue avec Métabolisme'` au lieu de `'Exclue avec Métabolisme · Phototrophe'`.

Le code (321610b) ajoute à NOMS_ALLELES les allèles de l'acte II, pris dans la famille « Allèles » du lexique : Paroi
(Chitineuse, Mucilage, Pigmentée), Métabolisme 3 (Phototrophe), Mémoire (Empreintes longues, Horloge interne,
Accoutumance vive), Conduction 3 (Quorum), Reproduction 1 et 3 (Anastomose, Autotomie). Les allèles du J4 (Myéline,
Réflexe médullaire, Sporulation aisée) restent sans nom. Forme d'avant citée dans le code. Les revers écrits
(`reversCarte`) des allèles de l'acte II ne sont pas faits : textes de l'acte II, I5. L'essai J3-88 du § 1.3
(`A2.exclueAvec(nomCarte(4, 3))`) n'est pas touché ; il dit maintenant le même texte que l'essai neuf.

### 8.4 La sonde

`tools/sondes/mutations-i3.mjs` gagne C4, C5, C6, C9, C10 (les mutations de la contre-épreuve) et N1 (le Phototrophe
sans nom), outil d8fed5b ; sa fumée (`tests/outils-diagnostic.test.mjs`) est refondue une fois, forme d'avant citée, et
vue en échec avant l'outil. `node tools/sondes/mutations-i3.mjs . --verifier` : chaque motif trouvé une fois (23).

`nice -n 19 node tools/sondes/mutations-i3.mjs /home/user/ci3-mut` (copie jetable de d8fed5b, `git status --short` vide
après) : **23 sur 23 prises**, code 0 :

| Id | Essais en échec |
|---|---|
| S1, S2, S3, S4 | 1 sur 14 chacune (gestes-acte2) |
| S5 | 2 sur 23 (feuilles-acte2) |
| S6 | 1 sur 7 (fantome-acte2) |
| P1, P2, P3, P5 | 1 sur 4 chacune (pioche-acte2) |
| P4 | 2 sur 4 |
| P6 | 3 sur 4 |
| R1 | 1 sur 3 (refus-acte2) |
| R2, R3 | 2 sur 3 |
| D1 | 2 sur 7 (fantome-acte2) |
| D2 | 1 sur 23 (feuilles-acte2) |
| C4 | 1 sur 3 (refus-acte2) |
| C5, C6, C9, C10 | 1 sur 14 chacune (gestes-acte2) |
| N1 | 1 sur 4 (pioche-acte2) |

### 8.5 npm test et npm run verifier

`nice -n 19 npm test` à d8fed5b (lancé avant les retouches de ce § 8 et des registres, la sonde des mutations en
parallèle dans la copie jetable ; charge 0,24 au départ) : **2 054 essais**, 2 048 passent, 6 échouent, 0 annulé, 0
sauté. Les 6 échecs sont la dette admise, ni plus ni moins : 426 (coupe de tronc contournée), 427 (vraie boucle), 540
(exploration clairsemée), 542 et 543 (famines du tiers lointain), 1947 (« trésor : à deux nutriments … base de
non-régression prise à 05807ab », numéro 1943 avant les 4 essais neufs). Aucune intermittence d'allocation R2. Durée :
16 min 6 s réel, sous charge.

Les fichiers d'essais qui lisent les registres ou ce rapport, rejoués sur l'arbre final (registres et § 8 retouchés) :
arene-j2, criteres-j3, gestes-acte2, lampe-s8s, outils-diagnostic, refus-acte2, verif-j3, workflows-j3, pioche-acte2,
frontiere et trame-format, **153 sur 153** (1 min 52 s réel, sous charge).

`nice -n 19 npm run verifier` : code 0, « recalages : 0 lieu livré, 0 clé changée, toutes inscrites », « vérification :
220 fichiers, syntaxe correcte » (5,1 s réel, sous charge).

`node tools/verif-j3.mjs --taches` : `ok: true`, aucune violation ; attentes P0-2 et I3-1 (la seconde contre-épreuve).
`--registre` : ok, 114 critères. `--criteres-md` réécrit criteres.md depuis criteres.json (J3-88, J3-91, J3-95 : la
valeur gagne les corrections, commit d8fed5b).
