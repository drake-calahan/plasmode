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

*Correction (I4b, contre-i4.md D1)* : le banc et les captures ne sont pas la mesure de J3-93. Sa mesure est l'essai sous
Node des 1 000 touchers bruités par orientation (cahier, § 10.B, J3-93). La première passe est faite par I4b,
`tests/touchers-acte2.test.mjs` (§ 8.2).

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

## 8. Corrections après contre-épreuve (I4b)

La contre-épreuve (`contre-i4.md`, commit 750acbf) renvoie I4 : un majeur (D1) et six mineurs (m1 à m6). Chaque défaut a
été rejoué ; tous sont réels. L'ordre essai/code est tenu : l'essai, vu échouer, est commis seul, puis le code. Quand le
code était déjà juste (m1 à m3, m5 et J3-93), l'essai est vu échouer sous la mutation qu'il nomme, dans une copie jetable
(`/home/user/wt-i4b-mut`, `git worktree add --detach`). Toutes les mesures sont au conteneur, sous `nice -n 19`, **sous
charge**.

| Commit | Genre | Contenu |
|---|---|---|
| 19a3d71 | essais | m1, m2, m3 (controle-acte2), m5 (fantome-acte2) ; la fumée de la sonde attend X4, X8, X10, H2 (vue échouer) |
| 6675f40 | code | X4, X8, X10, H2 versées à `tools/sondes/mutations-i4.mjs` ; m6 (commentaires de `textes/acte2.js`) |
| b4cc094 | essais | D1 : `tests/touchers-acte2.test.mjs`, `tests/aides/touchers-j2.mjs` étendu, `rectsDecisions` et `rectConfirmer` (rivale-acte2.mjs) ; la fumée attend S1, S2 (vue échouer) |
| f0592a1 | code | S1 et S2 versées à la sonde (22 mutations) |

### 8.1 Les défauts, un à un

| Défaut | Reproduction | Correction | Preuve |
|---|---|---|---|
| **D1 (majeur)** J3-93 donné fait par « quatre captures regardées » | `git diff d31e8c0 6fc8dd4 -- tests tools \| grep -ciE "bruit\|touchers-j2\|regleD13"` : 0 ; la ligne I4-1 de taches.md à 6fc8dd4 dit « J3-93 première passe (banc …, huit captures) » ; le cahier (l. 3241) mesure J3-93 par l'essai sous Node | voie (a) de la contre-épreuve : l'essai des 1 000 touchers bruités sur trames fabriquées (§ 8.2) ; § 1.7 annoté ; J3-93 « en cours » au registre (première passe faite, I6 reste) | paysage 988 / 1 000, portrait 987 / 1 000, D13 passe ; S1, S2 prises |
| m1 `ticEnvoi` sans essai (X4) | X4 sur 750acbf : 0 échec sur 16 (sonde, copie jetable sans les essais d'I4b) | essai « J3-92 (T5, lot I4b, m1) » : la trame du tic de l'envoi, republiée en pause avec un refus 21, n'est pas l'issue ; au tic suivant, si | X4 : 1 échec sur 19 |
| m2 le cœur provisoire (X8) | X8 sur 750acbf : 0 sur 16 | essai « J3-92 (T2, lot I4b, m2) » : un cœur provisoire de 80 S à une case du contact, le cœur non provisoire de 10 S plus loin ; coeurQuiTraite rend le rang 1 et [20] est refusé | X8 : 1 sur 19 |
| m3 a3 de l'issue (X10) | X10 sur 750acbf : 0 sur 16 | essai « J3-92 (T5, lot I4b, m3) » : le refus 32 de la rivale (a3 = 2) ne clôt pas le Troc, celui du joueur (a3 = 1) le clôt | X10 : 1 sur 19 |
| m4 refus 21 : l'ancien et le nouveau y à T5 | `tests/rivale-acte2.test.mjs` l. 214 : `f5r.vu` = « Troc avec Lichen · refusé », « Refus : y changé » | non corrigé : Choix au directeur (§ 8.4). L'écart est déclaré ici | — |
| m5 l'Humeur du fantôme non comparée (J3-96 a) | l'essai « J3-96 (a), lot I4 » compare AA_CODE, AA_CIBLE, AA_K1, AA_X, AA_RAISON seulement | essai « J3-96 (a), lot I4b » : additionFantome[AF_HUMEUR] (champ 31) égale la variation de l'Humeur du Lichen entre la soumission et le tic suivant, pour Tribut 20 S, Tribut 20 P (Humeur + 1), Tribut 80 S (refusé), Pacte, Fusion | H2 (`r[7] = 0` dans ecrireFantome) : 1 sur 9 |
| m6 commentaires détachés | `textes/acte2.js` à 750acbf : le commentaire de feuilleRivaleActe2 au-dessus de menaceRaid, deux commentaires au-dessus de partFrontCommun | chaque commentaire au-dessus de sa fonction (6675f40) | relu ; lexique, textes-j2, rivale-acte2 : 37 sur 37 |

Une remarque de la contre-épreuve n'est pas un défaut et reste en l'état : les deux cercles de la capture `epingles`.

### 8.2 J3-93, première passe sur trames fabriquées

- **Générateur** : `tests/aides/touchers-j2.mjs`, étendu comme le cahier le demande (§ 10.B, J3-93). Les dix instants
  d'Éveil d'une graine (`etatsEveil`). La bande de l'organisme 2 devient le Lichen (souche 4), au contact du corps par un
  pont d'une cellule de (52, 52) à (69, 72). Sa ligne du champ 39 porte une proposition ouverte. Carmin (organisme 3,
  souche 3) est en bande au nord, son raid en cours. L'épingle avec proposition (genre 11) est sur la case de contact du
  joueur, comme l'écrit `trame.js` (l. 589). L'épingle du raid (genre 10) est au milieu du pont. Le cœur porte S et P
  (K = 2).
- **Cibles** (20 par instant, tirées uniformément) :
  - sur la carte : 3 cellules du Lichen, 3 de Carmin, l'épingle avec proposition, l'épingle du raid ;
  - les boutons : [Troc] de la feuille de la rivale, T1 (S, P), T2 ([20], [40], [‹]), T3 (P, [‹]), T4 ([Confirmer],
    [‹]), T5 ([Refaire] après le refus 21), [Accepter] de l'épingle avec proposition.
  Chaque étape est atteinte sans bruit (un toucher au centre, et au centre de la loupe), puis le toucher bruité est
  joué.
- **Placement des boutons** : un modèle (`rectsDecisions`, `rectConfirmer` de `tests/aides/rivale-acte2.mjs`), celui de
  `hauteurFeuille` : marges, titres, boutons d'au moins 96 × 48 px séparés de 6 px, grille de 2 colonnes (3 au portrait),
  feuille sous la boîte du fantôme au portrait, [Confirmer] dans la boîte du fantôme. La mise en page réelle se mesure à
  la seconde passe (I6, robot au banc, J3-102).
- **Mesure** (`nice -n 19 node --test tests/touchers-acte2.test.mjs`, 1,9 s murales sous charge), bruit carré de ± 12 px,
  règle D13 :

| Orientation | Ouvrent | Wilson à 95 % | Atteintes | Loupes | Épingle avec proposition |
|---|---|---|---|---|---|
| paysage 823 × 707 | 988 / 1 000 (98,8 %) | [0,9791 ; 0,9931] | 1 000 | 46 | 34 / 46 |
| portrait 369 × 905 | 987 / 1 000 (98,7 %) | [0,9779 ; 0,9924] | 1 000 | 68 | 33 / 46 |

  Toutes les autres cibles ouvrent à 100 % (cellules du Lichen 151 sur 151, de Carmin 145 sur 145, épingle du raid 42
  sur 42, chaque bouton). Tous les échecs sont sur l'épingle avec proposition ; elle est toujours atteinte dans la loupe
  (§ 8.4).
- **Mutations** (sonde, copie jetable de b4cc094) :
  - S1, les épingles des rivales sans aimant (`selection.js`) : 2 échecs sur 3. Paysage 93,2 %, Wilson
    [0,9147 ; 0,9460] ; portrait 93,5 % sur 24 graines ;
  - S2, [Troc] refusé (`controle.js`) : 3 sur 3, 42,8 % et 42,7 %, 518 étapes non atteintes.
- **Ce qui reste à I6** (cahier, J3-93) :
  - les états des parties du Scripté de Carmin, Mer de sel et L'étau (graine 1) ;
  - les gisements à colonie, sites, organes et le cœur, qu'aucune trame fabriquée de l'acte II ne porte ici ;
  - la loupe à 100 % ;
  - le robot au banc.

### 8.3 Sonde et mesures

| Quoi | Valeur | Commande |
|---|---|---|
| Sonde, copie jetable de 750acbf (sans les essais d'I4b), X4, X8, X10, H2 | 0 échec sur 16, 16, 16 et 8 : les quatre survivent | `nice -n 19 node tools/sondes/mutations-i4.mjs /home/user/wt-i4b-mut` |
| Sonde, copie jetable de 19a3d71 avec 6675f40 | 20 sur 20 prises (X4, X8, X10 1 sur 19 ; H2 1 sur 9), 40 s murales sous charge | idem |
| Sonde, copie jetable de b4cc094 avec f0592a1 | 22 sur 22 prises (S1 2 sur 3, S2 3 sur 3), 44 s murales sous charge | idem |
| Essais ciblés | controle-acte2 19 sur 19 ; fantome-acte2 9 sur 9 ; touchers-acte2 3 sur 3 ; selection-j2, controle-j2, rivale-acte2, touchers-acte2 41 sur 41 | `nice -n 19 node --test …` |
| Registre des critères | `--registre` ok, 114 critères ; criteres-j3 8 sur 8 | `node tools/verif-j3.mjs --registre` |
| npm test (à la tête d'I4b, avant le rapport) | 2 368 essais (2 361 + 7 neufs : 3 de controle-acte2, 1 de fantome-acte2, 3 de touchers-acte2), 2 362 passent, 6 échecs : les six de la dette seuls (émergence, coupe de tronc et vraie boucle ; exploration clairsemée ; famine, graines 1 à 5 et 1 à 20 ; trésor à deux nutriments), numérotés 474, 475, 594, 596, 597 et 2201 (471, 472, 591, 593, 594 et 2194 avant les essais neufs, décalés de 3 puis de 7) ; aucun échec d'allocation R2 ; 1 203 s murales sous charge | `nice -n 19 npm test` |
| npm run verifier | code 0 (6 actes, un épilogue, 23 lieux ; 227 fichiers, syntaxe correcte), 7 s murales sous charge | `npm run verifier` |

Aucun run de CI, aucune poussée vers essais/** ni batteries/**, 0 heure-cœur.

### 8.4 Au directeur

- **m4, le refus 21 « y changé »** (J3-95 : « affiche l'ancien et le nouveau y » ; § 3.2, étape 5) :
  - aujourd'hui, à T5, la feuille dit « Refus : y changé ». Les deux y paraissent à T4, après [Refaire] : l'ancien par
    « avant : 7 P », le nouveau par l'aperçu du fantôme ;
  - la trame ne porte pas le nouveau y au refus (a3 = 0) ;
  - Choix : (a) accepter l'affichage à T4 après [Refaire]. Le joueur voit les deux y avant de confirmer, et J3-95 se
    lit « au plus tard à T4 après [Refaire] » ; (b) relancer le fantôme dès le refus 21, à T5. La feuille montrerait
    les deux y sans toucher, mais elle ferait un calcul de fantôme que le joueur n'a pas demandé ;
  - **proposition : (a)**, qui ne change ni le compte des touchers (J3-91 : +2 pour [Refaire]) ni le fantôme.
  Rien n'est codé avant la décision.
- **J3-93, l'épingle avec proposition** :
  - elle tient 34 sur 46 en paysage et 33 sur 46 en portrait. La loupe s'ouvre à chaque fois, car l'épingle est sur la
    case de contact, collée aux cellules du Lichen. Le second toucher bruité dans la loupe prend alors une cellule ;
  - le seuil de J3-93 porte sur l'ensemble et il est tenu (98,8 % et 98,7 %), avec 100 % atteintes ;
  - mesure indicative, dans une copie jetable : l'épingle posée deux cases en retrait, en (67, 71), ouvre 46 sur 46
    aux deux écrans. L'ensemble passe alors à 1 000 sur 1 000, avec 17 et 36 loupes ;
  - deux voies : (a) garder la case de contact ; (b) dessiner l'épingle en retrait du contact. La voie (b) est une règle
    d'écran, ou un errata de `trame.js` (l. 589). Elle est à trancher à I6, sur les trames réelles ;
  - rien n'est changé.
- Les points du § 6 restent ouverts, sans changement.
