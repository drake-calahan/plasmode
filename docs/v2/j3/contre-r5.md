# Contre-épreuve de la tâche R5 du J3 (R5-1)

**Tâche éprouvée.** Le lot R5 (rang 17 du § 7.1 ; décisions 101 e, 102 e, 102 h, 104 i et mineurs m1 à m3 de 110 ;
ordre de la décision 114) : J3-24 Front commun, J3-25 rivale contre rivale, J3-26 retour des rivales. Rapport de
l'auteur : `docs/v2/j3/lot-r5.md`. Commits (`git log --oneline 393609b..052b0ff`), dans l'ordre : 69a3e11 (essais),
1fccebe (essai), 5346f96 (code), d1254ba, b9a4e14, fcf6230, a5be32f (essais), 641498b, a5e94bd (code), 816f072, 906e49a
(fumées), 943d316 (outils), 1f3b087 (essais contre F11 et Q2), bc43693 (essai refondu), 052b0ff (rapport et registres).
Les quinze titres commencent par « v2 : » et les quinze messages finissent par les deux lignes demandées (comparaison
des deux dernières lignes de chaque message : 15 sur 15) ; aucun autre identifiant de modèle dans les messages ni dans
le diff.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de R5.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-r5, à 052b0ff : la copie propre (npm test, verifier, registres, sonde de jeu, ma reprise) ;
- /tmp/contre-r5-jet : la copie jetable de l'ordre essai/code (commit par commit), puis, à 052b0ff, de mes mutations et
  de `tools/sondes/mutations-r5.mjs` (`git status --short` vide après chacune).

Mes sondes restent au bloc-notes de la session, dossier `contre-r5/` : `ordre.sh` (les essais nommés à un commit),
`muter.mjs` (une mutation, ses essais, restauration), `mes-mutations.mjs` (F1 et mes quatre mutations),
`reprise-fc.mjs` (instantané et restauration sous le Front commun actif) et les relevés `mut-r5.jsonl`,
`mes-mutations.jsonl`, `fc-r5.jsonl`. Toute durée est prise au conteneur, **sous charge** (4 cœurs partagés,
`nice -n 19`, au plus 2 processus lourds à la fois).

## 1. Ordre essai puis code

Rejoué dans la copie jetable, chaque commit extrait à son tour (`ordre.sh`, `node --test --test-concurrency=2`) :

| Commit | Essais | Résultat | Au code qui suit |
|---|---|---|---|
| 69a3e11 (essais) | rivales-entre-elles, branchements, estimateurs, sauvegarde-j2, jumelle | 13 échecs sur 59 (« org.etatJ2.prise is not iterable », « prise d'Azur à l'indice du joueur undefined ») | 5346f96 : 0 sur 59 |
| 1fccebe (essai) | rivale, motif « J3-23 (a) » et « 102 (h) » | 2 échecs sur 8 (« Cannot create property '1' on number '0' » ; « actions … sur une autre rivale : {} ») | 5346f96 : 0 sur 8 |
| d1254ba (essais) | front-commun, trame-format, trame-j2 | 3 échecs sur 21 (module absent, codes d'événements) | 641498b : 0 sur 26 |
| b9a4e14 (essai) | rivale, mêmes motifs | 2 échecs sur 8 (J3-23 (a) et sa passe 102 h) | 641498b : 0 sur 8 |
| fcf6230 (essais) | lichen, motif « 104 i » et « 110 m » | 1 échec sur 3 (« lichen.etatJ2.apporte is not iterable ») ; m1 et m2 passent dès leur commit (essais contre des mutations, sur du code d'avant) | 641498b : encore 1 ; a5e94bd : 0 sur 3 |
| a5be32f (essais) | campagne-rivales, rivales-entre-elles | 2 échecs sur 12 (J3-26 (3) « expected: 1, actual: 0 » ; empreinte du J2) | 641498b : encore 2 ; a5e94bd : 0 sur 12 |

Chaque essai précède son code, sauf `tests/tissu-types.test.mjs` (J3-18, 70 e), refondu en bc43693 après le code
5346f96 : l'auteur le déclare (lot-r5.md § 4, écart 9). C'est le mineur m4 (§ 7).

## 2. Suite, vérificateur, registres

- `nice -n 19 npm test` à 052b0ff : **2 139 essais, 2 133 passent, 6 échecs**, 15 min 31 s sous charge (46 min 37 s de
  processeur utilisateur, 1 min 54 s système). Les six sont la dette nommée : 431 coupe de tronc contournée, 432 vraie
  boucle, 545 exploration clairsemée, 547 et 548 famines du tiers lointain, 2012 « trésor : à deux nutriments … base de
  non-régression prise à 05807ab ». Aucun échec d'allocation R2. Le septième échec du relevé de l'auteur (tissu-types,
  sur 1f3b087) a disparu, comme il le dit.
- GitHub Actions, workflow « Vérification » déclenché par la poussée de 052b0ff (runs 49219712006, push, et
  49219715280, pull_request ; journaux relus par `gh api …/actions/jobs/<id>/logs`, jobs 151418300219 et 151418378134) :
  les deux journaux portent « # tests 2139 », « # pass 2133 », « # fail 6 », et les six mêmes `not ok` (431, 432, 545,
  547, 548, 2012). Ce sont les runs de vérification de toute poussée sur `j3`, pas des batteries : la ligne R5 de
  budget.md (« aucun run ») ne les compte pas, comme les lots d'avant.
- `nice -n 19 npm run verifier` : « vérification : 223 fichiers, syntaxe correcte », code 0.
- `node tools/verif-j3.mjs --taches` : ok, aucune violation ; attente « R5-1 : aucune contre-épreuve inscrite » (levée par
  la ligne de ce rapport). `node tools/verif-j3.mjs --registre --cahier <cahier du J3>` : ok, 114 critères (passe 16, à
  faire 67, en cours 30, échoue 1).

## 3. Critères portés

| Critère | Verdict | Constat |
|---|---|---|
| J3-24 Front commun | tenu | tests/front-commun.test.mjs, 7 sur 7 dans la suite. Les cinq points du cahier y sont : entrée à 234/334, 229/429 et 246/546 cellules, sortie à 185/285, 187/387 et 199/499 (je recompte les parts : 0,7006, 0,5338, 0,4505 ; 0,6491, 0,4832, 0,3988) ; × 2 et × 0,25 à 1e-12 ; seuil − 0,10 du tic 1 000 au tic 9 999 puis revenu ; Humeur de −10 à +10 sans effet ; événement 48 une fois à l'entrée, une fois à la sortie. F1 (« × 0,25 ôté », partie 2 § 6.1) prise (§ 4). |
| J3-25 Rivale contre rivale | tenu | tests/rivales-entre-elles.test.mjs, 9 sur 9. Points 1 à 4 du cahier présents ; le code d'adversaires, de Morsure et de sort vient de R1, R5 y ajoute la prise par paire (ordre § 1). |
| J3-26 Retour des rivales | tenu | tests/campagne-rivales.test.mjs, 4 sur 4 ; seul le cas (3) (contre-allèle) échouait avant a5e94bd, les cas 1, 2 et 4 tenaient depuis L1, comme l'auteur le dit (§ 1). |
| 101 (e) prise par paire | tenu | Float64 × 5 à l'indice de qui prend (contact et coupe), Rancune et g_R du sort par paire, état creux en version 5 et version 4 relue à l'indice du joueur (essai de sauvegarde-j2). Ma mutation X4 (paire inversée) prise. |
| 102 (h) scène de J3-23 (a) | tenu | scène posée par `marquerRivale` (`periodeCarmin` 30 exigé), forme d'avant citée, passe sur les graines 1 à 4 qui exige à chaque graine des candidats sur une autre rivale (la lettre de 102 h). |
| 104 (i) ligne « apporté » | tenu | `etatJ2.apporte` au Revenu du bilan ; essai vu en échec à fcf6230 et à 641498b, passe à a5e94bd ; A1, A2 prises. |
| 110 m1, m2, m3 | tenu | m1 et m2 prises par M5 et M4 ; m3 : le commentaire cite « 3 7 8 6 5 10 9 7 2 9 », que je retrouve mot pour mot dans contre-r34b.md (l. 135). |
| 102 (e) Retenue dynamique d'Azur | non vérifiable (non faite, déclarée) | voir § 7, m1. |

## 4. Mutations

Toutes dans la copie jetable à 052b0ff, une à la fois, le fichier rendu à son texte après chacune.

**De l'auteur.** `nice -n 19 node tools/sondes/mutations-r5.mjs /tmp/contre-r5-jet --json` (`--verifier` d'abord : 23
motifs trouvés une fois chacun) : **23 sur 23 prises**, 4 min 47 s sous charge. F1 à F7, F9 à F11 : 1 échec sur 7
chacune ; F8 : 2 ; Q1 : 1 sur 9 ; Q2 : 1 sur 63 ; Q3, Q4 : 2 sur 9 ; Q5 : 1 sur 13 ; M4, M5, A1, A2 : 1 sur 20 ; E1 : 1
sur 9 ; C1, C2 : 1 sur 4. Mêmes comptes que lot-r5.md § 5.1.

**Nommée par le cahier** (partie 2 § 6.1, « R5 : × 0,25 ôté »), appliquée par ma propre sonde (`mes-mutations.mjs`) :
`FACTEURS_FRONT.rivale` remplacé par 1 → 1 échec sur 7, « J3-24 (2) : actif, U d'un candidat qui vise le joueur × 2, U
d'un candidat qui vise une autre rivale × 0,25 ».

**À moi** (10,6 s en tout) :

| Mutation | Genre | Essais | Tombés |
|---|---|---|---|
| X1 : le Pacte rompu **relève** le seuil de 0,10 (`- (…)` devenu `+ (…)` dans `seuilFrontCommun`) | signe | front-commun | 1 sur 7 : « J3-24 (3) » |
| X2 : les facteurs du Front commun appliqués **avant** la boucle `estimerCandidat` / `utiliteDans` (donc écrasés) | ordre | front-commun | 1 sur 7 : « J3-24 (2) » |
| X3 : `part` et `seuil` écrits **seulement** quand l'état change (oubli de l'état tenu à chaque calcul) | oubli d'état | front-commun | 3 sur 7 : « J3-24 (1) et (5) », « J3-24 (1) : n compte… », « J3-24 (3) » |
| X4 : la prise du contact inscrite chez l'attaquante, à l'indice de la victime (paire inversée) | ordre de la paire | rivales-entre-elles, branchements | 2 sur 28 : « décision 45 : contact… », « J3-25 (2) et décision 101 (e) : au contact… » |

Aucune ne survit.

## 5. Sonde de jeu rejouée, et une reprise

- `nice -n 19 node tools/sondes/front-commun-r5.mjs --graines 1-10 --tics 6000 --json` : 1 min 56 s sous charge. Le
  bilan est celui de l'auteur, chiffre pour chiffre : entré dans 10 graines sur 10, une entrée par graine, aucune
  sortie ; premières entrées aux tics 1 559, 1 499, 1 739, 1 859, 2 639, 2 039, 1 199, 2 399, 2 159, 1 979 ; 7 227
  décisions sur 11 002 sous lui ; actions sur une autre rivale 5 avec, 68 sans (Morsures 1 contre 47) ; **0 action sur
  le joueur avec et sans** ; parties identiques avec et sans aux graines 2, 4, 5, 6, 8 et 9 (6 sur 10) ; parts et seuils
  de fin et cellules des trois souches identiques à la table de lot-r5.md § 5.2.
- `reprise-fc.mjs` (à moi) : la scène à trois souches jouée 2 400 tics (Front commun actif, part 0,645 à la graine 1,
  0,591 à la graine 7), instantané JSON, restauration dans une scène neuve : même état du Front commun, même empreinte,
  et encore la même 600 tics plus loin, aux graines 1 et 7. L'état `monde.etatJ2.frontCommun` est porté par l'instantané
  (partie 2 § 5.2, « toutes ces entrées sont portées par l'instantané »).

## 6. Lecture du diff

Lu ligne à ligne (`git diff 393609b..052b0ff`, 37 fichiers).

- **Essais refondus** : branchements, contact, estimateurs, jumelle, lichen, rivale, sauvegarde-j2, trame-format,
  trame-j2, tissu-types. Chaque refonte passe la prise d'un nombre à l'indice du joueur (`prise[1]`) ou relève une
  version ou un compte d'événements, et cite sa forme d'avant dans un commentaire. Aucune n'ôte d'assertion, sauf
  J3-23 (a) à la graine 1 (m5, § 7).
- **Aucune donnée de lieu changée** (aucun fichier de `src/logique/lieux/`) ; **aucune lecture de l'écran** (aucun
  fichier de `src/interface/` touché) ; aucune dépendance.
- **Règles** : le Front commun suit la partie 2 § 2.6 (seuil 1/n + 0,20, −0,10 sous Pacte rompu, sortie sous
  seuil − 0,05, calcul en fin de pouls, effet sur U, événement 48 aux codes de § 5.6). `pacteRompu {fin}` et
  `frontCommun {actif, part, seuil}` sont à l'état déclaré du § 5.2. Les Choix du lot (Pactes rompus non cumulés, seuil de
  sortie au seuil du moment, acte II seulement, contre-allèle exprimé au chargement, `priseEmpreinte`) sont tous écrits
  au rapport et portés au directeur (§ 4 et § 6 de lot-r5.md), sauf un (m3).
- **Relevés** : les chiffres de lot-r5.md § 2, § 5.1, § 5.2 et § 7 que j'ai rejoués sont reproduits (suite à 052b0ff,
  mutations, sonde, registres). Le chiffre « Front commun actif 444 décisions sur 1 200 » (§ 5.3, aide `jouer`) compte
  les tics de décision, la sonde compte les décisions des deux rivales : 888 = 2 × 444, cohérent.

## 7. Défauts

Aucun défaut bloquant ni majeur. Mineurs :

- **m1. 102 (e) n'est pas faite** (« la règle dynamique d'Azur va à R5 », redite par 107, 111 et 114). L'auteur ne l'a
  pas codée : la règle lit une satisfaction en P d'organisme que rien ne définit, et 102 (d) confie cette définition à
  R6, qui doit la proposer et s'arrêter. C'est conforme au § 6.2 (rien ne s'invente), et c'est déclaré. Mais la
  proposition au directeur vient sans mesure. J'ajoute deux faits : la scène à trois souches où la sonde de l'auteur fait
  jouer Azur à l'acte II est à un nutriment (`sceneDuelMiroir`, `creerMonde({ …, nutriments: 1 })`), donc sans P ; et le
  seul lieu livré de l'acte II, `dedale.json`, n'a aucune rivale (relu dans `src/logique/lieux/*.json`). La règle ne
  pourra se mesurer en partie qu'au premier lieu qui porte Azur et du P (L'étau, L7).
- **m2. Champ 39 non écrit.** Le contrat (partie 2 § 5.1, ligne trame : « R1 à R9 | champs 39 et 40 ») et lot-r1.md
  (« réservé aux lots R5 et suivants ») le laissaient attendre ici pour les colonnes Front commun, seuil et part. C'est
  déclaré et porté au directeur. L'état est dans `monde.etatJ2.frontCommun` et l'événement 48 le publie.
- **m3. Le facteur ne s'applique qu'aux Morsures et aux coupes étrangères.** Le § 2.6 dit « tout candidat qui vise le
  joueur ». La lecture est défendable : le sort ne passe pas par U, une Poussée vise une intention de la rivale et un
  Appel un gisement. L'essai ajouté en 1f3b087 la fixe. Mais elle n'est pas écrite comme un Choix au directeur : seuls
  § 1.3 et l'écart 8 en parlent.
- **m4. Essai après son code** : tissu-types (J3-18, 70 e), refondu en bc43693, après 5346f96. C'est déclaré (écart 9),
  et c'est une conséquence mécanique de la version 5 (forme d'avant citée, titre gardé). Je propose de l'excuser comme
  69 (f) et 105 (g).
- **m5. J3-23 (a) à la graine 1 n'exige plus d'action sur une autre rivale** : l'essai exige maintenant que le Front
  commun entre. La forme d'avant est citée et la raison est mesurée (0 action sur 15 avec, 15 sans, à la graine 1, que
  je retrouve). La passe des graines 1 à 4 garde la lettre de 102 (h) : des candidats à chaque graine. Mais le combat
  entre rivales en partie n'est plus éprouvé que par « au moins une action en tout » sur quatre graines. La sonde rejouée (§ 5) en
  compte 3, aux graines 3 (1) et 4 (2, dont 1 Morsure). Le point est porté au directeur (§ 6.4 de lot-r5.md). La sonde rejouée montre aussi que le × 2 sur le joueur ne
  joue dans aucune des 20 parties : il n'est éprouvé que par l'essai fabriqué.

## 8. Verdict

**Tenu.** J3-24, J3-25 et J3-26 sont reproduits, de même que 101 (e), 102 (h), 104 (i) et 110 m1 à m3. L'ordre essai puis
code tient, à m4 près (déclaré). Les 23 mutations de l'auteur, F1 (nommée par le cahier) et mes quatre (signe, ordre,
oubli d'état, ordre de la paire) font chacune tomber un essai. La suite n'échoue que sur la dette nommée, au conteneur
comme en CI. La sonde de jeu est rejouée à l'identique. Au directeur : m1 (102 e, avec le fait que la scène n'a pas de
P), m2, m3, m5, et l'excuse de m4.

Durées, toutes sous charge : suite 15 min 31 s (0,81 heure-cœur de processeur), mutations de l'auteur 4 min 47 s, mes
mutations 11 s, sonde 1 min 56 s ; l'ordre essai/code n'a pas été chronométré. Aucune poussée vers `essais/**` ni `batteries/**`,
aucun run lancé par moi.
