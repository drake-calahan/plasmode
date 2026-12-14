# Lot R5 du J3 : Front commun, rivale contre rivale, retour des rivales (§ 7.1, rang 17)

Partie 2 du cahier (§ 2.6, § 2.7, § 3.7), avec les décisions 101 (e), 102 (e) et (h), 104 (i) et les mineurs m1 à m3 de
la décision 110. Travail sur `j3`, au conteneur (4 cœurs partagés), tout calcul long sous `nice -n 19` ; tous les temps
sont **sous charge**. Aucune poussée vers `essais/**` ni `batteries/**`, aucun run de CI (budget.md, ligne R5).

État des critères : **J3-24, J3-25 et J3-26 passent** (criteres.json, criteres.md). Non fait : 102 (e), la Retenue
dynamique d'Azur (§ 3, Choix au directeur) ; le champ 39 de la trame (§ 3).

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 393609b, la contre-épreuve de la tâche 3 de L2)

| Commit | Genre | Contenu |
|---|---|---|
| 69a3e11 | essais d'abord | prise par paire (101 e) et J3-25 : `tests/rivales-entre-elles.test.mjs` (neuf) ; essais refondus de branchements, contact, estimateurs, jumelle, lichen, rivale, sauvegarde-j2 (formes d'avant citées dans chaque commentaire) ; état creux en version 5 ; ligne R5 de budget.md (projection écrite avant toute mesure) |
| 1fccebe | essai d'abord | 102 (h) : la scène de J3-23 (a) posée par `marquerRivale` (vraie Carmin, pouls de 30 tics), assertion refondue (forme d'avant citée), passe sur les graines 1 à 4 ; vue en échec sur l'aide d'avant : « graine 1 : Carmin à 30 tics » |
| 5346f96 | code | prise par paire : `etatJ2.prise` Float64 × 5 indexé par l'organisme qui prend (corps.js), contact.js, coupe.js, Rancune (estimateurs.js, `prise[q]`), g_R du sort (rivale.js `sortDuCoeur`), état creux `VERSION_CREUX` 5 (la version 4 se relit à l'indice du joueur) |
| d1254ba | essais d'abord | J3-24 : `tests/front-commun.test.mjs` (neuf) ; trame-format et trame-j2 refondus pour `frontCommun` 48 (formes d'avant citées) ; vus en échec : module absent, `EVENEMENTS` sans frontCommun (3 échecs sur 21) |
| b9a4e14 | essai d'abord | J3-23 (a) refondu pour le Front commun (§ 4.4) ; l'aide `tests/aides/trois-souches.mjs` relève le Front commun ; vu en échec avant le code : « Cannot read properties of undefined (reading 'actif') » (2 sur 2) |
| fcf6230 | essais d'abord | 104 (i) (vu en échec : TypeError, 0 sur 1), 110 m1 et m2 (prises de mutations, § 1.6), m3 (commentaire) |
| a5be32f | essais d'abord | J3-26 : `tests/campagne-rivales.test.mjs` (neuf, quatre cas) et l'empreinte du J2 sous la prise par paire ; vus en échec : J3-26 (3) « attendu 1, obtenu 0 » ; empreinte 852387726 contre 1338811898 ; arène J2-38 contact graine 3, 341740119 contre 1937361445. Les cas 1, 2 et 4 de J3-26 tenaient déjà (lot L1) |
| 641498b | code | J3-24 : `src/logique/rivales/front-commun.js` (neuf), corps.js (`frontCommun`, `pacteRompu`), humeur.js (calcul en fin de pouls, acte II), rivale.js (facteurs dans `calculerCandidats`), trame-format.js et trame.js (événement 48) |
| a5e94bd | code | J3-26 (option `contres` de `creerCampagne` et `creerPartie`, contre-allèle posé puis exprimé au chargement d'une rivale), 104 (i) (`etatJ2.apporte`, sucre au Revenu du bilan), empreinte du J2 gardée (`priseEmpreinte`, monde.js) |
| 816f072, 906e49a | essais d'abord | fumées de `mutations-r5.mjs` et `front-commun-r5.mjs` dans `tests/outils-diagnostic.test.mjs` ; vues en échec (scripts absents ; puis E1, C1, C2 attendues et absentes) |
| 943d316 | outils | `tools/sondes/mutations-r5.mjs` (F1 à F11, Q1 à Q5, M4, M5, A1, A2, E1, C1, C2) et `tools/sondes/front-commun-r5.mjs` |
| 1f3b087 | essais | deux essais contre les mutations F11 et Q2, qui survivaient au premier passage (§ 5.1) |
| bc43693 | essai refondu | tests/tissu-types.test.mjs, « J3-18, décision 70 (e) … l'état creux de version 4 … » : la version attendue passe de 4 à 5 (forme d'avant citée, titre gardé) ; relevé par la suite complète sur 1f3b087 (« expected: 4, actual: 5 »), § 4.9 |

Puis le commit de ce rapport et des registres (taches.md, criteres.json, criteres.md, budget.md).

### 1.2 Décision 101 (e) : la prise par paire

`org.etatJ2.prise` devient un `Float64Array(ORGANISMES_MAX + 1)` : `prise[q]` est la matière que l'organisme q a prise à
`org` (contact : `vict.etatJ2.prise[proprio[i]] += q` ; coupe étrangère : `cib.etatJ2.prise[o] += …` sur toute cible qui
n'est pas le joueur). La Rancune d'une rivale envers q lit `prise[q]` ; g_R du sort d'un cœur de q aussi. Essai : une
rivale mordue par le seul joueur n'a aucune Rancune envers l'autre rivale (`tests/rivales-entre-elles.test.mjs`). La
sauvegarde suit : état creux en version 5 ; un état de version 4 (un nombre) se relit à l'indice du joueur
(`tests/sauvegarde-j2.test.mjs`).

Empreinte du J2 : la prise par paire changeait les empreintes des journaux du J2 (arène J2-38). `partiesJ2` (monde.js)
fait entrer la prise par `priseEmpreinte` : le nombre `p[1]` quand seul l'indice 1 est non nul (la forme du J2), le
tableau sinon. **Choix**, § 6.

### 1.3 J3-24 : le Front commun (`src/logique/rivales/front-commun.js`)

n = organismes vivants (au moins une cellule), joueur compris ; part = cellules du joueur sur toutes. Seuil d'entrée
1/n + 0,20, moins 0,10 tant qu'une rivale porte `etatJ2.pacteRompu.fin > tic` (R7 posera `fin = tic + 9 000`) ; sortie
sous seuil − 0,05. Calculé à la fin de chaque pouls (`humeurFinDePouls`), à l'acte II seulement ; état
`monde.etatJ2.frontCommun {actif, part, seuil}` (neutre {0, 0, 0}). Effet, à chaque décision tant qu'il est actif : U
d'un candidat Morsure ou coupe étrangère qui vise le joueur × 2, qui vise une autre rivale × 0,25 ; les autres genres
inchangés. Événement `frontCommun {actif, part, seuil}`, code 48 (a1 actif, a2 part × 1 000, a3 seuil × 1 000).

### 1.4 J3-25 : rivale contre rivale

`tests/rivales-entre-elles.test.mjs`, 9 essais : `adversairesDe` (joueur, puis l'autre rivale) ; Morsure de l'autre
rivale au plus fort U (cas fabriqué), feuille et télégraphe ; prise par paire au contact et à la coupe ; Rancune par
paire ; sort d'un cœur à merci d'une autre rivale avec H = 0, le Lichen épargne ; aucun Troc, Tribut ni Pacte candidat
entre rivales (3 000 tics à trois souches) ; empreinte du J2. Le code de J3-25 lui-même (adversaires, Morsure, sort)
venait du lot R1 ; R5 y ajoute la prise par paire.

### 1.5 J3-26 : retour des rivales

`creerCampagne({ graine, lieux, contres })` et `creerPartie(…, { contres })` prennent une table
`contres = { famille: { locus, allele } }`. Au chargement d'une rivale qui revient, `appliquerContre` (glyphes.js) pose
l'allèle de la famille dominante du joueur quand la table en a un, puis le génome est exprimé. Essai :
`tests/campagne-rivales.test.mjs`, quatre cas (dévorée ou fusionnée : culture neuve, Humeur 0 ; épargnée +9 → +5,
−8 → −5 ; contre-allèle ; sauvegarde `azur` du J2 lue sans perte).

### 1.6 102 (h), 104 (i), 110 m1 à m3

- 102 (h) : J3-23 (a) se joue sur la scène posée par `marquerRivale` (vraie Carmin) ; passe sur les graines 1 à 4 :
  à chaque graine, des candidats sur une autre rivale (§ 4.4 pour la refonte sous le Front commun).
- 104 (i) : `etatJ2.apporte[k]` (corps.js) ; `sucreDeLumiere` (lichen.js) y ajoute le sucre ; le bilan par organisme
  (bilan.js) compte `apporte[k]` au Revenu. Essai « J3-21 (bilan, décision 104 i) » (tests/lichen.test.mjs).
- 110 m1 : essai de l'entaille du gué sur une arête diagonale, les quatre directions et les deux sens du segment
  (`areteDuSegment`) ; tombe sous M5 (signe de dy).
- 110 m2 : Dmax du joueur différent de celui du Lichen (100 000, 100, 1, 1e7 ; veines 900, 720, 899, 3 000) : coupe ou
  entaille selon 0,25 × le Dmax du joueur (900) ; tombe sous M4.
- 110 m3 : le commentaire de l'essai 104 (b) dit « 2 à 10 pouls sur 11 », chiffre mesuré par la sonde `reserve.mjs` de
  la contre-épreuve (contre-r34b.md, m3 : 3 7 8 6 5 10 9 7 2 9), forme d'avant citée ; la sonde n'est pas au dépôt.

## 2. État des critères

| Critère | État | Preuve |
|---|---|---|
| J3-24 | passe | tests/front-commun.test.mjs, 7 sur 7 ; 5 points sur 5 |
| J3-25 | passe | tests/rivales-entre-elles.test.mjs, 9 sur 9 ; 4 points sur 4 |
| J3-26 | passe | tests/campagne-rivales.test.mjs, 4 sur 4 |

Commande : `nice -n 19 node --test tests/front-commun.test.mjs tests/rivales-entre-elles.test.mjs
tests/campagne-rivales.test.mjs` : 20 essais, 20 passent, 0 échec.

## 3. Non fait

- **102 (e), Retenue dynamique d'Azur** (« Azur pille si sa satisfaction en P est < 0,5, récolte sinon », partie 2
  § 2.5). La règle lit une satisfaction en P **d'organisme** ; la décision 102 (d) confie à R6 de la chercher dans la
  conception, puis, si elle n'y est pas, de la proposer au directeur avec mesures « et s'arrête sur ce point ». La
  conception (`revision3/`) ne donne que v_k (« 2 si satisfaction_k < 0,5 »), sans définition par organisme. Coder la
  règle à R5 inventerait cette définition avant R6. **Choix**, § 6. Le cran de départ des données du lieu (102 e,
  première moitié) n'est pas changé.
- **Champ 39** de la trame (seuil × 1 000, part × 1 000, Front commun ; lentille Besoins de la partie 5) : non écrit.
  L'état est dans `monde.etatJ2.frontCommun` et l'événement 48 le publie ; l'essai qui réserve le champ à zéro
  (`tests/trame-acte2-i2.test.mjs`) n'est pas touché. Au lot de la lentille (I-n) ou au directeur.
- La table `contres` de J3-26 n'est lue d'aucun fichier de la partie 3 : c'est une option de `creerCampagne` et
  `creerPartie` ; les lecteurs de bloc de la campagne ne la passent pas.
- Le Lichen à Récolter par défaut (décision 16) n'est pas posé : il dépend de la même règle de Retenue des rivales.

## 4. Écarts (Choix du lot)

1. **Pactes rompus non cumulés** : plusieurs rivales sous Pacte rompu baissent le seuil de 0,10 en tout.
2. **Seuil de sortie** : il suit le seuil du moment ; un Pacte rompu qui expire pendant le Front commun remonte aussi la
   sortie.
3. **Acte II seulement** : à l'acte I et au J2, l'état reste neutre et rien n'est publié, pour que les journaux et
   empreintes du J2 ne bougent pas. Essai « J3-24 (1) : n compte les souches vivantes … à l'acte I, l'état reste
   neutre » ; mutation F9.
4. **Refonte de J3-23 (a) sous le Front commun.** À la graine 1 de la scène à trois souches, le joueur tient plus de
   53,33 % des cellules ; le Front commun entre et multiplie par 0,25 l'U des candidats sur une autre rivale. Sans lui :
   13 Morsures et 2 coupes sur une autre rivale ; avec lui : aucune. L'essai exige désormais, à la graine 1, que le Front
   commun entre, et, sur les graines 1 à 4, au moins une action sur une autre rivale en tout (forme d'avant citée dans
   tests/rivale.test.mjs). Le seul cas de la passe vient des graines 3 et 4 (un sort chacune, et une Morsure à la
   graine 4).
5. **Le contre-allèle est exprimé tout de suite** au chargement (`exprimerGenome`) ; la partie 3 ne dit pas quand.
6. **104 (i)** : la ligne « apporté » est dans `etatJ2.apporte` et au bilan ; aucun champ de trame ne la porte.
7. **`priseEmpreinte`** : § 1.2.
8. **Nom de la mutation F11** : elle dit « Appels », mais l'essai qui la prend vise une Poussée (seul genre non visant
   dont la cible peut valoir 1 à 3 dans la scène) ; la mutation porte sur tout genre dont la cible vaut un numéro
   d'organisme.
9. **Un essai refondu après son code** : `tests/tissu-types.test.mjs` fixait l'état creux à la version 4 ; il fallait le
   refondre avec les autres en 69a3e11, avant le code 5346f96. Il n'a été vu qu'à la suite complète (§ 7) et refondu en
   bc43693. L'ordre essai, puis code, n'est donc pas tenu pour cet essai.

## 5. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, sous charge)

### 5.1 Mutations (`tools/sondes/mutations-r5.mjs`, une à la fois, copie jetable)

Premier passage : `nice -n 19 node tools/sondes/mutations-r5.mjs /home/user/r5-mutations --json` sur une copie de
943d316 (git worktree, retirée ensuite) : 4 min 51 s sous charge ; 21 sur 23 prises. Survivaient **F11** (facteur
appliqué à tout genre dont la cible vaut un numéro d'organisme) et **Q2** (prise d'une coupe au seul indice du joueur).
Deux essais neufs (1f3b087) : une Poussée vers les intentions 1 et 2 garde son U sous le Front commun ; une coupe
étrangère de Carmin sur Azur s'inscrit à `prise[3]` d'Azur. Second passage, `--seules=F11,Q2`, mêmes essais copiés dans
la copie : 35 s, 2 sur 2 prises. **23 sur 23.**

| Mutation | Essais tombés |
|---|---|
| F1 « × 0,25 ôté » (partie 2 § 6.1), F2 « × 2 ôté », F3 sans hystérésis, F4 n compte les morts, F5 Pacte rompu sans baisse, F6 fin ≥ tic, F7 Humeur au seuil, F9 acte I, F10 part × 100 | 1 chacune (front-commun) |
| F8 frontCommun publié à chaque calcul | 2 |
| F11 facteur sur tout genre ciblant un numéro d'organisme | 1 (second passage) |
| Q1 prise du contact au seul joueur ; Q5 version 4 relue à l'indice 0 | 1 chacune |
| Q2 prise d'une coupe au seul joueur | 1 (second passage) |
| Q3 Rancune sur `prise[1]` ; Q4 g_R du sort sur `prise[1]` | 2 chacune |
| M4, M5 (contre-r34b.md ; 110 m2, m1) ; A1, A2 (104 i) ; E1 (empreinte du J2) ; C1, C2 (J3-26) | 1 chacune |

### 5.2 Le Front commun en partie : `tools/sondes/front-commun-r5.mjs`

`nice -n 19 node tools/sondes/front-commun-r5.mjs --graines 1-10 --tics 6000 --json` : scène à trois souches (joueur,
Azur, vraie Carmin), 10 graines, avec le Front commun et sans (la sonde remet `actif` à 0 après chaque tic) ; 1 min 51 s
sous charge (20 parties). Cellules à la fin : joueur / Azur / Carmin.

| Graine | Première entrée (tic) | Décisions sous le Front / toutes | Sorties | Part / seuil à la fin | Sur une rivale avec / sans | Morsures sur une rivale avec / sans | Cellules avec | Cellules sans |
|---|---|---|---|---|---|---|---|---|
| 1 | 1 559 | 888 / 1 200 | 0 | 0,818 / 0,533 | 0 / 15 | 0 / 13 | 696 / 37 / 118 | 684 / 67 / 151 |
| 2 | 1 499 | 900 / 1 200 | 0 | 0,882 / 0,533 | 0 / 0 | 0 / 0 | 707 / 39 / 56 | idem |
| 3 | 1 739 | 716 / 1 064 | 0 | 0,938 / 0,700 | 1 / 28 | 0 / 25 | 680 / 45 / 0 | 670 / 62 / 123 |
| 4 | 1 859 | 414 / 745 | 0 | 0,880 / 0,700 | 2 / 2 | 1 / 1 | 625 / 85 / 0 | idem |
| 5 | 2 639 | 672 / 1 200 | 0 | 0,769 / 0,533 | 0 / 0 | 0 / 0 | 665 / 67 / 133 | idem |
| 6 | 2 039 | 551 / 959 | 0 | 0,934 / 0,700 | 1 / 1 | 0 / 0 | 669 / 47 / 0 | idem |
| 7 | 1 199 | 794 / 1 034 | 0 | 0,943 / 0,700 | 1 / 6 | 0 / 5 | 705 / 43 / 0 | 651 / 44 / 0 |
| 8 | 2 399 | 720 / 1 200 | 0 | 0,806 / 0,533 | 0 / 0 | 0 / 0 | 633 / 37 / 115 | idem |
| 9 | 2 159 | 768 / 1 200 | 0 | 0,776 / 0,533 | 0 / 0 | 0 / 0 | 611 / 53 / 123 | idem |
| 10 | 1 979 | 804 / 1 200 | 0 | 0,782 / 0,533 | 0 / 16 | 0 / 3 | 658 / 36 / 147 | 665 / 50 / 0 |

Bilan : le Front commun entre dans **10 graines sur 10** et n'en sort jamais ; 7 227 décisions sur 11 002 sous lui.
Actions sur une autre rivale : **5 avec, 68 sans** (Morsures 1 contre 47). Actions sur le joueur : 0 avec et 0 sans ;
le × 2 ne joue donc jamais dans cette scène. Dans 6 graines sur 10, la partie est identique avec et sans. « Entrées »
sans le Front commun compte les remises à 0 de la sonde, pas des entrées de jeu.

### 5.3 Autres

- `nice -n 19 node --test tests/rivale.test.mjs` : 35 sur 35, 46 s sous charge.
- J3-23 (a), scène à trois souches, avant et avec le Front commun (aide `jouer`, 6 000 tics) : graine 1, 13 Morsures et
  2 coupes sur une autre rivale sans, 0 avec (Front commun actif 444 décisions sur 1 200 dans cette aide) ; graine 3,
  25 Morsures et 3 coupes sans, un sort avec ; graine 4, une Morsure et un sort des deux façons.

## 6. Au directeur

1. **Le Front commun est actif dès qu'il peut l'être, et pour toujours** (§ 5.2) : dans la scène à trois souches, le
   joueur tient 77 à 94 % des cellules, loin au-dessus de 53,33 % ou 70 % ; aucune sortie sur 10 graines. Il éteint
   presque toute action entre rivales (68 → 5) et le × 2 sur le joueur n'y joue jamais. **Choix** : garder la règle de
   la partie 2 telle quelle et le remesurer au lieu L'étau (R9) ; ou compter la part sur la biomasse plutôt que sur les
   cellules, ou relever l'écart (0,20). Proposition : la garder, mesurer à R9.
2. **102 (e)** : non fait (§ 3). Proposition : R6 définit la satisfaction en P d'un organisme ; la règle d'Azur se code
   ensuite, essai d'abord. Une définition possible, à mesurer : la moyenne de la satisfaction en P sur ses cellules.
3. **Empreinte du J2 sous la prise par paire** (`priseEmpreinte`) : garder les empreintes du J2 au prix d'une forme
   double dans l'empreinte. Proposition : l'adopter ; sinon, renouveler les empreintes de l'arène J2.
4. **Refonte de J3-23 (a)** (§ 4.4) : avec le Front commun, la scène à trois souches n'éprouve presque plus le combat
   entre rivales ; la passe des graines 1 à 4 ne tient que par un sort aux graines 3 et 4. Proposition : une scène où le
   joueur est plus petit (part sous le seuil) pour J3-23 (a), à R9.
5. **Champ 39** non écrit (§ 3) ; **table `contres`** non lue d'un fichier (§ 3) ; écarts 1, 2, 3, 5 (§ 4).

## 7. Suite complète, vérificateur, registres

- `nice -n 19 npm test` sur 1f3b087, registres modifiés : 2 139 essais, 2 132 passent, 7 échecs, 15 min 27 s sous
  charge (46 min 27 s de processeur). Six sont la dette connue : 431 coupe de tronc contournée, 432 vraie boucle, 545
  exploration clairsemée, 547 et 548 famines du tiers lointain, 2012 « trésor : à deux nutriments … base de
  non-régression prise à 05807ab ». Le septième, 1903 (tissu-types, J3-18, 70 e, « expected: 4, actual: 5 »), venait de
  la version 5 de l'état creux : refondu en bc43693 (§ 4.9), puis rejoué seul : 1 sur 1. Aucun échec d'allocation R2.
- `nice -n 19 npm run verifier` : « vérification : 223 fichiers, syntaxe correcte », code 0.
- `node tools/verif-j3.mjs --taches` : ok, sans violation ; attente : la contre-épreuve de R5-1.
- `node tools/verif-j3.mjs --registre --cahier <cahier du J3>` : ok, 114 critères ; criteres.md rendu par
  `--criteres-md`.
- Heures-cœur du lot, au conteneur (non comptées au plafond des runs) : environ 0,9 heure-cœur de processeur, surtout la
  suite complète (0,77) ; mutations 0,11 (5 min 50 s + 1 min 22 s) ; sonde 0,03 ; essais ciblés le reste.
