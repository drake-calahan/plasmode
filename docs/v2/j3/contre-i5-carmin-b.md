# Contre-épreuve du lot I5-carmin-b (J3, décision 145 h ; suite 21 de la décision 146)

Agent des contre-épreuves, qui n'a écrit aucun commit d'I5-carmin-b. Copie propre : `git worktree add --detach
/tmp/contre-i5-carmin-b e470871` (la tête du lot, rapport `docs/v2/j3/lot-i5-carmin-b.md`). À côté, une copie jetable
pour les mutations (`git archive e470871`) et un second worktree pour rejouer l'ordre essai puis code, commit par commit.
Base : 57f6f80. Toutes les durées sont **sous charge** (4 cœurs partagés avec la file du J4, `nice -n 19`) ; aucune
mesure de coût (décision 144 e).

**Verdict : renvoyé.** Presque tout ce que l'auteur dit est reproduit, chiffre pour chiffre : la suite complète, les deux
vérificateurs, l'ombre de Carmin (43 Remplacer soumis, 43 joués, 0 manqué), les 60 parties jouées comme la page, les deux
bancs, l'ordre essai puis code. Trois choses empêchent de dire « tenu » :
- **un défaut majeur (M1)** : sur les 10 parties de La lampe jouées par le Scripté, la logique n'écrit jamais
  `lampeEvitee`. Le joueur n'a aucune cellule sous la lampe (4,1 à 8,0 cases du centre, rayon 4). La page du jour 7 dit
  donc toujours « Elle est restée sous la lampe », exactement le symptôme de D3 que 145 (h) voulait corriger. Le rapport
  marque ce critère « atteint » sans l'avoir mesuré sur une vraie partie ;
- **deux lignes de 145 (h) et de 146 qui ne sont pas tenues**, que l'auteur déclare lui-même « non atteint » :
  - la barre est à 14 % à 0:00, pas à 0 %. La logique compte 14,37 P dans la goutte au tic 1, donc les deux phrases de
    145 (h) se contredisent : au directeur, comme l'auteur le propose (D2) ;
  - aucune capture de fin gagnée : 0 victoire sur 60 parties. Cela dépend de J3-64 et J3-70 (lot L3), pas de ce lot.

Mineurs : m1 (une mutation nommée par l'essai survit), m2 (deux mutations à moi survivent), m3 (une ligne de texte mal
citée au rapport).

## 1. Ordre essai puis code

`git log -p 57f6f80..e470871`, puis `git show --stat` commit par commit :
- **dcc322f, 23f4359, 446af11, 718ec0c, 399d578 et 58857e2 ne touchent que `tests/`.** Les formes d'avant sont citées
  dans les commentaires :
  - `carmin-i5` (5) : `progres` 457 → 320 ;
  - `carmin-i5` (11) : `decision0` false → true. Le journal de `--decision0` doit maintenant être égal ; ce n'est pas un
    affaiblissement ;
  - `hud-j2` : [Remplacer] est maintenant exigé ;
  - `verifier-ecran` J3-100 : 650 → 700 tics (E3).
- **6362632, 2c6fb33, 4797a89, 450ae84, e4b512e, 57b3ac3 et 7d303a7 ne touchent que `src/` et `tools/`.**
- **c1559d5 ne touche que les captures, e470871 que le rapport et les registres.**
- **Aucun fichier de `src/logique/lieux/` n'est touché** (`git diff --stat 57f6f80 e470871` : la logique ne change que dans
  `corps.js` et `observateur.js`).

Rejoué dans un worktree, `nice -n 19 node --test --test-concurrency=1 tests/carmin-i5b.test.mjs tests/hud-j2.test.mjs`,
à chaque commit :

| Commit | Passent / échouent | Échouent |
|---|---|---|
| dcc322f (carmin-i5b seul) | 1 / 11 | (2) à (10 b) ; (1) passe (m1 : condition déjà là) |
| 23f4359 | 15 / 11 | les mêmes |
| 446af11 | 14 / 12 | + hud-j2 « I3 : la feuille de ta structure » (essai refait) |
| 6362632 | 16 / 10 | (10) et (10 b) passent |
| 2c6fb33 | 18 / 8 | (2) et (3) passent |
| 4797a89 | 24 / 2 | (8) et hud-j2 |
| 450ae84 | 25 / 1 | hud-j2 |
| 718ec0c | 25 / 2 | + (9 c) (essai seul) |
| e4b512e | 26 / 1 | hud-j2 |
| 399d578 | 26 / 2 | + (7 b) (essai seul) |
| 58857e2 | 27 / 1 | (7 b) ; hud-j2 refait passe |
| 57b3ac3 | 28 / 0 | — |

Chaque essai neuf est vu échouer seul, puis passe au commit de code qui le suit. Un cas fait exception :
- **la seconde ligne de `hud-j2`**, cassée par 4797a89, est refaite après coup en 58857e2. La forme d'avant (`['lever']`)
  est citée, et l'essai exige maintenant [Remplacer] (E4 de l'auteur) ;
- la régression de 4797a89 sur `juger-mutation` 123 (d), corrigée par 7d303a7, est au rapport.

## 2. Suite complète, vérificateurs, registres

- `nice -n 19 npm test` dans la copie propre (e470871) : **2 624 essais, 2 618 passent, 6 échouent**, 1 361 s sous
  charge. Les six sont ceux de la dette nommée :
  - 552 et 553 (coupe de tronc contournée, vraie boucle) ;
  - 680 (exploration clairsemée) ;
  - 682 et 683 (famines du tiers lointain) ;
  - 2407 (« trésor : à deux nutriments … »).

  Aucun intermittent R2.
- `nice -n 19 npm run verifier` : code 0 (« vérification : 231 fichiers, syntaxe correcte »).
- `nice -n 19 npm run verifier-ecran` : code 0. Le dédale est gagné au tic 5 760, 0 manquée.
- `node tools/verif-j3.mjs --taches` : ok, 0 violation. Deux attentes : P0-2, et « I5-carmin-b : aucune contre-épreuve
  inscrite », que cette ligne lève.
- `node tools/verif-j3.mjs --registre` : ok, 114 critères.
- Les 38 sondes `tools/sondes/mutations-*.mjs` en `--verifier` : 0 en échec.
- `node tools/sondes/mutations-i4.mjs <copie jetable> --seules=M1 --json` : M1 est prise (un motif, lentilles-acte2,
  8 essais, 1 échec).
- CI : run 50617494022 (« Vérification », tête e470871, branche j3), job 156187462051. Journal lu par `gh api
  repos/drake-calahan/plasmode/actions/jobs/156187462051/logs` : « # tests 2624 », « # pass 2618 », « # fail 6 », et les
  mêmes six échecs (552, 553, 680, 682, 683, 2407). Le run est en échec à cause de la dette, comme les runs d'avant.

## 3. Mesures de l'auteur rejouées

- **Ombre de Carmin** (`nice -n 19 node tools/sondes/carmin-ecran-l34.mjs --graines 1-5 --json`, puis `6-10`) :
  - Remplacer soumis = joués : 4, 4, 5, 4, 3 puis 5, 6, 4, 4, 4, soit 43 et 43 ;
  - manqués : `{ rendre: 1 }` à la graine 4 seulement ;
  - 0 refus « notion fermée », 0 écart de l'ombre ;
  - Retenue : 2, 2, 2, 2, 1 puis 1, 2, 2, 2, 2 ;
  - durée : 102 s et 93 s sous charge.

  **Identique au rapport.**
- **Scripté joué comme la page** (`nice -n 19 node tools/sondes/carmin-page-i5.mjs --graines 1-60`, 8 min 21 s) :
  - 60 parties, 0 gagnée : 46 `stockInsuffisant`, 10 `plusDeCellule`, 4 `plusDeCoeur` ;
  - 0 erreur ;
  - 2 raids : graine 26 (tic 3 992, pont 6 214, effet 4 172) et graine 54 (tic 4 422, pont 6 897, effet 4 602) ;
  - finies avant 7 200 : graines 11, 14, 17, 25, 29, 32, 37, 39, 41, 44, 45, 49, 51, 55.

  **Identique.**
- **Banc 1400 × 966, graine 26** (la commande du rapport, sortie dans un dossier jetable) :
  - code 0, 16 captures, 0 erreur, 0 chevauchement, fin au tic 7 200 ;
  - la finale est égale à celle du relevé versé ;
  - deux bulles tombent 20 tics plus tard (pont 880 contre 860, Citerne 2 640 contre 2 620), avec les textes datés qui
    s'ensuivent. C'est l'horloge du banc (E3 d'I5-carmin), pas le jeu ;
  - durée : 2 min 56 s.
- **Banc portrait 369 × 905** : code 0, 9 captures, 0 erreur, 0 chevauchement, fin au tic 7 200. Les 9 captures (tic,
  menace, objectif, carte) et la finale sont égales au relevé versé.
- **Stock à 0:00** : `stockCompte(monde, joueur, P)` vaut 14,37 P au tic 1 aux graines 1 et 26. La barre à 14 % dit donc
  vrai (E1). « 0 % à 0:00 » est impossible avec « le stock rapporté à 100 P ».
- **Captures regardées** (Read) :
  - **0:00 en 1400 × 966** (g26-02) : barre à 14 %, « Manque 86 P » ;
  - **raid annoncé** (g26-12) : Carmin en rouge carmin contre l'or du joueur ; « Raid · 0:17 » au panneau, « Raid dans
    18 s » à l'épingle (D3) ;
  - **0:00 en portrait** (369-g26-02) : Objectif (100 P, 60 P) et Menace côte à côte ; le Carnet mord le bord du disque
    (D5) ;
  - **raid en cours en portrait** (369-g26-07) : « Raid en cours », et « Raid dans 0 s » à l'épingle.

  Ce que l'auteur écrit de ces images est exact.

## 4. Mutations (copie jetable, une à une, `node --test --test-concurrency=1`)

Les douze mutations nommées en tête de `tests/carmin-i5b.test.mjs` (14 essais à la tête, tous passent) :

| Mutation | Essai qui échoue |
|---|---|
| A1 bulle Citerne sans « site du joueur » (m1) | (1) |
| A2 principal.js sans reglesPage (U1 recalculé dans la page) | (2) |
| A3 tic 0 sans décision (principal.js) ; A3b decideAuChargement au tic 1 | (3) ; (3) |
| A4 branche carmin du shader ôtée | (4) |
| A5 la Lampe avant l'épingle du raid | (5) |
| A6 barre lue d'OA_PROGRES | (6) |
| A7 portrait sans panneaux | (7) |
| A8 banc qui pose graine 2 | (8) |
| A9 [Remplacer] sans attente de cible | (9), (9 b) |
| A10 l'automate qui glisse au lieu du bouton | (9 b), (9 c) |
| **A11 lampeEvitee à 1 quand la moitié reste (`<` → `<=`)** | **aucun : survit (m1)** |
| A12 clé écrite sans cellule dans le disque | (10) |

Les miennes :

| Mutation | Essai qui échoue |
|---|---|
| X1 signe : `2·n1 < n0` → `2·n1 > n0` | (10) |
| X2 ordre : `bruler` avant `evitee` | aucun. Mutation équivalente : `bruler` ne fait que poser la cicatrice, les cellules ne brûlent qu'aux tics suivants (`brulerDisque`) |
| X2b ordre : `lampeZone` comptée avant le centre du gisement | (10) |
| X3 oubli d'état : `lampeZone` non remise à 0 | (10) |
| X4 signe de la barre : `manque/q` | carmin-i5 (5), carmin-i5b (6) |
| X5 oubli d'état : feuille non fermée après le Remplacer | (9) |
| X6 la campagne ne porte pas `lampeEvitee` | (10 b) |
| X7 glisser pendant l'attente non intercepté | aucun. Équivalente dans la scène de l'essai : le glisser ne soumet rien (journal vide) |
| **X8 HUD : [Remplacer] offert sans la notion appel** | **aucun (hud-j2 et carmin-i5b, 28 sur 28) : survit (m2)** |
| X9 contrôle : [Remplacer] sans la notion appel | (9) |
| X10 cibleRemplacer soumet un Appel | (9), (9 b), (9 c) |
| **X11 le disque compté au rayon 0** | **aucun : survit (m2)** |
| X12 `evitee` jamais appelée | (10) |

## 5. Lecture du diff

Le diff ne touche aucune donnée de lieu et n'ajoute aucune règle de jeu hors de 145 (h). Il ne lit pas l'état logique par
l'écran. Il n'affaiblit aucun essai, et chaque refonte cite sa forme d'avant.

- **`lampeZone`** est déclaré dans `etatMondeJ2` et neutre à 0. L'instantané le porte (`copierRacine`, comme
  `vigilanceAPorter`) ; les journaux du J2 sont inchangés (la suite les rejoue).
- **`raidAnnonce`** (7d303a7) est écrit à l'envers pour que le motif M1 de mutations-i4 reste unique. Il est couvert par
  A5.
- **Défaut M1, lampeEvitee non écrite en partie réelle.** Je l'ai mesuré avec
  `jouerScripte('lampe', { graine, suivre })` aux graines 1 à 10 :
  - les 10 parties sont gagnées (tics 4 410 à 5 020) ;
  - à la fin, `monde.etat.lieu.lampeEvitee` est absente et `etatJ2.lampeZone` ne dépasse jamais 0 ;
  - la lampe est annoncée au tic 1 799, centre (57, 80), et tombe au tic 3 599 ;
  - entre l'annonce et la chute, le joueur n'a jamais une cellule dans le disque : distance minimale au centre de 8,0 ;
    6,0 ; 6,0 ; 5,1 ; 6,0 ; 6,0 ; 6,0 ; 6,0 ; 6,0 ; 4,1 pour un rayon de 4.

  Avec la lecture C1 de l'auteur (« rien n'est écrit sans cellule dans le disque »), la porte vaut 0, et `pageJour7`
  rend « Elle est restée sous la lampe et a repoussé ailleurs. » pour un joueur qui a évité la lampe dix fois sur dix.
  Le symptôme de D3 d'I5-carmin (« la page dit toujours restée ») reste entier pour le joueur de référence. Le rapport
  ne le dit pas : C1 et D4 portent la lecture au directeur sans cette mesure.
- **E2 (C3), [Remplacer] dès la notion appel, acte I compris** : la feuille de l'épingle de l'acte I change (hud-j2
  refait). C'est un écran du J2 fermé ; le choix est bien au directeur (C3).

## 6. Défauts

- **M1 (majeur)** : `lampeEvitee` n'est jamais écrite par la logique dans une partie de La lampe du Scripté (0 sur 10),
  et la page du jour 7 dit « restée » à un joueur qui n'est jamais passé sous la lampe. Mesure au § 5.
  - Attendu : le critère « lampeEvitee écrite par la logique » mesuré sur des parties réelles et publié, avec la porte
    qui en sort.
  - Ce qui est au directeur : la lecture du cas n0 = 0. Proposition : (a) aucune cellule sous la lampe à l'annonce ni
    entrée ensuite vaut « évitée » (1) ; (b) la zone comptée sur toute la durée de l'annonce plutôt qu'à son seul tic.
  - Le prix est à mesurer : une clé écrite dans les parties du J2 peut changer leurs empreintes, ce qui est la raison du
    choix de l'auteur.
- **m1 (mineur)** : la mutation A11, nommée en tête de l'essai (« lampeEvitee à 1 quand la moitié reste »), survit.
  L'essai (10 c) prend n0 = 49 (impair) et garde 25 cellules, donc le cas 2·n1 = n0 n'est jamais joué. Attendu : un
  disque de n0 pair, la moitié exacte restée, la clé à 0.
- **m2 (mineur)** : deux mutations à moi survivent.
  - X8 : le HUD offre [Remplacer] sans la notion appel. Seul le contrôle refuse ; aucun essai ne lit la feuille sous
    `['cran']`.
  - X11 : le rayon du disque compté. L'essai (10) ne vérifie jamais n0.
- **m3 (mineur)** : le rapport, § 1.2, cite `LIGNE_REMPLACER` comme « Touche le nouvel endroit. ». Le texte est « Touche
  la nouvelle cible de l'épingle. » (`src/interface/textes/acte2.js`).

## 7. Au directeur

- Les points D1 à D8 de l'auteur sont confirmés par mes mesures :
  - D1 : 0 victoire sur 60 ;
  - D2 : 14,37 P dans la goutte ;
  - D3 : deux formats du raid sur g26-12 ; « dans 0 s » sur 369-g26-07 ;
  - D5 : le Carnet sur le disque, 369-g26-02 ;
  - D8 : 2 raids sur 60.
- M1 ci-dessus.
- I5-carmin-b ne peut pas tenir la ligne « dont une fin gagnée » de 146 tant que J3-64 manque.
