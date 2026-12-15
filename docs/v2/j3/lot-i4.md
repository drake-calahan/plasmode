# Lot I4 du J3 : l'écran de l'acte II pour les échanges et le raid

Lot de l'interface (cahier du J3, partie 3 et partie 5, ligne I4 ; décisions § 0.27 à § 0.9). Branche `j3`, de d31e8c0 à
la tête de ce rapport. Toutes les mesures de temps sont prises sous charge (conteneur de 4 cœurs partagés,
`nice -n 19`), sans verdict de temps. Aucun lieu de l'acte II n'est rejoué à l'écran : les essais se jouent sur des
trames fabriquées (`tests/aides/fabrique-trame.mjs`, clé `j3.relations` neuve pour le champ 39), sur `vueRivale` et
`bancRivale` (`tests/aides/rivale-acte2.mjs`), et sur une partie réelle quand la logique l'offre (refus 25 d'accepter
sans proposition, lichen).

Le lot n'est pas fini : il s'arrête proprement avant la fusion de GRANDEURS_J2 dans GRANDEURS_AFFICHEES (118 c), les
chemins et définitions des lignes du champ 39, les cas de `jouerJ2` des gestes neufs et la seconde passe de J3-93. Ce qui
manque est au § 2.

## 1. Ce qui est fait

Chaque paire suit la méthode : l'essai d'abord, vu échouer et commis seul, puis le code dans un autre commit.

| Paire | Essais (vus échouer) | Code |
|---|---|---|
| A. Champ 39 lu, feuille de la rivale, épingle avec proposition (J3-85, J3-88) | a30b40e (erreur d'import : `contactAvec` absent de vue-ecran.js), 3fe4b9b (essai corrigé avant le code, forme d'avant citée) | 0918ee5 |
| B. Contrôle du Troc en 5 étapes, Accepter, Tribut, Pacte, Fusionner (J3-91, J3-92, J3-96 a) | 6da7489 (controle-acte2 12 sur 16 en échec ; fantome-acte2, l'essai neuf en échec, champ 45 à 0 au lieu de 11, 2, 20…), 12a9952 (essai corrigé, forme d'avant citée) | 5a4b296 |
| B'. Feuilles de Troc aux étapes 1 à 5 et du Tribut, [Confirmer] grisé (J3-88) | dd921ad (erreur d'import : `confirmerInactif` absent de hud.js), 0fe9347 (essai corrigé, forme d'avant citée) | bf5442b |
| C. Refus 21 à 28 et 32 (J3-95), Front commun sous Besoins (J3-87), annonces du raid et du Troc | fc922ae (refus-acte2 : 1 essai en échec, m.refus nul pour la raison 21 ; lentilles-acte2 : 3 en échec, frontCommun absent, aucune ligne « ta part », épingles sans pastille), aefd62b (essai corrigé : l'action préparée se lit au champ 25, forme d'avant citée ; 4 échecs sans le code dans une copie jetable) | 9ff5b9e |
| D. Table des contres branchée (décision 116 e) | e4e6639 (« campagne neuve » : contres null au lieu de la table ; puis `chargerContres` absent de page.js) | 68a145f |
| Sonde des mutations et banc | 5dc3ab7 (fumée, vue échouer sans le script dans une copie détachée à 68a145f) | c4c1cec |

### 1.1 Le champ 39 lu (J3-85)

- `vue-ecran.js` :
  - `relationsDe(v, org)` lit la ligne de la rivale au champ 39 (colonnes RL_* de `trame-format.js` : Humeur, Pacte,
    Pacte rompu, Front commun actif, seuil et part en millièmes, proposition k1, x, k2, y, fin, dons, phase, pont et t_A
    du raid, contact ami, besoins v_k) ;
  - `frontCommunDe(v, org)` rend `{ actif, part, seuil }` en fractions ;
  - `contactAvec(v, org)` rend la case de contact (la frontière entre le corps du joueur et celui de la rivale) ;
  - `coeurQuiTraite` et `tresorCoeur` : le cœur du joueur qui porte le Troc et son trésor.
- Le champ 42 (ambitions) n'est pas lu : § 2.

### 1.2 La feuille de la rivale et l'épingle de la proposition (J3-88)

- La feuille de la rivale à l'acte II (`hud.js`, `textes/acte2.js`) dit l'Humeur, le Pacte ou le Pacte rompu et leur
  temps restant, la proposition ouverte, l'action préparée (« Elle prépare : raid », lue au champ 25, colonne 5), le
  Front commun actif et les besoins v_k en mots. Elle porte [Morsure] [Troc] [Tribut] [Pacte] [Fusionner] selon les
  notions ouvertes, sur une grille de plus de trois boutons (`data-grille="2"`).
- L'épingle de genre 11 (trocPropose) dit la proposition vue du joueur et porte [Accepter] dans sa fenêtre.
- Chaque feuille tient dans 200 px au paysage et passe le lexique (`tests/rivale-acte2.test.mjs`, 7 essais).

### 1.3 Le contrôle des échanges (J3-91, J3-92, J3-96 a)

- **Troc en 5 étapes** (`controle.js`) : T1 le nutriment donné (le bouton ne porte que le trésor du cœur, le besoin de la
  rivale reste sous Pourquoi), T2 la quantité, T3 le nutriment demandé, T4 la quantité demandée sous le fantôme,
  T5 [Confirmer]. [‹] revient d'une étape ; [Refaire] repart de T1 après un refus. Le Pouls et la pioche gardent la
  feuille ; la pioche attend à T4.
- [Confirmer] du Troc soumet le y de l'aperçu de ce Troc au champ 45 ; il est refusé sans cet aperçu ou avec un refus
  prévu, et grisé (`confirmerInactif`, aria-disabled). Ceux du Tribut, du Pacte, de la Fusion et d'Accepter refusent un
  refus prévu. L'issue (événement troc, ou refus 21 à 24 et 32) se lit au tic qui suit l'envoi.
- **Tribut** en 4 touchers (bouton du nutriment et de la quantité réunis, Choix, § 3) ; **Pacte**, **Fusionner**,
  **Accepter** depuis l'épingle.
- **Fantôme** (`src/jeu/fantome.js`) : Tribut, Pacte et Fusion écrivent le champ 45 (`tests/fantome-acte2.test.mjs`,
  8 essais).
- **J3-92** : `tests/controle-acte2.test.mjs` neuf (16 essais), la table état × geste du Troc T1 à T5, d'Accepter, du
  Tribut, du Pacte et de Fusionner, et les lignes de la Retenue, de Déplacer le cœur, de vouer, du Sphincter et de
  [Passer] (décision 106 f). La mutation nommée (« un toucher hors de la feuille à l'étape 3 qui garde la saisie doit
  faire échouer le test ») est N1 de la sonde : prise, 2 échecs sur 16 (§ 4).

### 1.4 Les annonces (J3-87, J3-95) et le Front commun

- **Refus** (`controle.js`, `refusDuTic`) : les raisons 21 à 28 sont annoncées quand a1 est traiter ou accepter et
  a3 = 0 ; les raisons 29 à 32 quand a3 est le joueur (décision 106 d). Textes 21 à 28 et 32 dans `TEXTES_REFUS`
  (`textes/acte2.js`). Essai `tests/refus-acte2.test.mjs` (5 essais, dont un sur partie réelle : accepter sans
  proposition, refus 25 annoncé).
- **Front commun** (`lentilles.js`, `couchesActe2(…).frontCommun`) : sous Besoins seulement, avec une rivale en contact
  et un Front commun actif, « ta part 0,42 / seuil 0,50 » en 14 px au-dessus de la case de contact ; ton d'alerte
  (`COULEURS.menace`) quand la part dépasse seuil − 0,05 (ALERTE_FRONT_COMMUN = 50 millièmes) : 0,45 sans alerte, 0,46
  en alerte. Nul hors de Besoins, sans contact, inactif ou sans champ 39.
- **Épingles** : celle du Troc proposé porte une pastille (« Troc · 18 s », anneau de rayon 11 à la toile), celle du
  raid « Raid dans 10 s ».
- **Menace** (`hud.js`, `marqueurMenace`) : le raid après le scalpel et la lampe, avant la vigilance :
  « Raid · 0:18 », puis « Raid en cours » quand t_A est passé.
- `ACTIONS` (`textes/acte1.js`) : 9 'Cran', 10 'raid', 11 'Troc'.

### 1.5 La table des contres (décision 116 e)

- `src/jeu/page.js` : `creerSeance({ …, contres })` la passe à `creerCampagne` (neuve et [Rejouer l'acte]), à la
  campagne relue d'un bloc et à la partie du rang (`nouvellePartie`). `chargerContres(lire)` lit
  `assets/arene/contres.json` et rend null sans lui.
- `src/jeu/principal.js` la charge à l'acte II et la passe aux trois créations de séance.
- Essai `tests/contres-page.test.mjs` (2 essais), lieux factices copiés de campagne-rivales dans
  `tests/aides/lieux-acte2.mjs`.

### 1.6 NOTION_DE_COMMANDE et A1 (8)

Chaque geste livré passe par NOTION_DE_COMMANDE (`tools/arene-acte2.mjs`) et a son cas dans A1 (8) de
`tests/arene-acte2.test.mjs` : troc (ligne 237), accepter (239), tribut (243), pacte (244), fusionner (249). Rien n'est
ajouté.

### 1.7 J3-93, première passe : le banc et les captures

`tools/banc/i4-ecran.html` et `tools/banc/i4-ecran.mjs` montent le vrai contrôle, le HUD et `ecran-j2.js` sur des trames
`vueRivale` ; six scènes (rivale, troc3, troc4, epingles, besoins, tribut). `tools/banc/i4-captures.mjs` les capture dans
Chromium sans tête (`tools/conteneur.mjs`). Les huit images sont au § 5 ; je les ai regardées.

## 2. Ce qui n'est pas fait

- **GRANDEURS_J2 fondu dans GRANDEURS_AFFICHEES (118 c)** : non fait. Les lignes `relations`, `proposition`, `raid`,
  `pulsions` et `ambitions` de `grandeurs-affichees.js` gardent `chemin: null` et `definition: null` ; observer() ne
  sort pas le champ 39.
- **Champ 42 (ambitions)** : non lu ; la logique n'a pas de commande d'ambition.
- **Cas de `jouerJ2`** (automates/ecran.js) pour Troc, Accepter, Tribut, Pacte, Fusionner : non faits.
- **J3-93** : première passe seulement, sur trames fabriquées ; pas de partie réelle de l'acte II à l'écran (aucun lieu
  livré ne rejoue ces commandes par sa politique), pas de peau WebGL (le corps du banc est en carrés pleins).
- **Grammaire U1 (décisions 125 e, 128)** : 14 px au moins à 823×707 tenu ; 19 px à 1400×966 non tenu (tout le HUD de
  `j3` est en 14 px fixes) ; boutons de 48 px, non de 56 et 72 px. Voir § 6.
- **Texte de l'aparté du raid** : il attend la décision 44 (proposition au § 6).

## 3. Écarts et Choix

- Tribut en 4 touchers, le nutriment et la quantité réunis sur un bouton.
- Le cœur qui traite est approché par la distance en ligne droite à la case de contact.
- [Confirmer] du Troc refusé tant que le champ 45 ne montre pas l'aperçu de ce Troc.
- [Refaire] seulement après un refus.
- L'aperçu de T3 pour P montre le besoin.
- La feuille de la rivale à l'acte II ôte les pulsions, U et le prix ; la feuille de la proposition (épingle) garde la
  ligne des pulsions de l'acte I (vu à la capture epingles).
- Refus 21 à 28 annoncés seulement depuis traiter ou accepter avec a3 = 0 : la trame ne porte pas d'organisme en a3 pour
  ces raisons ; les rivales n'envoient traiter que pour dévorer ou épargner, sans ces refus.
- Textes : menace « Raid · m:ss » et « Raid en cours », épingle « Raid dans N s », pastille « Troc · N s » ; ACTIONS 10
  'raid' en minuscule (pas un terme du lexique).
- `assets/arene/contres.json` est absent (lot E7) : `chargerContres` rend null, et la console du navigateur peut
  montrer un 404.
- Motifs suivis : C4 de `tools/sondes/mutations-i3.mjs` et T2 de `tools/sondes/mutations-i3b.mjs` suivent le
  `refusDuTic` neuf (formes d'avant citées en commentaire) ; toujours prises (C4 1 sur 5, T2 2 sur 5).
- `docs/v2/j3/captures/` est ignoré par git : les captures d'I4 sont ajoutées par `git add -f`, comme celles de L2-5.

## 4. Mesures

| Quoi | Valeur | Commande |
|---|---|---|
| Sonde des mutations, copie jetable de c4c1cec | 16 sur 16 prises, 39,5 s murales sous charge : N1 2 échecs sur 16 (controle-acte2) ; C1 2 sur 16 ; C2 1 sur 20 ; C3 1 sur 16 ; R1 1 sur 5 ; R2 1 sur 5 ; R3 2 sur 5 ; F1 2 sur 8 ; F2, F3, E1, M1 1 sur 8 ; H1 1 sur 7 ; P1, P2, P3 1 sur 2 | `nice -n 19 node tools/sondes/mutations-i4.mjs /home/user/wt-i4-mut` |
| Motifs suivis d'I3 et I3b | C4 1 sur 5, T2 2 sur 5 | `nice -n 19 node tools/sondes/mutations-i3.mjs <copie jetable> --seules=C4`, `nice -n 19 node tools/sondes/mutations-i3b.mjs <copie jetable> --seules=T2` |
| Lot d'essais de l'interface et de l'arène (19 fichiers, à c4c1cec) | 215 essais, 215 réussis, 0 échec | `nice -n 19 node --test tests/rivale-acte2.test.mjs tests/controle-acte2.test.mjs tests/fantome-acte2.test.mjs tests/refus-acte2.test.mjs tests/lentilles-acte2.test.mjs tests/contres-page.test.mjs tests/ecran-j2.test.mjs tests/hud-j2.test.mjs tests/hud-acte2.test.mjs tests/feuilles-acte2.test.mjs tests/lexique.test.mjs tests/textes-j2.test.mjs tests/frontiere.test.mjs tests/robot-ecran-j2.test.mjs tests/page-acte2.test.mjs tests/controle-j2.test.mjs tests/pioche-acte2.test.mjs tests/gestes-acte2.test.mjs tests/arene-acte2.test.mjs` |
| Plus petit texte des captures | 14 px aux six scènes, à 823×707 et à 1400×966 | `nice -n 19 node tools/conteneur.mjs tools/banc/i4-captures.mjs --page tools/banc/i4-ecran.html --largeur 823 --hauteur 707 --attente 3000` (et 1400 × 966) |
| npm test (à c4c1cec) | 2 361 essais, 2 355 réussis, 6 échecs : les six de la dette (471, 472, 591, 593, 594, 2194) ; 1 544 s murales sous charge | `nice -n 19 npm test` |
| npm run verifier | code 0 : « vérification : 227 fichiers, syntaxe correcte » | `npm run verifier` |

## 5. Captures

Dans `docs/v2/j3/captures/i4/`, prises dans Chromium sans tête au conteneur, regardées :

- `i4-rivale-823x707.jpg`, `i4-rivale-1400x966.jpg` : la feuille de la rivale tient ; [Morsure] [Troc] [Tribut]
  [Pacte] [Fusionner] ; la pastille « Troc · 18 s ».
- `i4-troc3-823x707.jpg`, `i4-troc3-1400x966.jpg` : le Troc à T3, le seul bouton de P et [‹] ; Pourquoi vide.
- `i4-troc4-823x707.jpg` : la barre du fantôme « Fantôme 0 % » et [Confirmer], Humeur ± 0.
- `i4-epingles-823x707.jpg` : la menace « Raid · 0:18 » en haut à gauche, l'étiquette « Raid dans 18 s », la feuille de
  la proposition avec [Accepter] (elle garde la ligne des pulsions de l'acte I). Deux cercles près de (4–5, 5) non
  expliqués (sans doute les icônes du HUD ou des cœurs), non examinés.
- `i4-besoins-823x707.jpg` : « ta part 0,46 / seuil 0,50 » en rouge d'alerte au-dessus du contact, disques des stocks.
- `i4-tribut-823x707.jpg` : les six boutons de quantité.

## 6. Au directeur

- **Fusion avec ui-u1** : à rebrancher au merge, sans copier le code d'ui-u1 ici : les boutons signe + mot (U1-14),
  les bulles, la grammaire de la menace, les légendes ; les tailles 19 px à 1400×966 et les boutons de 56 et 72 px
  (125 e), que `j3` ne tient pas (14 px fixes, boutons de 48 px). Les feuilles neuves d'I4 (rivale, Troc T1 à T5,
  Tribut, proposition), le Front commun et les épingles du raid et du Troc sont à passer à cette grammaire.
- **Textes proposés** : « Raid · 0:18 », « Raid en cours », « Raid dans N s », « Troc · N s », « ta part 0,42 / seuil
  0,50 », TEXTES_REFUS 21 à 28 et 32 ; ACTIONS 10 'raid' ; texte de l'aparté du raid (décision 44).
- **Seuil d'alerte du Front commun** : seuil − 0,05, pris du cahier ; à confirmer.
- **Refus 21 à 28** : la trame ne dit pas l'organisme ; si une rivale devait un jour recevoir ces refus, il faudrait
  a3 = organisme comme pour 29 à 32 (décision 106 d).
- **contres.json** : absent jusqu'au lot E7 ; la page joue sans table (null).
- **118 c** et les chemins du champ 39 : à reprendre par un lot suivant (§ 2).

## 7. npm test et verifier

`nice -n 19 npm test` à c4c1cec (le rapport et les registres ne touchent aucun essai) : 2 361 essais, 2 355 réussis,
6 échecs, tous de la dette nommée : 471 (coupe de tronc contournée), 472 (vraie boucle), 591 (exploration clairsemée),
593 et 594 (les deux famines du tiers lointain), 2194 (« trésor : à deux nutriments … base de non-régression prise à
05807ab »). Aucune allocation R2 intermittente cette fois. 1 544 s murales, sous charge.

`npm run verifier` : code 0 ; « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour », « recalages :
1 lieu livré, 0 clé changée, toutes inscrites », « vérification : 227 fichiers, syntaxe correcte ».

Aucun run de CI ; aucune poussée vers essais/** ni batteries/**.
