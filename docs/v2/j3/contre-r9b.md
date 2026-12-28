# Contre-épreuve du lot R9b du J3 : le raid se pare, le candidat raid réécrit, les restes de R8, R9 et A2

Je suis l'agent des contre-épreuves et je n'ai écrit aucun commit du lot R9b. J'ai suivi la méthode du § 7.1 du cahier
(partie 5 § 8.1) :

- chaque essai et chaque critère porté, rejoués ;
- l'ordre essai/code, relu dans `git log -p` et rejoué dans des copies jetables ;
- les relevés « code du lot R9 », régénérés à part ;
- les 17 mutations du lot, appliquées une à une ;
- cinq mutations à moi (un signe, un ordre, deux oublis d'état, un signe sur la scène) ;
- le diff `d8d6805..101194c`, lu ligne à ligne ;
- la CI de 101194c, relue par `gh api`.

Tout a tourné au conteneur (4 cœurs partagés), sous `nice -n 19`, avec au plus deux processus lourds à la fois. D'autres
travaux tournaient sur la machine : la charge relevée va de 2,8 à 9,5. **Tous les temps sont donc sous charge.**

Copies de travail :

- `/tmp/contre-r9b` : copie propre, à 101194c, la tête de R9b-1 ;
- copies jetables (`git worktree add --detach`), à d8d6805, 36943b4, 269579b, 6bf9886, f2ba922, c7b5fca et 303e599
  (ordre essai/code, relevés) ;
- une copie à 101194c pour les mutations.

**Verdict : tenu.** Tout ce que le rapport affirme est reproduit (lot-r9b.md, parade-raid.md, registres), y compris ce
qu'il donne pour non atteint :

- 133 (a) : 10 sur 10 et 10 sur 10 à la seule lecture « sans raid, relié » = sauvé, 0 sur 10 à la lecture stricte ;
- 133 (b) : non mesurée ;
- 134 : les décisions sont égales à celles du lot R9, mais le surcoût dépasse +0,3 ms ;
- 135 (a), (c) et (f) : faits, sauf m2 de contre-a2.md et m4 de contre-r9.md ;
- la suite : seuls les six essais de la dette échouent, au conteneur comme en CI.

Aucun défaut bloquant ni majeur. Je relève cinq mineurs (n1 à n5, § 5). Deux d'entre eux sont pour le directeur :

- n1 : l'essai de 133 (a) passe sous un Choix qui n'est pas tranché ;
- n4 : le cœur du joueur a faim dans la scène tenue.

## 1. Ordre essai/code (J3-111)

J'ai lu les 28 commits de `d8d6805..101194c` dans `git log -p`, et `git show --stat` de chacun. Chaque code vient après
son essai. Les essais rejoués dans une copie de leur commit, avant le code, échouent comme le rapport le dit :

| Copie | Essai | Résultat |
|---|---|---|
| 36943b4 (code de 1a822dd) | tests/parade-raid.test.mjs | échoue (RangeError : la parade `complete` n'existe pas) |
| 269579b (code du lot R9) | tests/raid-cout.test.mjs | les deux essais (1) et l'essai (2) passent ; (3) échoue, mais sur « cellules parcourues : undefined » (n3) |
| 6bf9886 (code de db68a92) | raid-cout (4) | échoue : « graine 1 », gain S 4 au lieu de 4,519999999999996 (la clé `gp`) |
| f2ba922 (code d'avant a01f265) | rivales-instantane « 135 » | échoue : « graine 1, instantané au tic 502 (≡ 2) : octets différents au tic 0 (octet 142180) » |
| c7b5fca (code d'avant 5b07cc5) | expert-a2 « A2 (9) » | échoue |
| 303e599 (aide absente) | rivales-instantane « m7 » | échoue |

Les essais de 135 (f) passent au code tel qu'il est (bb3924c, f45b8c6, be18a2a), comme 135 (f) le demande. Je les ai vus
échouer sous leurs mutations (§ 3).

Trois commits sont venus après la suite de e7abb33 (écart 6 du rapport) :

- **5faa212** refond un essai existant **après** le code qui l'a rompu (a01f265). C'est la liste d'exclusion de « scène de
  tous les champs », étendue de deux champs, avec sa forme d'avant citée, sur le modèle de iota et tPhage. Le cas est
  celui de m4 de contre-r9.md (n5).
- **e3f325c** (code) répond à un essai qui existait déjà, « tri déterministe ».
- **72c5d01** corrige un outil.

## 2. Critères portés

### 2.1 133 (a), la scène tenue et la table

J'ai rejoué les quatre tables de parade-raid.md. Chacune est **identique ligne à ligne** au bloc publié :

| Table | Commande | Temps (sous charge) |
|---|---|---|
| base « front » | `nice -n 19 node tools/parade-raid.mjs --table` | 48 s |
| base littérale | `--litterale --table` | 42 s |
| tenue « front » | `--tenue --table` | 56 s |
| tenue littérale | `--tenue --litterale --table` | 64 s |

Ce que montre la scène tenue :

- **Sans parade**, le pont tombe 10 fois sur 10. Ma sonde (`raid-gis.mjs`, scratchpad) le confirme :
  - t_A = 602 et raidFini = 1022 à chaque graine ;
  - le gisement est (2) est délié, l'ouest (1) reste relié ;
  - les gisements visés à t_A sont [1, 2] aux 10 graines (§ 5, n4).
- **Avec `complete` ou `secondChemin`**, l'issue est « sans raid, relié » 10 fois sur 10. Avec contrePoussee,
  contreMorsure, deux ou cuirasseMorsure, le pont tombe 10 fois sur 10.
- **Lecture stricte** (un raid lancé, puis repoussé) : 0 sur 10. Aucun raid n'est annoncé face à `complete`.
- La ligne `complete` égale `secondChemin` dans les deux lectures. Les temps « à l'annonce » et « au raid » de la parade
  ne sont jamais éprouvés, comme parade-raid.md le dit.

J'ai rejoué la sonde : `nice -n 19 node tools/sondes/raid-tenue-r9b.mjs --graines 1-10 --tenue --json`, 14 s.

| Mesure | Sans parade | Avec `complete` |
|---|---|---|
| U du raid | de 310,74 à 333,85 | de −24,70 à −21,44 |
| Meilleur autre candidat | de 32,62 à 38,93 | de 32,62 à 38,93 |
| Cellules sous sFaim au tic 200 | 0 | 0 |
| Cellules au tic 600, rapportées au tic 0 | 1,00 | 1,00 |

À la graine 1, je retrouve exactement 322,33, −21,44 et 33,95. Le relevé du rapport « −21,4 à −24,7 contre environ 310
à 334 » venait du scratchpad. Il est reproduit par la sonde du dépôt.

### 2.2 134, l'égalité et le coût

**Relevés.** J'ai régénéré `tests/donnees/decisions-raid-r9b.json` et `sorties-raid-r9b.json` au code du lot R9 :

- copie d8d6805 ;
- les aides `decisionsCarmin` et `sortiesRaid` de tests/aides/raid-cout.mjs, copiées là ;
- mon script `releve.mjs` (scratchpad).

Les deux sont **identiques** aux fichiers commis (7 s et 15 s). Ni recopiés, ni inventés. Les essais (1) à (5) passent
à 101194c, dans la suite complète.

**Lecture du code** (carmin.js : preparerCotes, salie, atteinteSansPont, coteIsole) :

- même voisinage (8 voisines du joueur, pas ouverts) ;
- mêmes cœurs de départ ;
- même ordre des gisements (les places dans la liste, rangées) ;
- le −1 du lot R9 devient 0, et candidatRaid écarte l'un comme l'autre.

Une cellule « propre » a un chemin d'arbre qui évite l'anneau ôté. Toute composante qui touche un cœur non ôté en porte
donc une. Je n'y vois pas de faute.

**Coût.** `nice -n 19 node tools/perf.mjs --rivales --raid --front`, trois relevés, puis `--rivales --front`, à 101194c,
de 05:36 à 05:38 UTC, charge de 5,8 à 6,3 :

| Relevé | Carmin, moyenne (ms) | Surcoût |
|---|---|---|
| raid + Front 1 | 1,810 | +0,538 |
| raid + Front 2 | 1,794 | +0,522 |
| raid + Front 3 | 1,926 | +0,653 |
| Front seul | 1,273 | — |

La cible de +0,3 ms n'est pas tenue, comme le rapport le dit. Ses deux séries donnaient +0,42 à +0,55 ms sous une
charge plus basse.

Au code du lot R9 (copie d8d6805), un relevé `--raid --front` donne Carmin à 5,912 ms (charge 6,2 → 5,6). C'est le
+4,6 ms environ que le rapport attribue au lot R9. Tout est voie 4, sans verdict.

### 2.3 135 (a), (c) et (f)

- **(a)** contact.js déclare les deux champs `travailGarde`. L'essai « J3-38 (c), décision 135 (a) » passe à 101194c et
  échoue avant le code (§ 1). La mutation G1 est prise (§ 3).
- **(c)** `nice -n 19 node tools/sondes/mort-azur-r9b.mjs --json`, 3,3 s. Tout est reproduit :
  - morts aux tics 2 267 (graine 2) et 2 087 (graine 6) ;
  - colonie à 2 au tic 0, puis vide de 100 jusqu'à la mort ;
  - trésor du cœur à [0, 0] à chaque relevé ;
  - matière S de 50,4, puis 40,3, 25,3, 15,7, 8,7 et 1,3, sans un seul relevé en hausse ;
  - P de 14,4 à 0,14 ;
  - contact 0 ;
  - dernier événement `coeurPerdu`, cellules 6822 et 6415.
- **(f)** Les mutations du lot sont prises (§ 3). m2 de contre-a2.md et m4 de contre-r9.md restent ouverts, comme le
  rapport le dit.

### 2.4 « Seuls les six de la dette échouent »

Le rapport ne l'avait pas montré, faute d'une suite rejouée après les trois corrections. Je l'ai fait :

- `nice -n 19 npm test -- --test-concurrency=2` à 101194c : `# tests 2323`, `# pass 2317`, `# fail 6`. Ce sont les six de
  la dette : 450, 451, 570, 572, 573 et 2156 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »).
  Aucun intermittent R2. 1 313 s murales (21 min 53 s), sous charge.
- CI : la poussée de 101194c a lancé deux runs (événements push et pull_request), sans run demandé par l'auteur. Je les
  ai relus par `gh api repos/drake-calahan/plasmode/actions/runs/49467697516/jobs` et `…/49467704962/jobs`, puis
  `actions/jobs/152280061254/logs` et `…/152280084166/logs`. Les deux donnent 2323 / 2317 / 6, avec les mêmes six.
- `npm run verifier` : code 0, 227 fichiers, syntaxe correcte.
- `node tools/verif-j3.mjs --registre --cahier` : ok, 114 critères (passe 21, a faire 57, en cours 34, echoue 2).

## 3. Mutations

### 3.1 Celles du lot

`nice -n 19 node tools/sondes/mutations-r9b.mjs /tmp/contre-r9b-mut --json`, 190 s, sous charge : **17 sur 17 prises**,
avec les nombres d'échecs du rapport :

| Mutation | Échecs |
|---|---|
| B1 | 3 sur 6 |
| B2 | 3 sur 6 |
| B3 | 1 sur 6 |
| B4 | 3 sur 6 |
| B5 | 1 sur 6 |
| G1 | 1 sur 1 |
| F1 à F4 | 1 sur 4 chacune |
| D3, D7 | 1 sur 2 chacune |
| P1 | 1 sur 1 |
| S1, O1, E1, E2 | 1 sur 1 chacune |

Aucune n'est invalide. La copie était rendue propre ensuite (`git status` vide).

Cela couvre les mutations que nomment 135 (f) et contre-r8.md, contre-r9.md et contre-a2.md : E1, E2, E4 et S2 de R8 ;
S1, O1, E1 et E2 de R9 § 3.2 ; D3 et D7.

### 3.2 Les miennes

Script `mes-mutations.mjs` (scratchpad), une mutation à la fois dans la copie, le texte rendu ensuite :

| Id | Mutation | Essais | Résultat |
|---|---|---|---|
| C1 | signe : le tas de `rangerEntiers` inversé (`t[c] >= x`) | raid-cout | prise, 4 sur 6 |
| C2 | ordre : les cellules hors de l'arbre ajoutées **après** le rangement des salies | raid-cout | prise, 1 sur 6 (essai (5) seul) |
| C3 | oubli d'état : `taille[j]` non remise à 1 pour un enfant (tailles laissées par l'appel d'avant) | raid-cout | prise, 4 sur 6 (dont une TypeError dans un essai) |
| C5 | oubli d'état : le numéro d'anneau `m` figé à 1 (statuts d'un Pont repris au suivant) | raid-cout | prise, 4 sur 6 |
| C4 | signe : `sceneRaid({ tenu })` pose l'empreinte vers les cellules qui ne sont **pas** au joueur | parade-raid | prise, 1 sur 1 |

Cinq sur cinq sont prises. C2 n'est prise que par l'essai (5), celui qu'a fait écrire B3.

## 4. Lecture du diff (d8d6805..101194c, 29 fichiers, +1 760 / −85)

**Données de lieu.** Aucune n'est changée. `src/logique/lieux/` n'est pas touché.

**Code de jeu.** Il est touché à quatre endroits :

- **carmin.js** : le côté isolé réécrit (§ 2.2) et le tri par tas `rangerEntiers`, sans allocation.
- **contact.js** : deux appels `travailGarde`. Le commentaire cite l'ancienne forme.
- **scenes.js** : `PARADES_RAID` gagne `complete`, et `sceneRaid` l'option `tenu`.
  - L'option `tenu` pose `empreinte[4i + k] = 1` pour k de 0 à 3, voisine `voisin[2k]`. C'est l'indexation de `arete()`
    pour les directions paires, et chaque arête interne est posée une fois.
  - L'en-tête est corrigé (m5) : gisements de 100 S par case, rayon 3 pour le joueur et 2 pour Carmin, ce que le code
    pose.
  - Ce sont des données de scène d'essai (Choix R9b-1), non de lieu.
- **expert.js** : Pacte et Fusionner sont passés avant la garde des deux cœurs, et Fusionner lit `valeursDe(monde, J,
  hj)` sous `hj >= 0`. L'ancienne forme est citée.

**Règle neuve.** Aucune dans le code de jeu. La seule lecture non tranchée est le Choix R9b-2 (« sans raid, relié » =
sauvé), dans `tools/parade-raid.mjs` et `tests/parade-raid.test.mjs`. Elle est déclarée au directeur (n1).

**État logique.** Aucune lecture de l'état logique par l'écran. Les aides de test lisent le monde directement, comme
avant.

**Essais.** Aucun essai n'est retiré ni sauté. Trois fichiers existants sont touchés :

- `tests/aides/raid.mjs` : `complete` est ajouté aux parts de parade ;
- `tests/aides/trois-souches.mjs` : le libellé est corrigé (m7) ;
- `tests/etat.test.mjs` : la liste d'exclusion est étendue, avec sa forme d'avant citée (n5).

**Commits.** Les 28 messages commencent par « v2 : » et finissent par les deux lignes demandées. Aucun nom de personne ni
d'appareil n'apparaît.

**Registres.** taches.md porte la ligne R9b-1. criteres.json et criteres.md portent J3-23, J3-34 et J3-38. J3-34 reste
« echoue » jusqu'à la décision du directeur, ce qui est juste. budget.md porte la ligne R9b mesurée.

## 5. Défauts

Aucun n'est bloquant ni majeur.

- **n1** (`tests/parade-raid.test.mjs`) — l'essai de 133 (a) passe sous un Choix non tranché.
  - *Constat.* L'essai « J3-34 (b), décision 133 (a) … la parade écrite complète le sauve (≥ 8 sur 10) » passe dans
    `npm test` uniquement par le Choix R9b-2 : une partie sans raid, reliée, compte comme sauvée. Son en-tête ne dit pas
    que c'est un Choix au directeur. Pourtant J3-34 reste « echoue » au registre.
  - *Contre-argument.* Le cahier compte ailleurs une graine sans raid comme un échec : J3-35, « Une graine sans raid
    compte comme échec dans les deux bras. **Choix** ; raison : un lieu où Carmin ne raide pas n'apprend pas la parade ».
    Le rapport ne cite pas cette règle voisine.
  - *Attendu.* Le titre ou l'en-tête de l'essai nomme le Choix R9b-2 en attente. Si le directeur retient la lecture
    stricte, l'essai est refondu, forme d'avant citée.
- **n2** (`tests/parade-raid.test.mjs`, en-tête) — un commentaire contredit la sonde.
  - *Constat.* L'en-tête dit « le second chemin ôte le Pont du squelette du joueur : plus rien à viser ». Or la sonde
    rend un candidat raid avec la parade complète, U de −24,70 à −21,44 aux 10 graines, et parade-raid.md dit « le
    candidat raid existe toujours ».
  - *Attendu.* Le commentaire conforme à la sonde.
- **n3** (lot-r9b.md § 1.2, taches.md) — la cause d'un échec est mal rapportée.
  - *Constat.* Le rapport dit que l'essai 134 (3) est « vu en échec au code du lot R9 : plus de 25 000 cellules
    parcourues ». À 269579b, il échoue sur « cellules parcourues : undefined » : le code du lot R9 n'a pas de compteur.
    Le « plus de 200 000 » de l'en-tête est une estimation, non une mesure.
  - *Attendu.* Le libellé : « échoue, compteur absent au code du lot R9 ».
- **n4** (scène tenue ; lot-r9b.md § 1.3, § 6 point 1) — le cœur du joueur a faim avant t_A.
  - *Constat.* Le rapport dit « Le joueur ne s'affamait pas », sur le seul critère des cellules sous sFaim, et c'est
    exact pour elles. Mais ma sonde (`faim-tenue.mjs`, scratchpad, graines 1 à 10, aucune et complete) relève autre
    chose : le cœur du joueur publie `coeurAffame` au tic 179, fait 8 pas de migration de faim et finit en (20, 18), sa
    faim à 10 au tic 602. Cela vaut aux 20 parties.
  - *Conséquence.* C'est ce qui le pose dans l'anneau du Pont. Le côté isolé compte alors tout le corps, et les
    gisements visés à t_A sont [1, 2] aux 10 graines. L'U du raid sans parade (310 à 334) inclut donc le gisement
    ouest, que le raid ne prend pas : l'ouest reste relié aux 10 graines. La chute sans parade est bien réelle (le
    gisement est délié).
  - *Attendu.* Le directeur juge si une scène où le cœur a faim dès le tic 179 répond à « le joueur ne s'affame pas
    avant t_A » (décision 133 a). Le sens de lot-r9.md était la perte de tissu, et la scène tenue la supprime.
- **n5** (`tests/etat.test.mjs`, 5faa212) — une refonte d'essai vient après son code.
  - *Constat.* La refonte est venue après le code qui l'a rompue (a01f265). Elle est déclarée (écart 6) et cite sa forme
    d'avant. C'est le même cas que m4 de contre-r9.md.
  - *Attendu.* L'exception du directeur, avec celle de m4.

## 6. Au directeur

1. **133 (a)** : adopter ou non le Choix R9b-2. Toutes les mesures sont reproduites : 10 sur 10 et 10 sur 10 avec lui,
   0 sur 10 sans lui. La règle voisine de J3-35 (une graine sans raid compte comme échec) et n4 (le cœur affamé dès le
   tic 179) pèsent sur ce choix. Dans tous les cas, seul le second chemin pare. La contre-Poussée et la contre-Morsure
   ne sont jamais éprouvées.
2. **134** : la cible n'est pas tenue. J'ai mesuré +0,52 à +0,65 ms sous charge 6, et le rapport +0,42 à +0,55. Le
   rapport propose d'accepter (b) ou de faire un lot incrémental (c).
3. **135 (c)** : la description est reproduite. La question « pourquoi le gisement atteint ne crédite pas le trésor »
   reste ouverte.
4. **Exceptions** : m4 de contre-r9.md et n5 (5faa212).
5. **Restes** : 135 (b) et m2 de contre-a2.md restent à faire.
