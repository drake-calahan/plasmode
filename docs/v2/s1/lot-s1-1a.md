# Lot S1-1a du sprint S1 : la paire A, plusieurs points à la fois

Cahier du sprint S1 (`docs/v2/s1/SPEC.md`), § 4.3, paire A, § 2.1 à § 2.5 ; décisions 151 et 152 (§ 0.34 du cahier du J3).
Base : `j3` = 2549a5d. Tout le travail est sur `j3`, essais seuls (vus échouer) puis code. Toutes les parties sont jouées
**sous charge** : 4 cœurs partagés, `nice -n 19`, deux processus lourds au plus. Aucune mesure de coût. Aucun run de CI.

**En bref.**

| Point | Verdict | Valeur |
|---|---|---|
| Cahier S1 au dépôt, corrigé selon 151 (a) à (i) | **fait** | 54d09c8 |
| Paire A : service parallèle, d'abord, prise, usure, jetons de l'acte I, champ 50, commande `prioriser` | **fait** | § 1 |
| S1-08 | **tenu** | premier pas de B 29 tics (≤ 50) ; B avant A 10/10 (≥ 9) |
| S1-10 | **tenu**, avec une réserve | ≤ 4,0 % par lieu (≤ 5 %) ; k = 0 sur 86 au Dédale, avant et après ; la règle fait baisser la mesure par construction (§ 2) |
| S1-12, acte I | **tenu** | J1-01, J1-02, J2-38, J2-39 à leur seuil ; Scripté de Premier contact adapté (étape 5 bis) |
| S1-13, règles de la paire A | **tenu** | essais d'ordre, de matière, de restauration, d'allocation |
| Ce qui dérange | **au directeur** | « d'abord » fait user l'autre épingle (10/10) ; La lampe perdue une fois à l'écran (§ 6) |

## 1. Fait

### 1.1 Commits (sur `j3`, après 2549a5d)

| Commit | Genre | Contenu |
|---|---|---|
| 54d09c8 | docs | `docs/v2/s1/` : SPEC.md corrigé (décision 151 a à i, formes d'avant citées), audit, ressenti, deux contre-épreuves du cahier |
| 57dfa53 | essais seuls, vus échouer | paire A (`appels-s1`, `trame-s1`, `alloc-s1`, `sondes-s1`, ordre) et tailles de trame |
| 5d9a140 | essai seul, vu échouer | un état creux de version 5 relu sous les données de S1 |
| 82eb9f1 | essais seuls, vus échouer | journaux gelés du J1 et du J2 rejoués sur `sansS1`, notions et jetons des quatre lieux |
| 249534f | code | service relatif, d'abord, prise, usure, `jetonsJoueur`, champ 50, événement 60, état creux version 6 |
| 50310b3 | données | `service`, `usure`, `jetonsJoueur`, notion `priorite` des quatre lieux ; `notions.json` |
| 2284fdb | outils | `file-appels-s1.mjs`, `usure-s1.mjs`, `mutations-s1a.mjs` ; outils des journaux gelés |
| 73d1853 | docs | `modele.md`, `trame.md` |
| 287f15c | essais seuls, vus échouer | étape 5 bis du Scripté de Premier contact ; page et sauvegarde gelées sur `sansS1` ; sauvegarde sous S1 ; modèle de `trame.test` complété |
| 0048516 | code | étape 5 bis : un Appel unique dont l'épingle s'est usée se rejoue |
| d2aeb00 | essais seuls | `--usure` de `file-appels-s1`, `j238-eveil` (vus échouer) ; `ui-u1` et `verif-lampe` refondus (ils échouaient à la suite) |
| 673c32c | outils | dix outils sur `sansS1`, `--usure`, `j238-eveil.mjs` |
| 47363d6 | essai seul, vu échouer | `--usure` de `usure-s1` |
| f808321 | outil | `--usure` de `usure-s1` |
| 368dfdb | relevés | `docs/v2/s1/releves/`, recalages, relivraison des quatre lieux |
| (ce commit) | docs | ce rapport, deux captures, la ligne de `taches.md` |

### 1.2 Les règles

- **Service relatif (§ 2.1).** L'attrait d'une pointe vaut le maximum, sur les épingles, de portée − (d − dmin) / 5, plus
  B notes pour l'épingle « d'abord », jamais négatif (B = 3 au premier passage ; la fenêtre de service plus 1 depuis les corrections, § 8). Le champ d'une épingle est calculé une fois, à la pose, par le
  chemin, borné à 2 × portée. dmin et le maximum sont relus une fois par seconde.
- **D'abord (§ 2.2).** Commande `prioriser`, code 19, notion `priorite`. Un seul drapeau ; il tombe avec l'épingle.
- **Prise (§ 2.3).** Une épingle Prendre se libère à min(8 ; cellules du gisement) cellules tenues, reliées à un cœur non
  provisoire. Explorer se libère toujours à la première cellule. Code : `src/logique/tenue.js`.
- **Usure (§ 2.4).** Sans record de distance par le chemin ni de cellules tenues pendant 300 tics, l'épingle est retirée,
  son jeton est libre sans verrou, et `epingleUsee` (code 60) est publié. Soin et Morsure ne s'usent pas ; le compteur
  attend pendant une Poussée.
- **Jetons (§ 2.5).** Éveil 2, Le détour 3, Premier contact 3, La lampe 3.
- **Champ 50.** 6 épingles × 17 colonnes Int32 ; la trame fait 78·N + 17 856 octets.
- Sans donnée `service`, la règle « max » joue comme avant : l'empreinte est égale à celle relevée à 54d09c8 (essai).
- La règle vaut pour tous les organismes d'un lieu qui la porte, Azur comprise.

### 1.3 L'étape 5 bis (Choix du lot, pour S1-12)

Sous les données S1, le Scripté de Premier contact perdait les graines 3 et 5 (13 gagnées sur 15, code de 73d1853,
`j2-38-contact-sans-5bis.jsonl`) : deux Appels qu'il ne
pose qu'une fois (la bouche de la brèche, le cœur d'Azur) s'usaient avant d'être servis. Il les rejoue désormais quand leur
épingle a été vue, puis a disparu sans que sa cellule soit au joueur. La politique à l'écran suit la même étape. Les
données du lieu ne bougent pas. Sur les données d'avant S1, les 15 parties gardent leur empreinte (`jouerTranche` de
`tools/arene-j2.mjs`, option `avantS1`, comparée à `j2-38-avant.jsonl`).

## 2. Les critères portés

Relevés : `docs/v2/s1/releves/`. Toutes les valeurs sont prises sous charge, graines 1 à 10 sauf mention.

### S1-08 : tenu

Commande : `nice -n 19 node tools/sondes/file-appels-s1.mjs --lieu eveil --graines 1-10 --tic 300 --cibles 68,52 72,30`

| Mode | Premier pas de B, médiane | B avant A | A usée | B usée |
|---|---|---|---|---|
| avant S1 (`--donnees avant`) | 169 tics | 0/10 | — | — |
| S1 | **29 tics** (≤ 50) | 1/10 | 0/10 | 4/10 |
| S1, `--dabord` | 29 tics | **10/10** (≥ 9) | **10/10** | 0/10 |

Le critère passe, mais pas sans effet de bord. Avec « d'abord » sur B, A ne reçoit presque plus rien et s'use dans les dix
parties, entre 309 et 509 tics après la pose. Sans « d'abord », B fait son premier pas puis s'use dans quatre parties
(graines 4, 5, 6 et 8, entre 689 et 759 tics). Voir § 6.

### S1-10 : tenu, avec une réserve

Commande : `nice -n 19 node tools/sondes/usure-s1.mjs --lieux … --graines 1-10 [--joueur scripte] [--donnees avant|s1]`

Politique à l'écran ; part du temps où une épingle au moins n'a pas progressé depuis 30 s (seuil 5 %) :

| Lieu | Avant | **Après** | Usées / épingles | Gagnées avant | Gagnées après |
|---|---|---|---|---|---|
| Éveil | 3,4 % | **0 %** | 0 / 60 | 10 | 10 |
| Le détour | 1,4 % | **4,0 %** | 29 / 173 | 9 | 10 |
| Premier contact | 18,3 % | **0 %** | 13 / 76 | 9 | 10 |
| La lampe | 21,6 % | **0,02 %** | 24 / 144 | 10 | **9** |
| Le dédale (S1 forcé) | 0 % | **0 %** | 1 / 110 | 10 | 10 |
| Carmin (S1 forcé) | 22,5 % | **0,04 %** | 133 / 227 | 0 | 0 |

**La réserve.** L'usure retire une épingle à 300 tics, et la mesure compte les épingles restées 300 tics sans progrès : la
règle amène la mesure vers 0 par construction. La colonne « usées » dit davantage. Le détour reste au-dessus de 0. L'usure y
retire l'épingle à l'heure dite sauf si son compteur attend, ce que la règle ne prévoit que pendant une Poussée vers elle ;
la sonde, elle, compte ces attentes. Cette cause est mesurée au § 8 (m4) : elle explique les 22 épingles en question.

« S1 forcé » : Le dédale et Carmin n'ont pas de données S1 en T1. La sonde leur donne service relatif et usure 300, avec
leurs jetons du fichier.

Scripté, k épingles sur n restées 300 tics sans progrès par le chemin, avant et après (décision 151 h) :

| Lieu | k avant | k après | Gagnées avant / après |
|---|---|---|---|
| **Le dédale** (après : S1 forcé) | **0 sur 86** | **0 sur 86** | 10 / 10 |
| Éveil | 7 sur 63 | 0 sur 59 | 10 / 10 |
| Le détour | 4 sur 173 | 27 sur 235 (25 retirées) | 10 / 10 |
| Premier contact | 15 sur 50 | 24 sur 78 | 10 / 10 |
| La lampe | 21 sur 94 | 3 sur 95 | 10 / 10 |

À vol d'oiseau, Le dédale compterait 51 épingles avant et 49 après. La contre-épreuve du cahier disait 22 à La lampe ; ma
sonde en trouve 21. Les essais de prise et de scène à mur passent (`tests/appels-s1.test.mjs`).

### S1-12, part de l'acte I : tenu

| Critère | Commande | Valeur |
|---|---|---|
| J1-01 | `node tools/arene.mjs --critere 1 --graines 1-10` | passe ; gagné au tic 1 242 en moyenne (1 000 à 1 470) |
| J1-02 | `node tools/arene.mjs --critere 2 --graines 1-10` | passe |
| J2-38, Éveil | `node tools/sondes/j238-eveil.mjs 1 10` | 10/10 |
| J2-38, trois lieux | `node tools/arene.mjs --critere J2-38 --lieu <lieu> --variante scripte --graines 1-15` | 15/15 chacun ; Le détour 6 290, Premier contact 2 700 à 3 720, La lampe 4 410 à 4 990 |
| J2-39 | `node tools/arene.mjs --critere J2-39 --lieu <lieu> --variante inerte --graines 1-10` | passe : 0 gagnée sur 10 dans chaque lieu |
| Sans donnée S1 | `npm test` | journaux gelés du J1 et du J2 au bit près sur `sansS1` |

J3-68 (Le dédale) n'est pas rejoué : ce lieu n'a pas de données S1 en T1, ses parties ne changent pas.

Merci à Premier contact (`tools/sondes/merci-contact-v1.mjs --graines 1-10 --joueurs ecran,naif,naifContact`) : politique à
l'écran 10 mercis et 10 victoires, toutes par le siège (9 et 9 au lot V1) ; naïf 0 sur 10 ; naïf « contact » 0 merci,
1 victoire.

### S1-13, règles de la paire A : tenu

`nice -n 19 node --test tests/ordre.test.mjs tests/appels-s1.test.mjs tests/alloc-s1.test.mjs tests/sauvegarde-j2.test.mjs` :
mêmes événements et même empreinte dans les trois ordres ; matière à 1e-12 à chaque tic ; aucune allocation hors
événements ; partie restaurée au tic ≡ 5 égale à l'originale.

## 3. Essais

### 3.1 Vus en échec, avant le code

| Essais | Échecs | Premier message |
|---|---|---|
| paire A, sondes, ordre, notions (57dfa53) | 18 sur 96 ; `appels-s1` 23 sur 26 ; tailles de trame 8 sur 74 | « la seconde épingle avance de 2 cellules avant 50 tics » |
| état creux (5d9a140) | 4 sur 35 | « l'état creux est de version 6 » |
| étape 5 bis (287f15c) | 3 sur 33 | « 'perdu' !== 'gagne' » (graine 5) ; « finDatee » (graine 3) |
| `--usure`, `j238-eveil` (d2aeb00) ; `usure-s1 --usure` (47363d6) | 2 sur 5 ; 1 sur 1 | option refusée, script absent |

Mutations : `tools/sondes/mutations-s1a.mjs`, dans une copie jetable, **18 sur 18 prises** (D1 à D3, A1 à A3, P1 à P3, U1
à U5, J1, T1 à T3). Les six de la paire A que nomme le § 4.3 y sont.

### 3.2 Refondus, forme d'avant citée

Une première suite complète (à 0048516) montrait dix échecs : les six de la dette et quatre causés par les données S1.
- `tresor-azur-r9c` (fumée) : la sonde fabrique un lieu de l'acte II depuis `eveil.json` et héritait de ses données S1.
  Corrigée par `sansS1`, avec neuf autres outils du même genre.
- `ui-u1` : « Appels libres : 2 » au Détour devient 3.
- `verif-lampe` : la partie qui tient F6 se joue sur `sansS1`.
- `verif-j3`, J3-110 : les quatre lieux changés étaient à relivrer (§ 4, point 6).

Refondu aussi, et oublié ici au premier passage : l'essai I7 de `automate-ecran-lieux-j2` (§ 8, m3).

### 3.3 Suite complète et vérificateur

Sur 368dfdb (tout le code, les données et les relevés ; seuls ce rapport, les captures, deux relevés et la ligne du
registre sont venus après), sous charge :

- `nice -n 19 npm test` : 2 687 essais, 2 681 passent, **6 échouent, les six de la dette** (580, 581, 708, 710, 711 et 2457 :
  coupe de tronc contournée, vraie boucle, exploration clairsemée, les deux famines du tiers
  lointain, « trésor : à deux nutriments »). Aucun intermittent. 1 671 s.
- `npm run verifier` : code 0.

## 4. Écarts

1. Champ 50 : 17 colonnes au lieu des 14 du § 3.1 (y4, `seuil` et `reste` ajoutées).
2. `servie` compte les pointes servies des 51 à 60 derniers tics, non « le dernier pouls ».
3. `prioriser` refuse aussi un organisme inconnu ou mort, comme les autres commandes.
4. L'étape 5 bis change le Scripté et la politique à l'écran de Premier contact (§ 1.3).
5. `tests/trame.test.mjs` : son modèle ignorait la puce couverte par une autre (décision 91 a) ; il a été complété.
6. Relivraison (décision 62 d) : J2-38 a été rejoué au conteneur, 10 sur 10 dans chaque lieu, et inscrit à
   `livraisons-acte1.json` au commit 0048516. Les relivraisons d'avant citaient un run de CI ; ici, `run` est nul.
7. Registre des tâches : `node tools/verif-j3.mjs --taches` relève « essais avant le code » sur 57dfa53. Ce commit d'essais
   porte aussi `tools/moteurs/lieux-s1.js`, onze lignes dont les essais ont besoin ; aucune règle du jeu n'y est. Les deux
   autres violations (a924293, edcfae9 : corrections de V1 hors de l'intervalle de sa ligne) étaient là avant ce lot.

## 5. Non fait

- **Aucun geste ne pose « d'abord »** : la commande existe, l'écran ne l'offre pas. L'usure n'a ni texte ni ligne au
  carnet. C'est la paire D (S1-1d).
- L'échéance d'usure au champ 48 vient en T2 ; la colonne `reste` du champ 50 porte déjà le décompte.
- Le dédale et Carmin n'ont aucune donnée S1.
- **Captures** : le lot ne change aucun code de rendu. Deux images de Premier contact (graine 1, politique à l'écran),
  regardées, dans `docs/v2/s1/captures/` (banc `tools/banc/v1-contact-captures.mjs`). En 1400 × 966 au tic 300, « Appels libres : 0 » suivi de trois jetons, trois
  épingles posées, le corps pousse deux bras, l'un vers le flocon du haut, l'autre vers le centre. En 823 × 707 au tic 900,
  le flocon du haut est touché et le second bras approche du flocon du centre. Rien ne dit au joueur laquelle est servie.

## 6. Au directeur

1. **« D'abord » use l'autre épingle, 10 fois sur 10.** Le joueur qui met B d'abord perd A sans l'avoir demandé, et le
   texte prévu au § 2.4 (« rien n'y mène ») serait faux. Allonger l'usure ne suffit pas, d'après les mesures :

   | Usure | A usée, d'abord sur B | B usée, sans d'abord | S1-10 écran : Détour / Contact / Lampe (≤ 5 %) | Gagnées |
   |---|---|---|---|---|
   | 300 (livré) | 10/10 | 4/10 | 4,0 / 0 / 0,02 % | 10 / 10 / 9 |
   | 450 | 5/10 | 0/10 | **8,6** / 3,7 / 3,3 % | 8 / 10 / 10 |
   | 600 | 0/10 | 0/10 | **10,2 / 7,9 / 5,8 %** | 8 / 8 / 10 |

   (`--usure n` des deux sondes ; relevés `s1-08*-usure-*.jsonl`, `usure-ecran-450.jsonl`, `usure-ecran-600.jsonl`.)
   **Proposition** : garder 300, et suspendre le compteur d'une épingle tant qu'une autre porte « d'abord », comme il l'est
   déjà pendant une Poussée. Règle neuve, non mesurée, à décider avant S1-1d.
2. **Une épingle qui avançait peut s'user** (B, 4 parties sur 10 sans « d'abord »). Le texte du carnet ne devrait pas
   affirmer « rien n'y mène » ; proposition : « ton corps n'avançait plus vers elle ».
3. **La lampe, graine 7**, est perdue par la politique à l'écran (plus de cœur au tic 4 830, 16 épingles usées) alors
   qu'elle était gagnée avant. Le Scripté gagne les 15 graines. Pour S1-1e.
4. **J2-40 (chronique à 30 %) échoue après, comme avant** (`node tools/arene.mjs --agreger` sur `j2-38-avant.jsonl`, puis
   sur les trois `j2-38-<lieu>.jsonl`). Avant S1 : 4 instants manqués au Détour, 7 à Premier contact. Après : 5 au Détour (premier Tronc, cœur affamé, cœur repu, boucle, Veine en déclin), 1 à Premier contact (Délié
   d'Azur). Le § 6.2 du cahier S1 demande de rejouer, puis une décision.
5. **Carmin sous S1 forcé** : 133 épingles sur 227 s'usent. À regarder avant d'y ouvrir la règle.
6. **Relivraison sans CI** : faut-il un run de batterie J2-38 sur ces quatre lieux ? Le registre l'accepte sans.
7. **Registre des tâches** : inscrire 57dfa53 aux exceptions de `--taches` (§ 4, point 7), et étendre la ligne de V1 à ses
   corrections ? Je n'ai touché ni la table d'exceptions ni la ligne de V1.

## 7. Limites

- Dix graines par mesure (quinze pour J2-38) : 9 contre 10 victoires n'est pas un écart établi.
- S1-08 ne mesure qu'un lieu, un tic et deux cibles.
- Les mesures sont prises sous charge ; elles comptent des tics, qui n'en dépendent pas.

## 8. Corrections après contre-épreuve

Contre-épreuve : `docs/v2/s1/contre-s1-1a.md` (068f2b8), un majeur et quatre mineurs. **Les cinq sont reconnus et corrigés.** Aucune
donnée de lieu ne change. Commits : 5beb034 (essais seuls, vus en échec), cdb051f (code, sondes, `modele.md`), ef05a2e (essais),
puis celui de ce rapport.

| Défaut | Rejoué | Correction |
|---|---|---|
| **M1** « d'abord » sous la fenêtre de service | oui : Premier contact, graine 1, organisme 2, tic 2 310, fenêtre 3,05 contre 3 | B = fenêtre du tic + 1 |
| m1 « d'abord » à la restauration | oui : A5 et A6 | essais de restauration et de jumelle joués sans, puis avec « d'abord » |
| m2 quatre règles sans essai | oui : D4, P4, U6, U7, T4 | un essai par règle |
| m3 refonte d'I7 tue | oui | inscrite ci-dessous |
| m4 cause des 4,0 % du Détour | oui | mesurée ci-dessous, `usure-s1.mjs --causes` |

### M1 : la règle

B vaut `largeur0` + `largeur1`·φ̄ + 1, relu à chaque recalcul de l'attrait (`noterBonus`, `MARGE_DABORD`). La constante `BONUS_DABORD`
et son commentaire faux (« ≤ 2,95 ») sont partis.

`tests/dabord-s1.test.mjs` joue les parties entières à l'écran des quatre lieux, graines 1 à 10, et la graine 28 à Premier contact. À
chaque recalcul et pour chaque organisme, il lit le bonus dans l'attrait que la logique pose : il doit dépasser la fenêtre et valoir la
fenêtre + 1. Il échouait dans les quatre lieux ; il passe. L'essai de la graine 3 reste, refondu, forme d'avant citée.

**Choix de lecture.** Le § 2.2 dit que B « devient » la fenêtre + 1 ; l'annexe A3 dit « 3 notes, ou fenêtre + 1 si la fenêtre le
dépasse ». J'ai suivi le § 2.2 : la règle est la même partout, et B ne saute pas de 3 à 4 quand la fenêtre passe 3. Conséquence : là où
la fenêtre est sous 2 notes, B est un peu plus faible qu'avant.

**Effet mesuré** (`file-appels-s1.mjs`, Éveil, graines 1 à 10 ; relevés `s1-08-dabord*.jsonl` refaits) :

| Mesure, « d'abord » sur B | Avant | Après |
|---|---|---|
| Premier pas de B, médiane | 29 tics | 29 tics |
| B avant A | 10/10 | 10/10 |
| A usée, à 300 / 450 / 600 tics | 10 / 5 / 0 | 10 / 5 / 0 |
| B atteinte 10 tics plus tard | — | 3 parties sur 10 (graines 1, 2 et 8) |

S1-08 reste tenu, et le tableau du § 6 (point 1) garde ses chiffres. Sans « d'abord », les dix parties sont identiques. La politique à
l'écran ne pose pas « d'abord » : ses 40 parties de S1-10 redonnent leurs lignes, clé par clé (`usure-causes.jsonl` contre
`usure-ecran.jsonl`).

### m1 et m2 : les mutations

`mutations-s1a.mjs` porte huit mutations de plus : A4 (B fixé à 3), A5 et A6 (« d'abord » non sauvé, non copié), D4, P4, U6, U7 et T4
(les règles de m2). **26 sur 26 prises** à ef05a2e, dans une copie jetable.

Ma première forme des essais de restauration (5beb034) posait toujours « d'abord », et laissait alors survivre P3 (`tenuesEpingles` non
sauvé), prise avant elle. ef05a2e rejoue la partie d'avant, puis la même avec « d'abord ».

### m3 : la refonte d'I7

`tests/automate-ecran-lieux-j2.test.mjs`, essai « l'arène joue la graine 1 de chaque lieu du J2 par le contrôle » : l'égalité stricte
(aucun geste manqué) se joue depuis ce lot sur `sansS1`. Un second essai couvre les données livrées et admet qu'une coupe à la Lame soit
manquée, si elle a été tracée trois fois ; **il est plus lâche**. Cause : à Premier contact, graine 1, un des glissers bruités manque sa cible.
Parties à l'écran où un geste au moins est manqué, graines 1 à 10 (`partieEcranJ2`, champ `manques`) :

| Lieu | Avant S1 | Sous S1 |
|---|---|---|
| Le détour | 0 | 0 |
| Premier contact | 1 (graine 8) | 2 (graines 1 et 6) |
| La lampe | 4 | 0 |

### m4 : d'où viennent les 4,0 % du Détour

`nice -n 19 node tools/sondes/usure-s1.mjs --lieux eveil,detour,contact,lampe --graines 1-10 --causes` ; « au corps » : la cible est
une cellule du joueur, et l'épingle Prendre ne tient aucune cellule de son gisement (morceau coupé du cœur).

| Lieu | Usées, dont au corps | Encore posées après 300 tics sans progrès | dont au corps / dont une Poussée court vers elles |
|---|---|---|---|
| Éveil | 0 | 0 | — |
| **Le détour** | 29, dont **25** | **22** | **22 / 22** |
| Premier contact | 13, dont 0 | 0 | — |
| La lampe | 24, dont 0 | 1 | 0 / 0 |

Au Détour, tout le dépassement vient donc d'Appels vers un flocon que le corps touche par un morceau coupé du cœur. Rien ne peut y
progresser, et une Poussée vers eux arrête leur compteur. Une telle épingle est posée 11 590 tics sur 62 910 (18,4 %) ; la
contre-épreuve compte 1 172 secondes sur 6 290 (18,6 %) avec son propre relevé.

### Au directeur

1. **Avant S1-1d : l'Appel vers un morceau coupé.** Il tient un jeton 300 tics sans pouvoir progresser, et aucun des deux textes
   proposés ne le dirait. **Proposition**, sans règle neuve : une troisième cause à l'écran, « ce flocon est coupé de ton cœur », lue de ce
   que la trame porte déjà (cible au joueur, colonne `tenues` à 0). L'autre voie, refuser un tel Appel ou l'user plus tôt, serait
   une règle neuve ; je ne l'ai pas mesurée.
2. **La lecture du § 2.2 contre A3** (ci-dessus) : à confirmer. À Éveil les deux tiennent S1-08.
3. **Une limite de la formule.** Pendant une onde d'expression, le transport lit la largeur du front cellule par cellule
   (`transport.js`, `parCellule`), alors que B suit la formule du cahier, au corps entier. Sous l'allèle Nappe (1 + 3·φ̄ contre
   0,5 + 2·φ̄), la fenêtre d'une cellule passerait B dès que φ̄ dépasse 0,5, le temps de l'onde. Lu dans le code, non mesuré.
4. **Registre** : `verif-j3.mjs --taches` relève toujours 57dfa53, a924293 et edcfae9 (§ 4, point 7).

### Suite complète

À ef05a2e, sous charge : `nice -n 19 npm test`, 2 696 essais (9 de plus), 2 690 passent, **6 échouent, les six de la dette** (584, 585,
716, 718, 719 et 2466) ; aucun intermittent ; 1 769 s. `npm run verifier` : code 0. `tests/dabord-s1.test.mjs` prend 165 s à lui seul.
