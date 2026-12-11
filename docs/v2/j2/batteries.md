# Batteries du jalon 2 : arène, projection et nuits

Lot L, tâches 8 à 10 (cahier du jalon 2, § 2.1, § 2.4, § 7.7 ; décision 90 g du § 0.25). Les batteries tournent sur
GitHub Actions, par poussée sur la branche `essais/batteries-j2` (jamais fusionnée, aucun changement de `src/`), dont le
workflow `essais.yml` (repris de `essais/lampe-1`) lance une matrice de 20 tâches au plus ; chaque tâche joue une tranche
de 25 graines d'un critère (lieu × automate) en 4 processus et imprime ses relevés dans son journal (lignes « @@ »), relus
par l'API (les artefacts ne se téléchargent pas d'ici). Les relevés bruts sont déposés sous `docs/v2/j2/batteries/`, un
fichier jsonl par critère et par run.

Toutes les durées prises au conteneur partagé (4 cœurs, `nice -n 19`, d'autres travaux en cours) sont **sous charge** ;
celles des journaux de GitHub Actions sont prises sur ses machines (4 vCPU par tâche, 4 processus par tâche).

## L'arène du J2 (tâche 8)

- `tools/arene-j2.mjs` (neuf) : les critères d'arène de la première nuit, `jouerTranche`, `agregerJ2` (verdicts D13).
  `tools/arene.mjs --critere J2-nn --lieu <lieu> --variante <variante> --graines a-b [--duree t] --sortie f.jsonl` joue
  une tranche ; `tools/arene.mjs --agreger f1 f2 …` envoie les lignes du J2 à `agregerJ2` et les autres au résumé du J1.
- `tools/fourche.mjs` (neuf) : le test de fourche de J2-35 (décisions ouvertes de l'expert, branches rang 1, rang 2 et
  « ne rien faire », densité et trous) ; `--agreger`.
- `tools/arene-ecran.mjs` : `partieEcranJ2` rend aussi l'avancement final (le score de lieu de J2-36).
- Essai : `tests/arene-j2.test.mjs` (5 essais à la nuit 1, 9 depuis les corrections après contre-épreuve) ; vu en échec avant le code (« Cannot find module tools/arene-j2.mjs »,
  commit 2611d1c), vert après (95afd8c).

Format d'une ligne (§ 2.1) : `{ critere, lieu, automate, variante, graine, duree, issue { etat, cause, tic }, gagne,
ticGagne, avancement, score, cellules, empreinte, temps (s), … }` ; le score de lieu est 1 + (fin − t_v)/fin pour une
victoire, l'avancement final borné à 0,999 sinon (§ 2.1 ; décision 77 c). Les mesures propres à chaque critère
s'ajoutent (instants de la chronique, F3 tenu, pont d'Azur, cas de Traiter, annonces de la lampe…).

| Critère | Lieux | Variantes | Graines | Ce que la ligne porte |
|---|---|---|---|---|
| J2-39 | Le détour, Premier contact, La lampe | inerte | 1 à 10 | issue |
| J2-38 (et J2-40, et les lignes de J2-41 lues sur le Scripté complet) | idem | Scripté | 1 à 100 | tic de victoire ; instants de la chronique (`CHRONIQUES`) ; Le détour : premier repu, F3 tenu aux évaluations ; Premier contact : pont d'Azur dans la brèche à 4:00, cas de Traiter (graines 1 à 20) ; La lampe : révélation de F6, première annonce |
| J2-41 | idem | Le détour : sansPoussee, cranCalme ; Premier contact : sansCoupe (l'expert) ; La lampe : curiosite1, curiosite0, complet, ruee, avance5400 (tools/verif-lampe.mjs, jouerLampe) | 1 à 20 | F3 tenu, entrée dans l'anneau, annonces, tic de victoire |
| J2-32 | les 4 lieux | novice, expert | 1 à 100 | issue |
| J2-33 | le lieu de chaque notion | appel, cran, poussee, coupe, morsure, traiter, curiosite (ABLATIONS) | 1 à 100 | issue |
| J2-36 | les 4 lieux | paysage (partieEcranJ2) | 1 à 100 | issue, décisions décidées, jouées, manquées, refus |

### Tranche de 2 graines de chaque lieu, parties entières (tâche 8, critère de la tâche)

Commande : la liste des 33 tranches (critère × lieu × variante) jouée deux processus à la fois,
`nice -n 19 node tools/arene.mjs --critere <c> --lieu <l> --variante <v> --graines 1-2 --sortie <c>-<l>-<v>.jsonl`, puis
`node tools/arene.mjs --agreger *.jsonl`. **Aucune erreur** (33 tranches sur 33, 66 parties) ; sous charge 1,26 à 2,81
(uptime relevé après chaque tranche).

Fourche (J2-35), graines 1 et 2 des trois lieux, parties entières : `nice -n 19 node tools/fourche.mjs --lieu <lieu>
--graines 1-2 --sortie fourche-<lieu>.jsonl` (deux lieux à la fois), puis `node tools/fourche.mjs --agreger
fourche-*.jsonl`. **Aucune erreur**, environ 80 s, sous charge 1,78 à 2,07. J2-35 est de la nuit 2 et n'entre pas dans
les verdicts de cette tâche ; à titre d'essai de l'outil seulement :

| Lieu | Fenêtres de 60 s comptées | Décisions qui comptent | Densité | Trous de plus de 90 s (graine, tic) |
|---|---|---|---|---|
| Le détour | 11 | 0 | 0 | (1, 3 480), (2, 4 611) |
| Premier contact | 8 | 0 | 0 | (2, 2 520) |
| La lampe | 12 | 2 | 0,167 | (1, 6 900), (2, 3 331) |

Sur deux graines, l'expert n'ouvre presque aucune décision serrée (deux meilleurs candidats à moins d'un facteur 2) :
J2-35 manquerait aujourd'hui ; la nuit 2 le jugera sur 20 graines.

## Projection (avant la première vague)

Coût mesuré d'une partie, moyenne des graines 1 et 2 (la première partie de chaque processus porte la chauffe), au
conteneur, sous charge 1,26 à 2,81 ; commande : script du bloc-notes `projection.mjs` (somme du champ `temps` des lignes
de la tranche de 2 graines, divisée par le nombre de parties).

| Critère | Coût d'une partie (s), par lieu et automate | Parties (plan de 100) | Heures-cœur, bas | Heures-cœur, haut (parts portées à 240) |
|---|---|---|---|---|
| J2-39 | Le détour 2,02 ; Premier contact 3,73 ; La lampe 2,44 (inerte) | 30 | 0,023 | 0,023 |
| J2-38, J2-40 | Le détour 3,94 ; Premier contact 3,40 ; La lampe 3,25 (Scripté) | 300 | 0,294 | 0,294 |
| J2-41 | Le détour sansPoussee 4,34, cranCalme 4,25 ; Premier contact sansCoupe 6,13 ; La lampe curiosite1 3,23, curiosite0 3,00, complet 3,95, ruee 5,02, avance5400 3,10 | 160 | 0,183 | 0,183 |
| J2-36 | Éveil 2,07 ; Le détour 3,91 ; Premier contact 4,35 ; La lampe 2,69 (automate à l'écran) | 400 | 0,361 | 0,867 |
| J2-32 | Éveil novice 2,08, expert 2,09 ; Le détour 3,26, 3,20 ; Premier contact 3,30, 3,32 ; La lampe 3,72, 3,76 | 800 | 0,687 | 1,649 |
| J2-33 | appel 2,14 ; cran 3,39 ; poussee 3,44 ; coupe 3,94 ; morsure 3,29 ; traiter 5,61 ; curiosite 3,00 | 700 | 0,689 | 1,654 |
| J2-51 (passage d'arène) | 40 parties du Scripté arrêtées au dernier ancrage (non mesuré au conteneur) | 40 | — | — |
| **Nuit 1, hors J2-51** | moyenne 3,37 s par partie | **2 390** | **2,24** | **4,67** |

- **Vagues** : 100 tâches (une tranche de 25 graines, ou de 10 à 20 pour J2-39 et J2-41, d'un critère × lieu × automate ;
  J2-51 en une tâche), 20 par poussée, soit **5 vagues** pour la nuit 1, dans l'ordre de la tâche 9 : J2-39, J2-38 (et
  J2-40), J2-51, J2-41, J2-36, J2-32, J2-33. Une extension à 240 (D13) est une vague de plus, pour les seules parts dont
  l'intervalle contient le seuil.
- **Plafond** (décision 59, Choix 59 ; § 2.1) : 40 heures-cœur et 3 nuits. La nuit 1 projetée vaut 2,24 à 4,67
  heures-cœur (plus J2-51, 40 parties au plus de 4 s, moins de 0,05), sous les 16 d'une nuit. Le reste de la table du § 2.1 (nuits 2 et 3 au haut, expert compris : 40,44 − 13,2
  = 27,2 heures-cœur au coût écrit de 10,8 s par partie) porte le cumul projeté à **31,9 heures-cœur au plus** (4,67 + 27,2) sans
  baisser le coût écrit, et à **13,2** (4,67 + 27,2 × 0,312) si le reste suit le rapport du coût mesuré au coût écrit (3,37 / 10,8). Les deux
  restent sous 40 : **le plafond tient, aucune priorisation n'est nécessaire**. GitHub Actions est gratuit pour un dépôt
  public ; le plafond reste la règle du cahier (décision 90 g).
- Les essais de la vérification de La lampe déjà joués (lot-l.md : l'essai e01 coûte 0,0958 heure-cœur ; les 6 essais
  de la décision 84, 0,095 à 0,109 chacun ; les essais des décisions 88 et 89 sur essais/lampe-1 et essais/lampe-2) se
  déduisent de la réserve de la nuit 3 (§ 2.1) ; à 0,11 heure-cœur l'essai, même 40 essais (4,4) laissent le cumul sous
  40.
- Le coût des machines de GitHub Actions est relevé dans chaque journal (champ `temps` des lignes) et reporté ci-dessous,
  vague par vague.

## Nuit 1 (tâche 9, 10/12)

Branche `essais/batteries-j2`, partie de j2 à 95afd8c (l'arène), sans changement de `src/`. Chaque vague est une poussée
(un fichier `essais/jobs/n1v<k>-….sh` par tâche) ; le relevé lit chaque journal par l'API (`gh api
repos/…/actions/jobs/<id>/logs`, lignes « @@ c-… » et « @@ resume.txt »). Machines de GitHub Actions : 4 vCPU par tâche,
4 processus par tâche ; charge relevée par `uptime` au début et à la fin de chaque tâche : moyenne sur une minute de 0,07
à 5,49. Les 136 tâches ont réussi (conclusion `success` ; code 0 dans les 135 résumés de tranche, la tâche de J2-51 n'en porte pas).

| Vague | Run | Commit (essais) | Contenu | Tâches | Début et fin (UTC) | Heures-cœur (Σ temps des parties) | Heures-vCPU (Σ durée des tâches × 4) |
|---|---|---|---|---|---|---|---|
| 1 | 48616325745 | 97a3c89 | J2-39 (30), J2-38 et J2-40 (300), J2-51 (40), J2-41 Le détour et Premier contact (80) | 20 | 18:27:01 – 18:29:17 | 0,613 | 1,024 |
| 2 | 48616949284 | 1cf11be | J2-41 La lampe (80), J2-36 (400) | 20 | 18:30:15 – 18:32:14 | 0,711 | 1,031 |
| 3 | 48616986538 | f935beb | J2-32 (500) | 20 | 18:30:26 – 18:33:24 | 0,582 | 0,842 |
| 4 | 48617021821 | e5cbf95 | J2-32 (300), J2-33 appel et cran (200) | 20 | 18:30:36 – 18:34:51 | 0,646 | 0,939 |
| 5 | 48617053791 | df6c951 | J2-33 (500) | 20 | 18:30:45 – 18:36:56 | 0,979 | 1,322 |
| 6 | 48618644208 | 16fbe71 | extension D13, graines 101 à 240 : J2-32 (470) | 20 | 18:38:49 – 18:40:32 | 0,570 | 0,879 |
| 7 | 48618686212 | f609eea | extension D13 : J2-32 (230), J2-33 curiosite (140) | 16 | 18:39:02 – 18:41:52 | 0,563 | 0,809 |
| **Nuit 1** | | | **3 270 parties** (dont 40 de J2-51) | **136** | | **4,66** | **6,85** |

- **Contre la projection** : 4,66 heures-cœur pour 4,67 au haut projeté (2,24 au bas) ; les extensions n'ont porté à 240
  que 6 parts sur 30 (J2-32 : novice d'Éveil, du Détour, de Premier contact et de La lampe, expert de Premier contact ;
  J2-33 : curiosite privé ; la part « avec la notion » d'Éveil est celle du novice d'Éveil de J2-32), mais une partie coûte
  plus sur les machines de GitHub (5,20 s en moyenne sur 3 230 parties) qu'au conteneur (3,37 s).
- **Plafond** (décision 59) : 4,66 heures-cœur pour la nuit 1 ; le cumul projeté reste celui de la projection (au plus
  4,66 + 27,2 = 31,9 avec les nuits 2 et 3 au haut écrit) : **le plafond tient**.
- **Extensions D13** : décidées sur les intervalles à 100 graines (agrégat des vagues 1 à 5) : chaque part dont
  l'intervalle de Wilson contenait son seuil (ou une borne de sa bande) a été portée à 240 graines (6 tranches par part :
  101-125, …, 201-225, 226-240), et jugée à 240 sur l'estimation (D13).
- **Relevés bruts** : `docs/v2/j2/batteries/n1-<critère>-run<run>.jsonl`, une ligne par partie telle que lue dans le journal
  (13 fichiers, 3 270 lignes). `node tools/arene.mjs --agreger docs/v2/j2/batteries/n1-*.jsonl` rend l'agrégat ci-dessous
  à l'octet près (comparé par `cmp` à l'agrégat fait sur les journaux).

### J2-39 L'inerte perd — **passe**

Graines 1 à 10, run 48616325745. Aucune victoire sur 30 parties : Le détour 0 sur 10 (objectif manqué), Premier contact
0 sur 10 (plus de cellule, plus de cœur), La lampe 0 sur 10 (plus de cœur, plus de cellule). 0,049 heure-cœur.

### J2-38 Le Scripté gagne — **échoue (Premier contact, graine 5)**

Run 48616325745, graines 1 à 100 (seuil sur 1 à 10). Le détour lu selon la décision 87 (c) : victoire au tic 6 290, seul
instant possible (le critère écrit encore 5 510).

| Lieu | Graines 1 à 10 dans le seuil | 100 graines : victoires, dans le seuil (Wilson à 95 %) | t_v médian | Perdues |
|---|---|---|---|---|
| Le détour (au tic 6 290) | **10 sur 10** | 98, 98 ([0,930 ; 0,994]) | 6 290 | 21, 31 (objectif manqué) |
| Premier contact (avant 6 000) | **9 sur 10** : graine 5 gagnée à 6 330 | 82, 72 ([0,625 ; 0,799]) | 3 180 | 18, dont 15 à la fin datée |
| La lampe (avant 6 000) | **10 sur 10** | 93, 91 ([0,838 ; 0,952]) | 4 660 | 7, dont 5 plus de cœur |

La lampe rend exactement la contre-épreuve de la décision 89 (93 sur 100, 91 avant 6 000, médiane 4 660). À Premier
contact, la graine 5 gagne par l'extinction d'Azur à 6 330 : la décision 86 la comptait parmi les 10 victoires du Scripté
(§ 0.21, « la graine 5 par l'extinction d'Azur, 6 330 »), mais le seuil écrit de J2-38 est « avant 6 000 tics ». Le § 2.4
n'écrit aucun repli pour J2-38 : **au directeur** (voir plus bas). 0,413 heure-cœur (avec J2-40).

### J2-40 Chroniques — **échoue sur les trois lieux**

Sur les parties de J2-38 (même run). Seuil : chaque événement à 30 % de l'instant de la chronique, sur chaque graine de 1
à 5 ; médianes des 100 graines publiées. « Structure genre 2 type X » est lu comme la première apparition (premier ou
naissance) de la structure de ce type.

| Lieu | Événement (instant de la chronique) | Médiane sur 100 | Présent | Graines 1 à 5 hors des 30 % (graine, tic) |
|---|---|---|---|---|
| Le détour | gisementRevele F1 (240) | 189 | 100 | (5, 156) |
| | structure Delta (240) | 5 361 | 7 | toutes (5 831, absent, absent, 4 221, 5 361) |
| | premierTronc (660) | 381 | 100 | toutes (351 à 421) |
| | annonce prélèvement (1 800) | 1 799 | 100 | (1, 3 599), (3, 3 599) |
| | gisementEpuise F0 (2 100) | 1 559 | 100 | **tenu** |
| | coeurAffame (2 100) | 539 | 100 | toutes (539) |
| | coeurRepu (2 800) | 2 733 | 100 | **tenu** |
| | structure Boucle anneau (3 200) | 4 091 | 33 | toutes |
| | intervention prélèvement (3 600) | 3 599 | 100 | (1, 5 399), (3, 5 399) |
| | annonce prélèvement 2 (3 600) | 3 599 | 88 | 1, 3, 5 absentes |
| | structure Fourche (4 200) | 3 861 | 37 | toutes |
| | gisementEpuise F1 (4 800) | — | 0 | toutes absentes |
| | structure Veine en déclin (4 800) | 2 861 | 96 | 2, 3, 4, 5 |
| | intervention prélèvement 2 (5 400) | 5 399 | 87 | 1, 3, 5 absentes |
| | lieuGagne (6 290, décision 87) | 6 290 | 98 | **tenu** |
| Premier contact | gisementAtteint F1 (300) | 519 | 88 | 1, 2, 4 (absente, 889, absente), 3 (439), 5 (449) |
| | contactNoue (1 200) | 1 111 | 100 | **tenu** |
| | télégraphe morsure d'Azur (1 800) | — | 0 | toutes absentes |
| | entaille d'Azur (2 400) | — | 0 | toutes absentes |
| | coupe d'Azur (2 700) | 2 160 | 77 | (1, 3 960), 5 absente |
| | délié d'Azur (2 700) | 1 274 | 100 | (1, 1 169), (3, 1 199), (4, 1 339) |
| | coeurAMerci (4 800) | 3 061 | 72 | 2, 3, 4 (2 881 à 3 201), 5 absente |
| | dévoré ou épargné ; marque 5 ou 17 (4 800) | 3 120 | 73 | 2, 3, 4, 5 absente |
| | lieuGagne (4 800) | 3 180 | 82 | 2, 3, 4 (2 940 à 3 240), 5 (6 330) |
| La lampe | gisementRevele F1 (600) | 338 | 100 | toutes (311 à 375) |
| | annonce lampe (1 800) | 1 799 | 100 | **tenu** |
| | intervention lampe (3 600) | 3 599 | 100 | **tenu** |
| | lieuGagne (5 100) | 4 660 | 93 | **tenu** |
| | piocheOuverte (5 100) | 4 660 | 93 | **tenu** |
| | gisementRevele F6 (hors mesure) | — | 0 | — |

Lecture : les chroniques datent encore le jeu d'avant les décisions 86 à 89. Au Scripté de Premier contact, Azur ne
télégraphie jamais de morsure et ne subit aucune entaille (contrôle au conteneur, graine 2 : seule une coupe d'Azur par le
joueur, au tic 2 220) : le siège (décision 86) gagne en coupant la brèche puis en Dévorant, sans le duel que la chronique
raconte. Au Détour, le cœur a faim dès 539 (le départ maigre), la Delta ne se forme presque jamais et F1 ne s'épuise pas.
**Repli** (§ 2.4, Chroniques) : « d'abord les données du lieu ; si l'écart vient du corps, le corps (règle de moyeu
d'abord), jamais la promesse ». **Non essayé** : il demande de refaire le jeu de chaque lieu vers sa chronique (une passe
de conception, pas un pas de données) ; **au directeur**.

### J2-41 Nécessité des notions — **échoue (5 lignes sur 12 jugées)**

Runs 48616325745 (Le détour, Premier contact) et 48616949284 (La lampe), graines 1 à 20 ; le Scripté complet du Détour
et de Premier contact est lu sur J2-38.

| Ligne | Mesure | Seuil | Verdict |
|---|---|---|---|
| Le détour, Poussée : premier coeurRepu du Scripté (médiane) | 2 755 (20 sur 20) | 2 800 à 30 % | passe |
| Le détour, Poussée : sans Poussée, F3 non tenu au tic 3 600 | 4 sur 20 | ≥ 18 | **échoue** |
| Le détour, Poussée : complet, F3 tenu à chaque évaluation de [3 600, 3 719] | 14 sur 20 | ≥ 18 | **échoue** |
| Le détour, cran : Calme, F3 non tenu dans [5 400, 5 519] | 6 sur 20 | ≥ 18 | **échoue** |
| Le détour, cran : complet, victoire au tic 6 290 (décision 87 ; 5 510 écrit) | 20 sur 20 | ≥ 18 | passe |
| Premier contact, Trancher : pont d'Azur dans la brèche, D ≥ 0,5·Dmax à 4:00 | 0 sur 20 (médiane 0,083 ; max 0,155) | ≥ 16 | **échoue** |
| Premier contact, Trancher : l'expert sans Trancher n'entre pas dans l'anneau avant 5 400 | 17 sur 20 | ≥ 16 | passe |
| Premier contact, Traiter : cas fixes sur les états de merci du Scripté | 15 cas sur 15 (graines 5, 13, 15, 16, 17 sans merci) | chaque cas | passe |
| La lampe, Curiosité : forcée à 1, lampe annoncée à la fin de la ronde 1 | 20 sur 20 | ≥ 18 | passe |
| La lampe, Curiosité : forcée à 0, lampe annoncée à la fin de la ronde 1 | 20 sur 20 | ≤ 2 | **échoue** |
| La lampe, Quand avancer : ruée perd ou gagne 10 % plus tard | 16 sur 20 (médianes 4 595 et 5 130) | ≥ 16 | passe |
| La lampe, Quand avancer : avance5400 perd ou gagne 10 % plus tard | 20 sur 20 (médianes 4 595 et 6 520) | ≥ 16 | passe |
| Premier contact, Trancher et Morsure : 1,25 ± 0,05 en systole, φ ≥ 5,6 sans Morsure, φ = 1 avec (calcul exact) | non calculé dans cette passe | — | au directeur |

Publié à côté : sans Poussée, le Scripté gagne **20 sur 20** (t_v 6 290) et tient F3 au moins une fois dans
[3 600, 4 499] sur les 20 graines (le complet aussi, 20 sur 20) ; au cran Calme, il gagne **20 sur 20** ; l'expert sans
Trancher gagne 16 sur 20 (médiane 6 380) ; La lampe : complet 20 sur 20 (médiane 4 590), Curiosité 1 20, Curiosité 0 19
(4 630), ruée 9 (5 130 ; coût de la lampe 39 %, complet 0 %), avance5400 17 (6 520). Les lignes du Détour sont écrites
pour l'objectif d'avant la décision 87 (fenêtres de 120 tics, victoire à 5 510) ; les deux lectures sont publiées, et
aucune ne montre la Poussée ni le cran nécessaires. Le pont de la brèche se lit sur le Scripté, qui coupe la brèche vers
2 160 (médiane de la coupe d'Azur, J2-40) ; lu hors du Scripté au conteneur (script du bloc-notes `pont.mjs`, graines 1 à
20, sous charge 4,90 à 5,41), il reste faible : l'expert privé de Trancher, médiane 0,110 et max 0,123 ; l'inerte, médiane
0,056 et max 0,134 ; 0 sur 20 au-dessus de 0,5 dans les deux cas. La ligne Curiosité forcée à 0 manque pour la raison de
la dette (a) de la décision 89 : la lampe s'annonce sur les points de Vigilance (part de biomasse et extraction,
observateur.js), sans exploration. **Repli** : le § 2.4 n'en écrit aucun pour J2-41 (hors « Quand avancer », qui tient) ;
**au directeur**. 0,315 heure-cœur.

### J2-36 Automate à l'écran — **passe**

Run 48616949284, graines 1 à 100, profil paysage (partieEcranJ2). Seuil : au moins 50 % (D13) sur chaque lieu ;
garde-fou de la décision 90 (d) : au moins 8 sur 10 sur les graines 1 à 10.

| Lieu | Victoires sur 100 (Wilson à 95 %) | Décision D13 | Graines 1 à 10 |
|---|---|---|---|
| Éveil | 100 ([0,963 ; 1]) | passe | 10 sur 10 |
| Le détour | 86 ([0,779 ; 0,915]) | passe | 9 sur 10 |
| Premier contact | 82 ([0,733 ; 0,883]) | passe | 9 sur 10 |
| La lampe | 80 ([0,711 ; 0,867]) | passe | 9 sur 10 |

Les machines de GitHub rendent les comptes du conteneur publiés par lot-i7.md (86, 82, 80). 0,548 heure-cœur.

### J2-32 Bandes de victoire — **échoue**

Runs 48616986538 et 48617021821 (graines 1 à 100), 48618644208 et 48618686212 (101 à 240). Seuil : novice dans
[50 %, 80 %], expert au moins 90 %, sur chaque lieu (D13).

| Lieu | Novice (Wilson à 95 %) | Décision | Expert (Wilson à 95 %) | Décision |
|---|---|---|---|---|
| Éveil | 138 sur 240 = 0,575 ([0,512 ; 0,636]) | passe | 72 sur 100 ([0,625 ; 0,799]) | **échoue** |
| Le détour | 117 sur 240 = 0,488 ([0,425 ; 0,550]) | **échoue** (sous 50 %) | 42 sur 100 ([0,328 ; 0,518]) | **échoue** |
| Premier contact | 203 sur 240 = 0,846 ([0,795 ; 0,886]) | **échoue** (au-dessus de 80 %) | 218 sur 240 = 0,908 ([0,865 ; 0,939]) | passe |
| La lampe | 200 sur 240 = 0,833 ([0,781 ; 0,875]) | **échoue** (au-dessus de 80 %) | 74 sur 100 ([0,646 ; 0,816]) | **échoue** |

Au Détour, l'expert (horizon 10) gagne moins que le novice (horizon 1). **Repli** (§ 2.4, Bandes) : les données du lieu
(distances, quantités, départ d'Azur), jamais un multiplicateur ; à Éveil, la bande manquée va au directeur sans changer
les données ; à La lampe, il ne joue qu'après la vérification du § 4.5 tenue, et elle ne l'est pas : (a) et (b) restent
en dette (décision 89 d). **Non essayé** au Détour et à Premier contact : le repli n'écrit ni pas ni ordre, et le défaut
le plus net, l'expert sous le novice au Détour, tient à l'automate face à l'objectif de la décision 87 plutôt qu'aux
données ; **au directeur**, avec une proposition plus bas. 1,924 heure-cœur.

### J2-33 Ablation — **échoue (une notion sur sept tient)**

Runs 48617021821 et 48617053791 (graines 1 à 100), 48618686212 (curiosite, 101 à 240). Seuil : privé, perd au moins 80 % ;
avec la notion (le novice de J2-32, mêmes parties), gagne au moins 60 % (D13 pour chaque notion). Le novice est privé
d'une notion en filtrant ses candidats (l'expert privé, `creerExpertPrive`) : Azur se sert de coupe, morsure et traiter,
et le chargeur refuse de les fermer dans Premier contact ; le cran et la Curiosité sont fermés par `reglagesForces`.

| Notion (lieu) | Privé : défaites (Wilson à 95 %) | Décision | Avec : victoires | Décision | Verdict |
|---|---|---|---|---|---|
| Appel (Éveil) | 100 sur 100 ([0,963 ; 1]) | passe | 138 sur 240 = 0,575 | **échoue** | échoue |
| cran (Le détour, Calme) | 52 sur 100 ([0,423 ; 0,615]) | **échoue** | 117 sur 240 = 0,488 | **échoue** | échoue |
| Poussée (Le détour) | 44 sur 100 ([0,347 ; 0,538]) | **échoue** | 117 sur 240 = 0,488 | **échoue** | échoue |
| Trancher (Premier contact) | 46 sur 100 ([0,366 ; 0,557]) | **échoue** | 203 sur 240 = 0,846 | passe | échoue |
| Morsure (Premier contact) | 13 sur 100 ([0,078 ; 0,210]) | **échoue** | 203 sur 240 | passe | échoue |
| Traiter (Premier contact) | 91 sur 100 ([0,838 ; 0,952]) | passe | 203 sur 240 | passe | **passe** |
| Curiosité (La lampe, 0) | 188 sur 240 = 0,783 ([0,727 ; 0,831]) | **échoue** | 200 sur 240 = 0,833 | passe | échoue |

Privé du cran, de la Poussée ou de la Morsure, le novice gagne autant ou plus qu'avec (cran 48 %, Poussée 56 %, Morsure
87 %, contre 48,8 % et 84,6 %) : ces notions ne sont pas nécessaires au novice sur les données d'aujourd'hui (J2-41 le
montre aussi pour le Scripté du Détour). **Repli** : celui de Traiter (§ 2.4, Premier contact) ne s'ouvre pas (le novice
ne gagne pas sans Traiter) ; pour les autres, le repli « Bandes » (données du lieu) ; à La lampe, il ne joue pas tant que
la vérification du § 4.5 est ouverte ; à Éveil, au directeur. **Non essayé** : **au directeur**. 1,415 heure-cœur.

### J2-51 Couverture des décisions, passage d'arène — **échoue (Premier contact)**

Run 48616325745, une tâche (`essais/outils/grandeurs.sh 1 10` : `tools/grandeurs.mjs --comparer` sur les graines 1 à 10
des 4 lieux, aux ancrages de chaque ligne des chroniques). 40 parties, 300 ancrages : Éveil, Le détour et La lampe 0
écart ; **Premier contact 13 écarts**, sur les graines 2, 3, 6, 7, 8, 9 et 10 (la graine 1, celle de `npm test`, n'en a
aucun) :
- `contact.cicatrices`, 10 écarts : l'écran rend x, y et rayon entiers (champ 28 de la trame, Int32), le monde le centre
  et le rayon réels (exemple, graine 2 au tic 2 700 : écran `{x:80, y:56, rayon:3}`, monde `{x:80.5, y:56.5,
  rayon:3.707}`). La ligne du § 5.8 donne « Champ 28 » pour définition : c'est `tools/grandeurs.mjs` qui ne passe pas par
  la même conversion, ou le champ qui perd la demi-cellule.
- `epingles`, 3 écarts (graines 6, 7 et 8 au tic 1 200) : une épingle de Morsure a le genre `null` à l'écran et `morsure`
  dans le monde : le champ 10 ne code pas le genre Morsure.

Aucune des deux causes n'est dans l'arène ; **au directeur** (lot I pour l'écran et la trame, L pour grandeurs.mjs).

### Hors des verdicts (dette déjà nommée, décision 90 g)

(a) et (b) de La lampe (décision 89 d), J2-02 a (décision 74) et les 6 essais de la dette ne sont pas jugés ici. La ligne
Curiosité forcée à 0 de J2-41 et la part privée de J2-33 à La lampe touchent la même cause que (a) ; elles sont jugées
comme leur critère l'écrit et renvoyées au directeur.

### Écarts de mesure (publiés)

- Une partie s'arrête à son issue (victoire ou défaite) ou à la durée du lieu, sans être prolongée après l'issue.
- Le détour : J2-38 et J2-41 lus avec la victoire au tic 6 290 (décision 87 c) ; les lignes de F3 de J2-41, écrites pour
  les fenêtres d'avant, sont publiées dans les deux lectures.
- Notions closes pour le joueur seul (l'expert privé) à Premier contact, la rivale s'en servant (J2-33, J2-41 sansCoupe).
- J2-40 : la structure « genre 2 type X » est lue à sa première apparition (événement premier ou naissance).

### Au directeur (nuit 1)

1. **J2-38, Premier contact, graine 5** (6 330 > 6 000) : proposition, dire si l'extinction d'Azur après 6 000 compte
   (la décision 86 la comptait) ; sinon J2-38 manque d'une graine sur 10.
2. **J2-40** : les trois chroniques datent le jeu d'avant les décisions 86 à 89 (Azur ne mord ni n'est entaillée au
   Scripté de Premier contact ; Delta absente, cœur affamé dès 539 et F1 jamais épuisé au Détour ; F1 révélé à 338 au lieu
   de 600 à La lampe). Le repli interdit de toucher la promesse : proposition, la passe de conception de l'acte I (J3)
   reprend les chroniques et les données ensemble ; d'ici là, J2-40 en dette nommée.
3. **J2-41** : Poussée et cran non nécessaires au Détour (le Scripté gagne 20 sur 20 sans l'une ou au Calme) ; pont de
   la brèche faible quel que soit le joueur (0 sur 20 au-dessus de 0,5·Dmax) ; Curiosité 0 annonce la lampe comme
   Curiosité 1 (cause de la dette a). Proposition : les trois lignes avec (a) et (b) à la passe de conception ; le calcul
   exact de Premier contact (1,25, φ) à refaire sur la règle du siège (décision 86) avant d'être jugé.
4. **J2-32** : experts sous 90 % à Éveil (72), au Détour (42) et à La lampe (74) ; novices hors bande au Détour (48,8 %),
   à Premier contact (84,6 %) et à La lampe (83,3 %). Proposition : avant tout repli de données, revoir l'expert sur
   l'objectif du Détour (il y joue moins bien que le novice), puis un pas de données par lieu, essayé sur
   `essais/batteries-j2` ; à Éveil, la décision revient au directeur (§ 2.4).
5. **J2-33** : seule Traiter tient ; cran, Poussée, Trancher, Morsure ne privent pas le novice ; Curiosité à 78,3 % pour
   80 ; Appel et Le détour manquent par la part « avec ». Même proposition que 3 et 4.
6. **J2-51** : cicatrices arrondies par le champ 28 et genre Morsure absent du champ 10 ; proposition, corriger
   `tools/grandeurs.mjs` (conversion du champ 28) et coder le genre Morsure dans le champ 10 (lot I), essai d'abord.

## Nuit 2 (tâche 9, suite, 10/12)

Même branche `essais/batteries-j2`, reprise de j2 à f4a40cb (l'arène de la suite) par la fusion 07d22e3 ; mêmes
machines (4 vCPU, 4 processus par tâche), même relevé par l'API. Les vagues 4 à 6 sont des **essais** de replis du § 2.4 :
le fichier `src/jeu/partie.js` de la seule branche d'essais lit trois variables d'environnement (`ESSAI_JETONS_DEPART`,
`ESSAI_PLAFOND_ACTE_I`, `ESSAI_REPLIS`) ; sans elles rien ne change, et rien de ce code n'entre dans j2.

| Vague | Run | Commit (essais) | Contenu | Tâches | Début et fin (UTC) | Heures-cœur | Charge (uptime, 1 min : min, médiane, max) |
|---|---|---|---|---|---|---|---|
| 1 | 48622330066 | cb973f2 | J2-35, fourche, 3 lieux × 20 graines | 15 | 18:57:14 – 18:59:47 | 0,777 | non relevée (la fourche n'imprime pas `uptime`) |
| 2 | 48625385640 | d784b53 | J2-34 (expert, charges fixes), J2-03 (permutée, tournée), J2-07, J2-26, J2-18 sur les 4 lieux (dont J2-19 a, J2-21, J2-23, J2-24, J2-02b), J2-13, J2-15 | 18 | 19:12:37 – 19:16:21 | 2,032 | 0,21 ; 4,52 ; 6,07 (36 relevés) |
| 3 | 48625466781 | 74344ac | J2-16 (dont J2-18 b, J2-22), J2-17, J2-25, J2-27, J2-53, J2-04 b, J2-12 a, J2-28 f | 17 | 19:13:02 – 19:29:28 | 3,374 | 0,08 ; 4,53 ; 6,76 (34) |
| 4 | 48629147777 | 5530f9b | essais E1 (Cadran, pas 1 : échange tournant), E2 (Veines), E3 (les deux) sur J2-16 et J2-17 ; E4 (Trésor, pas 1 : jetons de départ 3) sur J2-18 des lieux 2 à 4 et la vérification de La lampe | 19 | 19:31:31 – 19:35:50 | 2,066 | 0,11 ; 3,92 ; 6,09 (36) |
| 5 | 48629183135 | 230077f | essai E4 sur J2-35 (fourche, jetons de départ 3) | 15 | 19:31:42 – 19:35:53 | 0,822 | non relevée |
| 6 | 48630220349 | 892fb8f | essai E5 (Trésor, pas 2 : plafond de l'acte I 120 S, avec les jetons 3 du pas 1) sur J2-18 des lieux 2 à 4 et la vérification de La lampe | 4 | 19:36:56 – 19:40:21 | 0,455 | 0,07 ; 3,86 ; 4,18 (6) |
| **Nuit 2** | | | | **88** | | **9,53** | |

- Conclusions : `success` pour les vagues 1, 2, 3 et 5 ; `failure` pour 4 et 6, par la seule tâche du verdict de La lampe
  (`verif-lampe.mjs --verdict` sort en 1 quand une ligne manque : (a) et (b), dette nommée, et à la vague 6 la ruée). Toutes
  les tranches ont rendu `code=0`.
- **Plafond** (décision 59) : 4,66 (nuit 1) + 9,53 (nuit 2) = **14,2 heures-cœur** sur 40 : le plafond tient.
- **Relevés bruts** : `docs/v2/j2/batteries/n2-<critère>-run<run>.jsonl` (16 fichiers, 3 391 lignes) pour la base ;
  `n2e-<essai>-<critère>-run<run>.jsonl` (11 fichiers, 2 357 lignes) pour les essais. `node tools/arene.mjs --agreger
  docs/v2/j2/batteries/n2-J2-*-run4862538*.jsonl docs/v2/j2/batteries/n2-J2-*-run4862546*.jsonl` rend l'agrégat de la base ; `node tools/fourche.mjs --agreger` celui de
  J2-35 ; `node tools/verif-lampe.mjs --verdict` celui des vérifications de La lampe.
- **Outils** (j2) : `tools/arene-j2-suite.mjs` (les critères de la suite ; essai b432d79, vu en échec « Cannot find
  module », code f4a40cb) ; `tools/perf.mjs --automate scripte`, `tools/alloc.mjs --lieu`, `tools/desopt.mjs --lieu`
  (J2-43 a et b ; essai 0b7fb8a, vu en échec 3 sur 3 : « automate inconnu « scripte » », « option inconnue --lieu » ;
  code 7099a06).

### J2-34 Bande de l'Ouvrage — **manqué**

Place de référence, objectif Ouvrage, 6 000 tics, 100 graines par joueur. Expert : **0 victoire sur 100**, Wilson
[0 ; 0,037], bande 35 à 65 % : manqué. Charges fixes : 100 défaites sur 100 (« au plus 10 % » : tenu). Les 100 empreintes
finales sont identiques entre les deux variantes : l'expert n'émet jamais `regler` sur le cran (journal de la graine 1 :
appeler 7, remplacer 32, rappeler 1, pousser 3). Avancement final de 0,36 à 0,89 : 8 pôles reliés sur 9 au mieux.

Repli (§ 2.4, « Ouvrage : L* réglé par pas de 0,1 ») : **non essayé, parce qu'il ne peut rien**. La victoire exige les 9
pôles reliés, quel que soit L* (objectifs.js : `const tient = (r >= n ? 1 : 0) & cf & cl; … if (E.serie >=
EVALUATIONS_RONDE) { issue = 1; …`) ; aucune graine n'en relie 9. **Au directeur** (proposition plus bas).

### J2-03 Duel en miroir — **manqué**

duelMiroir, expert contre expert, 6 000 tics, 100 graines par batterie. Part de l'organisme 1 : permutée **96/100**,
Wilson [0,90 ; 0,98] ; tournée **94/100**, [0,88 ; 0,97] ; tous deux entièrement hors de [40 %, 60 %]. Diagnostic
(base non permutée, graines 1 à 3) : l'organisme 1 gagne 3 sur 3 ; il porte la souche 1, l'organisme 2 la souche 3.
Repli : **aucun** (§ 2.4 : « c'est un défaut de symétrie, à trouver et corriger », lots 0a et R). **Au directeur.**

### J2-07 Privé de Rétracter — **manqué**

Lieux 2 à 4, 20 graines appariées : les parties avec et sans `rendre` sont **identiques sur 20 graines sur 20** dans
chaque lieu (mêmes empreintes) : l'expert ne joue jamais `rendre`, l'écart vaut 0 (seuil 10 %). Aucun repli écrit.
**Au directeur** (l'expert, § 2.2).

### J2-26 Niches des crans — **manqué**

Expert, 20 graines appariées, réglage forcé et bloqué. Cran : meilleur score moyen au Détour cran 2 (égalité 2 et 4
départagée par la biomasse, 153 contre 138), à Premier contact cran 2, à La lampe cran 1 : **le cran 4 n'est meilleur
nulle part**. Curiosité à La lampe (scores moyens : 0 → 0,982, 1 → 1,041, 2 → 1,032) : la valeur 2 est la meilleure dans
15 graines sur 20 (75 % > 70 %), la valeur 1 dans 5 : manqué. Pas de repli (la ligne Curiosité ne déclenche aucun levier,
§ 2.4 ; le cran n'a pas de ligne). **Au directeur.**

### J2-18, J2-19 a, J2-21, J2-23, J2-24, J2-02b (parties de l'expert, 4 lieux × 100)

| Critère | Mesure | Seuil | Verdict |
|---|---|---|---|
| J2-18 a | 3 377 / 4 872 = **0,693** (Éveil 0,737 ; Détour 0,626 ; Premier contact 0,749 ; La lampe 0,702) | ≥ 0,8 | **manqué** |
| J2-18 c | suivies 300 tics / instant médian : Éveil 665 / 1 326 ; Détour 1 142 / 3 133,5 ; Premier contact 1 005 / 1 521 ; La lampe 565 / 2 848,5 | publication | publié |
| J2-19 a | 317 / 1 993 = **0,159** retour par Tronc annoncé | ≤ 0,2 | **tenu** |
| J2-21 | graines (sur 100) à 2, 4 et 6 types aux tics 1 200, 3 000 et 4 800 : Détour 58, 10, 3 ; Premier contact 96 (passe), 13, 1 ; La lampe 3, 0, 0 | 80 % (D13) | **manqué** (8 instants sur 9) |
| J2-23 | dépense / prélèvement, moyenne **0,585** | ≥ 0,5 | **tenu** |
| J2-24 | part repue : Détour **0,674** ; Premier contact 0,294 ; La lampe 0,055 | ≤ 0,3 par lieu | **manqué** (Détour) |
| J2-02b | 7 épisodes, 0 figé | ≤ 20 % | **tenu** |

Replis :
- **J2-18 a** (ligne « Seuils de détection » : règle de moyeu) : **non essayable** ; `replis.js` lève : « l'option moyeu
  attend son point d'appel dans veines.js (lot 0a), à l'arrêt du directeur ». **Au directeur.**
- **J2-21** : aucune ligne du § 2.4. Le repli de la décision 48 (declinLong 10) vise l'abondance de la Veine en déclin :
  il relève le seuil d'entrée, donc ne peut pas ajouter de types ; non essayé. **Au directeur.**
- **J2-24, repli Trésor** (chaque pas remesure J2-23 et J2-24 ; La lampe rejoue la nécessité et « Quand avancer »,
  décision 28 d) :

| Essai | J2-23 | J2-24 Détour / Premier contact / La lampe | J2-18 a | J2-21 (Détour, Premier contact, La lampe à 1 200 ; les autres instants) | Victoires de l'expert (Détour, Premier contact, La lampe) | La lampe rejouée (20 graines, 7 variantes) |
|---|---|---|---|---|---|---|
| Base | 0,585 | 0,674 / 0,294 / 0,055 : manqué | 0,693 | 58, 96, 3 ; tous sous 80 | 42, 91, 74 | (vérification de la décision 89) |
| E4, pas 1 : jetons 3 | 0,596 | 0,658 / **0,328** / 0,115 : manqué | 0,699 | 59, 99, 60 ; tous sous 80 | 41, 94, 74 | j233, j215, j238, ruée, avance5400, (c) tiennent ; (a), (b) manquent (dette) ; J2-15 : 0,354 sans parade, 0,0085 avec |
| E5, pas 2 : jetons 3 et plafond 120 S | **0,631** | **0,232 / 0,023 / 0,001 : tenu** | 0,705 | 65, 99, 60 ; tous sous 80 | 56, 96, 72 | **ruée 15/20 (seuil 16) : manqué** ; j233 (18/20), j215, j238 (20/20 avant 6 000), avance5400 (20/20), (c) tiennent ; (a), (b) manquent (dette) ; J2-15 : 0,347 sans parade, 0,006 avec |

  Le pas 1 fait manquer Premier contact (0,328), qui tenait. Le pas 2 tient J2-23 et J2-24 sur les trois lieux, mais
  rompt la ligne « Quand avancer » de J2-41 à La lampe (la ruée : 15 sur 20) : par la décision 28 d, **le directeur
  tranche avant la suite** ; le pas 3 (dépenses du lieu) est le sien. J2-19 a reste tenu (avec les parties d'Éveil de la base, comme la ligne Base et la colonne J2-18 a : 0,159 à la base,
  0,156 au pas 1, 0,141 au pas 2 ; lieux 2 à 4 seuls : 0,177, 0,170 et 0,154),
  J2-02b aussi (9 épisodes, 0 figé, aux deux pas). Les jetons portent La lampe de 3 à 60 graines sur 100 à 2 types au
  tic 1 200 (J2-21), sans changer le verdict.

### J2-13, J2-15 — **tenus**

- J2-13 (parties) : 9 parties du Scripté, aucun manque de matière, pire écart d'arrondi relevé 1,46 (aucun manque : monde, bilan, lignes, surplus, arrondi, échanges).
- J2-15 (batterie, refondée par la décision 89 c) : sans parade, moyenne 0,358 (n 95) ; avec parade, 0,0106 (n 98) ; sans
  lampe 7 parties sur 200.

### J2-35 Densité de décisions — **manqué**

Fourche, 20 graines par lieu : Le détour densité **0** (11 fenêtres), Premier contact **0,333**, La lampe **0,111** ;
trous de plus de 90 s dans 20, 11 et 20 graines. Repli (§ 2.4 : « Événements plus tôt dans le lieu, départs plus riches,
jetons de départ entre 2 et 3, plafond de jetons 6 ») : jetons de départ 3 essayés (vague 5, E4) : Le détour 0 (11
fenêtres), Premier contact 0,25 (8 fenêtres, 2 comptent), La lampe 0,444 (9 fenêtres, 4 comptent) ; trous dans 20, 17 et
20 graines : **toujours manqué**. Le plafond de jetons vaut déjà 6 (`JETONS_MAX = 6`, corps.js) ; les événements plus tôt
et les départs plus riches sont des données de lieu à concevoir : **au directeur**.

### J2-16, J2-17, J2-18 b, J2-22 (expert, place de référence) — **manqués**

| Essai | J2-16 Calme ponts (≥ 0,95) | Franc boucles (≥ 1) | Fort boucles (≥ 3) / ponts (≤ 0,85) | J2-18 b Boucle médiane (≥ 900) | J2-22 α médian ([2,5 ; 3,3]) | J2-17 a sans coupe (≥ 0,10) / avec (≥ 0,15) | J2-17 b plus longue suite (≥ 5) | Heures-cœur |
|---|---|---|---|---|---|---|---|---|
| Base | 0,999 | 0,01 | 0,01 / 0,999 | 330 (197 Boucles) | 3,507 (61 graines avec α) | −0,306 / +0,520 | 4,6 | (vague 3) |
| E1, échange tournant | 0,997 | 0,02 | 0,04 / 0,993 | 370 | 3,82 | −0,348 / +0,528 | 4,6 | 0,541 |
| E2, Veines (Dmax 1 200, Qh 3) | 0,999 | 0,04 | 0,06 / 0,994 | 380 | 4,16 | −0,297 / +0,341 | 4,8 | 0,524 |
| E3, les deux | 0,999 | 0,01 | 0,04 / 0,994 | 390 | 4,15 | −0,317 / +0,425 | **6,05** | 0,441 |

Les replis Cadran puis Veines (options de la tâche 6 de 0b, allumées par `ESSAI_REPLIS`) ne tiennent ni J2-16, ni J2-18 b,
ni J2-22 ; J2-17 b ne tient qu'avec les deux, J2-17 a (sans coupe) jamais. Aucun n'est proposé à j2. **Au directeur.**

### J2-25 Aperçus des réglages — **manqué**

Cas tirés sur les lieux 2 à 4 (100 graines, état au pouls tiré par hash32(graine, 25)) ; part des cas dans la tolérance :
cran 1 0,50, cran 2 0,37, cran 4 0,30 ; Curiosité 0 0,363, 1 0,487, 2 0,39 ; Garde 0,45 0,33, 0,6 0,47, 0,8 0,817 ; aucun
réglage n'atteint 95 %. Aucune ligne du § 2.4. **Au directeur** (lot 0b pour les aperçus).

### J2-27 Allèles de la première pioche — **manqué** (2,068 heures-cœur)

- (a) niche ≥ 10 % sur un des lieux 2 à 4 : tenue par fidèle, fermentation et charognard seulement ; 8 allèles manquent.
- (b) signature : arythmie et fermentation manquent, les autres tiennent.
- (d) Plasticité (sur les parties de b) : maillée 0,012, fidèle 0,017, tranchante 0,053, toutes sous 0,15 ; Rythme et
  Largeur rappelés du lot E (`docs/v2/j2/alleles.md`).
- Repli (§ 2.4, « Allèles ») : recalibrage par le lot E, retrait arrêté par le directeur : **au directeur et au lot E**.

### J2-53 Carnet de l'acte I — **manqué**

20 campagnes du Symbiote, 20 du Prédateur. Symbiote : 13 campagnes finies ; sort final épargnée 13, dévorée 1, aucun 6.
Graine 1 : la page de La lampe dit « Elle a dévoré la bleue. Dévoré. », Azur étant morte de Morsures avant d'être à merci :
« dévor » paraît dans une page du Symbiote. Prédateur : aucune page avec « épargn ». Pas de ligne au § 2.4 : **au
directeur** (le texte d'une mort d'Azur hors merci, lot I).

### J2-04 b, J2-12 a (Premier contact) — **tenus**

J2-04 b : 3 graines, 0 écart. J2-12 a : 0 Boucle, 0 naissance à deux arcs sur 3 287 naissances.

### J2-28 f Plasticité (La lampe) — **manqué**

Signe de ΔD prédit sur : maillée 0,628, fidèle 0,557, tranchante 0,836 des arêtes (seuil 0,9). Pas de ligne au § 2.4 :
**au directeur** (lot E pour l'aperçu).

### J2-43 a, b, e (Scripté, graine 1, lieux 2 à 4) — conteneur, **sous charge**, hors fenêtre P12

(a) `nice -n 19 node tools/perf.mjs --lieu <lieu> --automate scripte --graine 1 --executions 3` ; charge avant et après :
Le détour 0,27 / 0,38, Premier contact 0,38 / 0,48, La lampe 0,48 / 0,71. Tous les tics ont un corps de moins de 2 000
cellules.

| Lieu | Tics | Moyenne | p99 | Pire | Sans marque : p99 / moyenne | Sans marque : pire | Pic | Verdict |
|---|---|---|---|---|---|---|---|---|
| Le détour | 6 300 | 0,348 ms | 0,909 | 6,109 | 2,846 | 3,258 | tic 1 | tient |
| Premier contact | 7 200 | 0,469 | 1,808 | 7,606 | 1,571 | 3,879 | tic 2 | tient |
| La lampe | 7 200 | 0,299 | 0,665 | 6,012 | 2,321 | 3,422 | tic 1 | tient |

**Tenu sous charge** ; le verdict reste au banc (fenêtre P12).

(b) `nice -n 19 node --expose-gc tools/alloc.mjs --lieu <lieu> --chauffe 2000 --tics 5000 --profil 0` (la partie du
Scripté rejouée par son journal ; rejeu fidèle sur les trois lieux ; 0 ramassage) :

| Lieu | Octets sur 5 000 tics | Seuil | Par tic | Premiers allocateurs (`--chauffe 2000 --tics 1500 --profil 1`) |
|---|---|---|---|---|
| Le détour | 5 991 280 | 85 200 (84 événements du corps, 59 des structures) | 1 198 | chaine (lignes.js:17) 332,6 o/tic ; sommerSegment (tableau.js:115) 91,4 ; hasOwnProperty 45,2 ; renommer (suivi.js:189) ; crediterTresor (coeur.js:214) |
| Premier contact | 3 110 072 | 59 848 | 622 | — |
| La lampe | 5 145 504 | 66 896 | 1 029 | sectionSegment (extraction.js:479) 128,7 ; chaine 99,6 ; prixExpression (expression.js:42) 39,7 ; fourches (carrefours.js:62) 36,2 |

Désoptimisations après le tic 1 000 (`nice -n 19 node tools/desopt.mjs --lieu <lieu> --tics <durée>`) : Premier contact
(7 200 tics, merci et Traiter compris) **13** (chevauchement, etapeContacts, ecrireJ2, lireStructures, evaluerMercis,
etapeLieu, finirMercis, evaluer, etapeObservateur, naissanceCicatriceEtAzur, naissances) ; Le détour (6 300) **41**,
surtout ecrireTrame au tic 3 900 ; La lampe (7 200) **53**, dont une vague « wrong map » au tic 1 800. **(b) manqué** sur
les trois lieux (allocation et désoptimisations). Aucun repli (§ 2.4, J2-43a : « l'échec est publié ») : **au directeur**,
avec les allocateurs ci-dessus pour le lot 0b (structures) et 0a (coeur.js).

(e) Coût d'une partie relevé sur les machines de GitHub (s par partie, nuits 1 et 2) contre la table du § 2.1 : Éveil 1,6
à 3,0 (table 4,8 à 7,2) ; Le détour 4,9 à 6,6 (5,5 à 8,3) ; La lampe 3,7 à 6,5 (7,2 à 10,8) ; Premier contact 4,8 à 10,5
(9,4 à 14) ; place de référence 4,2 à 5,9 par 600 s de jeu (3 à 4,5 par 300 s) ; duel 6,9 (9,6 à 14,4) ; campagne 17,3.
Les budgets du téléphone ne se mesurent pas ici (pas de téléphone ni de banc) : **non mesuré** pour cette part.

### Choix et écarts de mesure (nuit 2, publiés)

- J2-03 : la victoire du duel est l'objectif 6 « duel » du § 3.10.9 ; un nul compte un demi (aucun nul relevé).
- J2-34 : les charges fixes sont jugées sur leurs défaites (100 sur 100), lues comme « au plus 10 % » de victoires.
- J2-26 : la Curiosité est jugée sur les données actuelles de La lampe (la vérification du § 4.5 n'est pas tenue : (a) et
  (b) en dette nommée).
- J2-25 : l'état est celui de la fin du pouls tiré ; les branches jouent 600 tics sans autre commande.
- La pioche de La lampe est fermée par la carte 0 quand elle s'ouvre (J2-53, J2-28 f, alloc et desopt).
- J2-12 a : Premier contact joué par l'inerte, prolongé au-delà de l'issue.
- J2-53 : le carnet est lu sur les campagnes jouées par le Scripté de chaque lieu.
- J2-43 b : `alloc.mjs --lieu` rejoue la partie du Scripté par son journal (le Scripté hors de la boucle mesurée) ; le
  rejeu est vérifié par l'empreinte.

### Au directeur (nuit 2)

7. **Trésor (J2-24)** : le pas 2 (jetons 3, plafond 120 S) tient J2-23 et J2-24 sur les trois lieux mais fait manquer la
   ruée de La lampe (15 sur 20 pour 16). Proposition : trancher par la décision 28 d entre (i) adopter le pas 2 et
   reprendre la ligne « Quand avancer » avec (a) et (b) à la passe de conception, ou (ii) le pas 3 (dépenses du Détour, seul
   lieu manqué au pas 1 avec Premier contact à 0,328), essayé sur `essais/batteries-j2`.
8. **J2-34** : l'Ouvrage ne se gagne pas (8 pôles sur 9 au mieux) et le repli L* ne touche pas la victoire. Proposition :
   revoir l'expert sur l'objectif Ouvrage (il ne règle jamais le cran) avant tout changement de la place.
9. **J2-03** : défaut de symétrie (96 et 94 % pour l'organisme 1, souches 1 et 3) : proposition, rendre la même souche aux
   deux organismes de duelMiroir, puis chercher l'avantage restant (lots 0a et R).
10. **J2-07, J2-26 (cran 4), J2-16, J2-17, J2-18 b, J2-22** : l'expert ne rend jamais et ne choisit pas les crans qui font
    les boucles ; les replis Cadran et Veines n'y suffisent pas. Proposition : une passe de l'expert (§ 2.2 : Rétracter,
    cran) avant tout repli de données, puis rejouer ces six critères.
11. **J2-18 a** : la règle de moyeu attend son arrêt (point d'appel dans veines.js, lot 0a) ; proposition, l'arrêter et
    l'essayer sur la branche d'essais.
12. **J2-21, J2-25, J2-28 f, J2-53** : sans ligne de repli ; propositions : J2-21 au lot 0b avec J2-18 a (même cause : peu
    de structures durables) ; J2-25 et J2-28 f, revoir les aperçus (0b, E) ; J2-53, un texte de mort d'Azur hors merci
    (lot I).
13. **J2-35** : jetons 3 sans effet utile ; proposition, les événements plus tôt et les départs plus riches à la passe de
    conception de l'acte I, avec J2-40 et J2-41.
14. **J2-27** : au lot E (recalibrage), retrait au directeur.
15. **J2-43 b** : allocation 52 à 77 fois au-dessus du seuil (622 à 1 198 octets par tic pour 256) et désoptimisations tardives ; proposition, les allocateurs
    publiés ci-dessus (chaine, sommerSegment, sectionSegment, renommer, crediterTresor) aux lots 0b et 0a, puis remesure.

## Critères portés par L : état à la fin de la nuit 2

« Tenu sous charge » : mesuré au conteneur, verdict au banc (fenêtre P12). Les essais npm cités sont ceux de `npm test`
à 7099a06 (1 405 essais, 1 399 passent ; les 6 échecs sont ceux de la dette nommée).

| Critère | État | Preuve |
|---|---|---|
| J2-02b | tenu | 7 épisodes, 0 figé (nuit 2, vague 2) ; essais « J2-02 b, relevé » |
| J2-03 | manqué | 96/100 et 94/100 pour l'organisme 1 |
| J2-04b | tenu | 3 graines, 0 écart (vague 3) |
| J2-07 | manqué | avec et sans rendre identiques, 20/20 graines |
| J2-10 (d) | tenu | essai « J2-10 d : Épargner exécuté au tic ≡ 52 … » (npm test) |
| J2-12a | tenu | 0 Boucle, 0 naissance à deux arcs (vague 3) |
| J2-13 (parties) | tenu | 9 parties, aucun manque, pire 1,46 |
| J2-14f | tenu | essai « J2-14 (f) : Azur dévorée à Premier contact … » (npm test) |
| J2-15 (batterie) | tenu | 0,358 sans parade, 0,0106 avec |
| J2-16 | manqué | Franc 0,01 boucle ; Fort 0,01 et 0,999 ; replis Cadran, Veines essayés |
| J2-17 | manqué | (a) sans coupe −0,306 ; (b) 4,6 ; replis essayés |
| J2-18 | manqué | (a) 0,693 ; (b) 330 tics ; (c) publié |
| J2-19 (a) | tenu | 0,159 |
| J2-21 | manqué | 8 instants sur 9 sous 80 % |
| J2-22 | manqué | 3,507 |
| J2-23 | tenu | 0,585 |
| J2-24 | manqué | Détour 0,674 ; tenu à l'essai E5, qui casse la ruée de La lampe (au directeur) |
| J2-25 | manqué | aucun réglage à 95 % |
| J2-26 | manqué | cran 4 jamais meilleur ; Curiosité 2 à 75 % |
| J2-27 (a) | manqué | 3 allèles sur 11 tiennent (b et d publiés, manqués) |
| J2-28f | manqué | 0,628, 0,557, 0,836 pour 0,9 |
| J2-32 | manqué | nuit 1 |
| J2-33 | manqué | nuit 1 |
| J2-34 | manqué | expert 0/100 |
| J2-35 | manqué | densités 0 ; 0,333 ; 0,111 ; repli jetons 3 essayé |
| J2-36 | tenu | nuit 1 |
| J2-37 | tenu | essais « J2-37 » (7, npm test) |
| J2-38 | manqué | nuit 1 (Premier contact, graine 5) |
| J2-39 | tenu | nuit 1 |
| J2-40 | manqué | nuit 1 ; proposé en dette nommée (au directeur, nuit 1) |
| J2-41 | manqué | nuit 1 (5 lignes sur 12 jugées) |
| J2-43 (a) | tenu sous charge | moyennes 0,30 à 0,47 ms, pires 6,0 à 7,6 ms |
| J2-43 (b) | manqué | 3,1 à 6,0 Mo pour 60 à 85 ko ; 13 à 53 désoptimisations après le tic 1 000 |
| J2-43 (e) | publié pour la table ; non mesuré pour les budgets du téléphone | coûts relevés par critère, nuits 1 et 2 |
| J2-43 (g) | tenu sous charge | lot-l.md : moyenne 2,00 ms, pire 3,45 ms à 5 000 cellules |
| J2-46 (état de campagne) | tenu | essais « J2-46 » (npm test) |
| J2-50 | tenu | essais « J2-50 » (npm test) |
| J2-51 (passage d'arène) | manqué | nuit 1 (champ 28, genre Morsure du champ 10) |
| J2-52 | tenu | essais « J2-52, detour / contact / lampe » (npm test) |
| J2-53 (campagnes) | manqué | « dévor » dans une page du Symbiote (graine 1) |
| (a) et (b) de La lampe, J2-02 a | dette nommée | décisions 89 d et 74 ; (a) et (b) rejouées aux essais E4 et E5 : manquent toujours ; J2-02 a non rejouée |

## Corrections après contre-épreuve

Contre-épreuve : `docs/v2/j2/contre-batteries.md` (31c4f13, renvoyée pour un défaut majeur et quatre mineurs). Chaque
défaut a été rejoué avant d'être corrigé ; les mutations l'ont été dans une copie jetable (`git worktree add --detach
/home/user/mut-l2`, remise à zéro par `git checkout -- .` après chacune), contre les essais neufs, sous `nice -n 19`.

| Défaut | Reproduction | Correction | Preuve |
|---|---|---|---|
| 1, majeur : les essais de l'arène ne gardent pas la valeur des verdicts | rejoué : la garde de première occurrence de `suiviChronique` est rendue redondante par le compteur (`++vus[a] === rang`) ; la retirer seule ne change rien (Le détour, graine 1 : `coeurAffame` 539, comme le relevé). Les chiffres du rapport (539 → 4 139, 2 341 → 4 415, 3 681 → 6 201) sortent quand le compteur est relâché aussi (`++vus[a] >= rang`) : c'est cette mutation, « chaque occurrence écrase la précédente », qui est gardée ici | essais neufs (cd42fa0), vus en échec (« horsSeuil30 » absent, « J2.suiviChronique is not a function »), puis 1101f88 (`suiviChronique` exporté, clé renommée) | voir la table des mutations |
| 4, mineur : `horsSeuil15` pour un seuil de 30 % | lu dans `agregerJ2` | clé `horsSeuil30` (1101f88) ; l'essai sur lignes fixées la lit | essai « agregerJ2 sur des lignes fixées » |
| 2, mineur : J2-19 a, deux bases mêlées | `node tools/arene.mjs --agreger` : avec les 100 parties d'Éveil de la base, 0,159 (base), 0,156 (pas 1), 0,141 (pas 2) ; lieux 2 à 4 seuls, 0,177, 0,170, 0,154 | phrase récrite sur une base (avec Éveil, comme la ligne Base et la colonne J2-18 a, qui comptent Éveil : 0,699 et 0,705), l'autre publiée à côté | section « J2-18, J2-19 a … » |
| 3, mineur : « 4 essais » | `grep -c "^test(" tests/arene-j2.test.mjs` : 5 à 31c4f13, 9 après cd42fa0 | « 5 essais à la nuit 1, 9 depuis les corrections » | section « L'arène du J2 » |
| 5, mineur, branche d'essais : `resume.cjs` compte deux fois la fourche | lignes `base` du run 48622330066 : 0,776 heure-cœur, toutes les lignes : 1,372 | sur `essais/batteries-j2` : essai `tests/essais-resume.test.mjs` (84a5b6b, vu en échec : 4 parties, 0 victoire, 170 s au lieu de 2, 1, 100), puis ae3bd5b : seules les lignes `base` comptent (temps, parties, victoires lues sur `issue`) ; rejoué sur les relevés : 0,776 et 0,822 heure-cœur. Poussé avec `[skip ci]` : aucun run lancé (`gh api …/actions/runs?branch=essais/batteries-j2` : le dernier reste 892fb8f) | essais de la branche |
| Relevé par les essais neufs, hors de la contre-épreuve : en-tête de J2-41 | l'agrégat de la nuit 1 (et la table de la section) donne 12 lignes jugées, 7 passent, 5 échouent, plus 3 lectures publiées sans seuil et la ligne Trancher et Morsure non calculée ; l'en-tête écrivait « 6 lignes sur 14 », la contre-épreuve « 8 passent, 6 échouent » | « 5 lignes sur 12 jugées » (en-tête et état final) ; verdict inchangé (échoue) | essai « agregerJ2 sur les relevés de la nuit 1 » |

Les essais neufs :
- `tests/arene-j2.test.mjs` : « agregerJ2 sur des lignes fixées » (Premier contact gagné à 6 330, hors du seuil, et à
  5 999, dedans ; Le détour au tic 6 290 ; La lampe qui perd une graine ; J2-40 à 30 % bornes comprises, absent compté
  hors seuil ; J2-33, la part privée compte les défaites ; J2-36, garde-fou à 7 sur 10 refusé et à 8 sur 10 tenu) ;
  « suiviChronique » (première occurrence, deuxième annonce au rang 2, l'autre organisme ignoré) ; « agregerJ2 sur les
  relevés de la nuit 1 » (les verdicts et les chiffres publiés plus haut) ; « des parties gagnées entières » (Éveil, le
  Scripté par `jouerLieu` et l'expert graine 4 par `jouerTranche` ; Premier contact graine 3 et La lampe graine 4, le
  Scripté de J2-38) : `ticGagne` entier égal au tic de l'issue, score au-dessus de 1, égal à 1 + (fin − t_v)/fin, la
  chronique date la victoire, et chaque ligne est celle des batteries de la nuit 1, temps mis à part.
- `tests/arene-j2-suite.test.mjs` : « agregerSuite sur les relevés de la nuit 2 » (J2-34, J2-26, J2-03, J2-07, J2-18 a,
  J2-19 a, J2-21, J2-23, J2-24, J2-02b, J2-13, J2-15, J2-16, J2-18 b, J2-22, J2-17, J2-25, J2-27, J2-53, J2-04 b,
  J2-12 a, J2-28 f, valeurs de la section Nuit 2).
- Aucun essai existant n'est modifié ni retiré ; les deux en-têtes de fichier gardent leur texte, une note précède les
  essais neufs.

Mutations (copie jetable, essais neufs de l'arène ou de la suite) :

| Mutation | Où | Essais neufs |
|---|---|---|
| Signe : `l.ticGagne < 6000` devient `> 6000` (celle du rapport) | `agregerJ2`, J2-38 | **prise** : 2 échecs (lignes fixées, relevés de la nuit 1) |
| Ordre : `if (etatPartie(P).etat !== 'enCours') break;` juste après `avancerPartie` (celle du rapport) | `jouerLieu` | **prise** : « des parties gagnées entières » échoue |
| Oubli d'état, telle qu'écrite au rapport : `tics[c.nom] === null &&` retiré seul | `suiviChronique` | équivalente (aucun effet : le compteur garde déjà la première occurrence) ; 4 sur 4 passent |
| Oubli d'état, celle qui rend les chiffres du rapport : garde retirée et `++vus[a] >= rang` | `suiviChronique` | **prise** : 2 échecs (« suiviChronique », parties gagnées : chronique de Premier contact) |
| La part privée de J2-33 compte les victoires | `agregerJ2` | **prise** : 2 échecs |
| Garde-fou de J2-36 à 7 sur 10 | `agregerJ2` | **prise** : lignes fixées |
| J2-24 : `s.moyenne <= 0.3` devient `>= 0.3` | `agregerSuite` | **prise** |
| J2-03 : les extinctions comptent leur contraire | `agregerSuite` | **prise** |
| Témoin : « porter à 240 » avant « échoue » | `regleBande` | prise par l'essai D13 existant |

Coût dans `npm test` : les deux fichiers de l'arène passent de 5 + 5 à 9 + 6 essais ; dans `nice -n 19 npm test` (sous
charge), les essais neufs prennent 7,6 s (parties gagnées), 44 ms (nuit 2), 10 ms (nuit 1), 3 ms et 0,5 ms.

`nice -n 19 npm test` à 1101f88 : 1 410 essais, 1 404 passent ; les 6 échecs sont la dette nommée (coupe de tronc
contournée, vraie boucle, exploration clairsemée, les deux famines du tiers lointain, « trésor : à deux nutriments … base
de non-régression prise à 05807ab »), rejoués seuls : les mêmes 6 échouent, aucun autre ; 8 min 18 s sous charge. Le R2
n'est pas paru. `nice -n 19 npm run verifier` : « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ;
vérification : 181 fichiers, syntaxe correcte ».

## Nuit 3 (décision 91 b : passe de l'expert, J2-43 b, J2-80)

Même branche `essais/batteries-j2`, fusion de j2 à 4a4cf65 (ee2e34c) ; mêmes machines (4 vCPU, 4 processus par tâche),
même relevé par l'API (`releve-essais.sh RUN DOSSIER`). Les variables d'essai de la branche (`ESSAI_*`) ne sont posées par
aucune tâche de la nuit 3 : le code joué est celui de j2.

| Vague | Run | Commit (essais) | Contenu | Tâches | Début et fin (UTC) | Heures-cœur |
|---|---|---|---|---|---|---|
| 1 | 48694055722 | bb80d2d | J2-34, J2-03 (4 batteries), J2-07, J2-26, J2-16 (dont J2-18 b, J2-22), J2-17, J2-18 sur les 4 lieux (dont J2-19 a, J2-21, J2-23, J2-24, J2-02b), J2-32, J2-36, J2-38, J2-39, J2-80 | 64 | 01:55:43 – 02:03:25 | 4,631 |
| 2 | 48696586848 | f3115b5 | J2-03 avec la même souche, graines 101 à 240 (D13 : « porter à 240 ») | 4 | 02:14:54 – 02:17:05 | 0,430 |
| **Nuit 3** | | | | **68** | | **5,061** |

- Conclusions : `success` pour les deux runs ; toutes les tranches ont rendu `code=0`.
- **Plafond** (décision 59) : 4,66 + 9,53 + 5,06 = **19,25 heures-cœur** sur 40 : le plafond tient.
- **Relevés bruts** : `docs/v2/j2/batteries/n3-<critère>-run<run>.jsonl` (13 fichiers, 3 810 lignes). `node tools/arene.mjs
  --agreger docs/v2/j2/batteries/n3-*.jsonl` rend l'agrégat (une ligne agregerJ2, une ligne agregerSuite). Les verdicts
  J2-33, J2-40 et J2-41 que cette commande imprime aussi ne valent rien ici : leurs batteries n'ont pas été rejouées
  (ils se lisent sur les parties de J2-32 et J2-38 sans leurs variantes propres).
- **Essai** qui lie `npm test` aux relevés : « décision 91 (b) : agregerSuite et agregerJ2 sur les relevés de la nuit 3 »
  (`tests/arene-j2-suite.test.mjs`, 5e1c33e, vu en échec sans les relevés) ; l'essai de la nuit 2 reste tel quel.

### Avant et après, critère par critère

« Avant » : nuit 2 (vague 2 ou 3, runs 48625385640 et 48625466781) pour les critères de la suite, nuit 1 pour J2-32,
J2-36, J2-38, J2-39 (entre la nuit 1 et la nuit 3, les lots de la décision 91 (a) ont aussi changé le Scripté : J2-38 n'est
pas un effet de la passe de l'expert).

| Critère | Avant | Après (nuit 3) | Verdict |
|---|---|---|---|
| J2-34 Bande de l'Ouvrage | expert 0/100 ; charges fixes 100 défaites ; empreintes identiques 100/100 | expert **0/100** (Wilson [0 ; 0,037]) ; charges fixes 100 défaites ; empreintes identiques **94/100** ; avancement moyen 0,562 → 0,464 | **manqué** |
| J2-03 Duel en miroir | 96/100 (permutée), 94/100 (tournée), souches 1 et 3 | souches 1 et 3 : 46/100, 47/100 (porter à 240) ; **même souche : 128/240 = 0,533 ([0,470 ; 0,595]), 111/240 = 0,4625 ([0,401 ; 0,526])** | **tenu** (les deux batteries jugées, décision 91 b ; même souche : une course, sans contact ni merci) |
| J2-07 Privé de Rétracter | parties identiques 20/20 dans chaque lieu, perte 0 | perte (M_avec − M_sans)/M_avec : Détour **−0,288**, Premier contact **−0,056**, La lampe **+0,128** ; identiques 1, 1, 4 | **manqué** (Détour, Premier contact) |
| J2-26 Niches des crans | meilleurs crans 2, 2, 1 ; Curiosité 2 meilleure 15/20 | meilleurs crans **2, 2, 1** (le cran 4 nulle part) ; Curiosité 1 meilleure 9, 2 meilleure 11 : **tenue** | **manqué** (cran 4) |
| J2-16 | Calme ponts 0,999 ; Franc 0,01 boucle ; Fort 0,01 / 0,999 | Calme 0,998 ; Franc **0,01** ; Fort **0,03** / 0,996 | **manqué** |
| J2-18 b | 197 Boucles, vie médiane 330 tics | **119** Boucles, vie médiane **140** tics, 38 graines sans Boucle | **manqué** |
| J2-22 | α médian 3,507 (61 graines) | **3,441** (60 graines) | **manqué** |
| J2-17 | (a) sans coupe −0,306, avec +0,520 ; (b) 4,6 | (a) **−0,315** / +0,443 ; (b) **5,5** (tenu) | **manqué** ((a) sans coupe) |
| J2-18 a | 0,693 | **0,621** (Détour 0,493) | **manqué** |
| J2-19 a | 0,159 | 0,141 | tenu |
| J2-21 | Détour 58, 10, 3 ; Premier contact 96, 13, 1 ; La lampe 3, 0, 0 | Détour 55, 3, 0 ; Premier contact 97, 5, 0 ; La lampe 3, 0, 0 | **manqué** |
| J2-23 | 0,585 | 0,588 | tenu |
| J2-24 | Détour 0,674 ; Premier contact 0,294 ; La lampe 0,055 | Détour **0,725** ; Premier contact **0,354** ; La lampe 0,081 | **manqué** (Détour ; Premier contact passe au-dessus de 0,3) |
| J2-02b | 7 épisodes, 0 figé | 11 épisodes, 0 figé | tenu |
| J2-32 | novice 138/240, 117/240, 203/240, 200/240 ; expert 72, 42, 218/240, 74 | novice 61, 49, 87, 85 ; expert **72, 29, 89, 79** (sur 100) | **manqué** |
| J2-36 | 100, 86, 82, 80 | 100, 82, 86, 80 ; garde-fou 10, 9, 9, 9 | tenu |
| J2-38 | Premier contact graine 5 hors seuil | 10 sur 10 dans chaque lieu ; 98/98, 90/84, 93/91 | **tenu** |
| J2-39 | 0 victoire sur 30 | 0 sur 30 | tenu |
| J2-80 | jamais joué | voir ci-dessous | **manqué** (Premier contact) |

### J2-80 Gradient de compétence — **manqué (Premier contact)**

Run 48694055722, 20 graines par automate et par lieu (0,316 heure-cœur). Victoires sur 20 (Wilson à 95 %) :

| Lieu | Inerte | Aléatoire | Naïf | Scripté | Ordre (à une graine près) | Scripté ≥ 18 | Naïf perd ≥ 6 | Aléatoire perd ≥ 14 |
|---|---|---|---|---|---|---|---|---|
| Le détour | 0 ([0 ; 0,161]) | 4 ([0,081 ; 0,416]) | 6 ([0,145 ; 0,519]) | 20 ([0,839 ; 1]) | oui | oui | oui (14) | oui (16) |
| Premier contact | 0 ([0 ; 0,161]) | 8 ([0,219 ; 0,613]) | 15 ([0,531 ; 0,888]) | **17** ([0,640 ; 0,948]) | oui | **non** | non (5) | **non (12)** |
| La lampe | 0 ([0 ; 0,161]) | 3 ([0,052 ; 0,360]) | 10 ([0,299 ; 0,701]) | 20 ([0,839 ; 1]) | oui | oui | oui (10) | oui (17) |

Le naïf perd au moins 6 graines dans deux lieux (Le détour, La lampe) : la ligne tient. Manquent, à Premier contact
seulement : le Scripté (17 sur 20, comme 90 sur 100 à J2-38, dont 84 avant 6 000) et l'aléatoire, qui gagne 8 graines.
La décision 36 interdit de recaler une donnée pour ce seul critère : **au directeur** (lot-d91b.md).

### J2-03 : le biais qui reste et sa cause

- Le biais de la nuit 2 (96 et 94 % pour l'organisme 1) venait de l'expert : la base de ΔA (estimerAvancement de « rien »)
  était celle de l'organisme 1 pour les deux experts (4c93b87 la prend par organisme). Avec cette seule correction, les
  souches 1 et 3 donnent 46 et 47 sur 100.
- La souche ne joue plus : entre les batteries à souches 1 et 3 et celles à la même souche, le vainqueur est le même dans
  **98 graines sur 100** (permutée comme tournée), alors qu'aucune empreinte n'est identique.
- **Ce que mesure « même souche » : une course** (ajouté après contre-épreuve). Deux organismes de même souche ne se
  touchent pas : ni contact, ni Morsure qui morde, ni merci (décision 52 ; commentaire de `sceneDuelMiroir`, scenes.js :
  « deux organismes de même souche ne se touchent pas : la partie est alors une course »). La symétrie que J2-03 tient
  ici est celle d'une course, jugée à la biomasse au tic 6 000 ; le duel avec contact reste mesuré par les batteries à
  souches 1 et 3 (46 et 47 sur 100), que la décision 91 (b) ne fait pas juger.
- Ce qui reste : part de la biomasse finale de l'organisme 1, permutée **0,5185** (IC 95 % [0,4997 ; 0,5373]), tournée
  **0,4893** ([0,4689 ; 0,5098]) ; victoires 0,533 et 0,4625. Le signe change avec la disposition : l'écart suit la
  place sur la carte, pas le numéro de l'organisme. Sa cause n'est pas établie (hypothèses publiées, non mesurées :
  l'anisotropie de la maille, `bruitLongueur`, et l'ordre de parcours des cellules) ; l'écart entre les deux
  dispositions (0,07 sur 240 parties chacune) est dans le bruit (z ≈ 1,55).

### J2-07, J2-32 : ce que coûte `rendre` au Détour

Les parties de J2-07 **sans** `rendre` rendent exactement celles **avec** de la nuit 2 (même matière moyenne : 466,4 ;
499,7 ; 122,7 aux trois lieux) : hors `rendre`, la passe de l'expert ne change pas ses parties des lieux 2 à 4 (J2-43 b
ne les change pas non plus). Tout l'écart vient donc de `rendre` :

- Le détour : l'expert gagne **29** parties sur 100 (J2-18, J2-32) au lieu de 42 ; 27 graines perdues, 14 gagnées ; la
  matière moyenne finale passe de 466,4 à 362,2 (−22,3 % ; perte de J2-07, (M_avec − M_sans)/M_avec, −0,288 ; la
  première version de cette section écrivait « baisse de 28,8 % », qui est cette perte et non une variation de matière,
  corrigé après contre-épreuve). Diagnostic (graine 2, script de diagnostic au conteneur, non commis : journal des `rendre` de l'expert et de leurs valeurs) : après le prélèvement du
  scalpel (tic 3 599), les cellules de F3 ne sont plus reliées à un cœur ; l'expert rend des Troncs (T5 au tic 3 780,
  V = 21,7, dR = 26,4 S) dont la branche aval porte le chemin vers F3 (distance des cellules reliées au cœur au centre de
  F3 : 93 avec la branche, 195 sans). Son ΔA vaut 0 : avant la fin de la première fenêtre, l'avancement estimé de
  « rien » est déjà 0, et celui de `rendre` ne peut pas descendre plus bas.
- La lampe : 17 victoires sur 20 avec, 15 sans ; matière moyenne finale 122,7 → 140,7, +14,7 % (perte de J2-07 +0,128 ;
  la première version écrivait « +12,8 % ») : la ligne tient.
- Premier contact : 18 et 18 ; matière moyenne finale 499,7 → 473,3, −5,3 % (perte de J2-07 −0,056 ; la première
  version écrivait « −5,6 % »).

Trois corrections de l'estimation de `relie` pour `rendre` ont été essayées dans une copie jetable (Le détour, 20
graines de J2-07, au conteneur) : la fenêtre perdue si la branche retarde un Appel au-delà de sa dernière évaluation
(cellules quelconques, puis cellules reliées au cœur) ; la fenêtre perdue dès que la branche éloigne le gisement ; une
perte de 0,25 dans ce cas. Résultats : 7, 7, 7 et 7 victoires sur 20 (la base en a 7, sans `rendre` 9). Aucune n'est
gardée ; **au directeur**, pour la décision 91 (c). **Une des trois n'a rien changé** (ajouté après contre-épreuve) : la
première (fenêtre perdue si la branche retarde un Appel, distance prise depuis toutes les cellules de o) rend au bit près
les 20 parties de la base. Rejouée au conteneur (graines 1 à 10, comptée) : elle se déclenche 24 fois (graines 1, 4, 6
et 8), dont 23 fois quand l'estimation de « rien » vaut déjà 0 (ΔA reste nul, la cause même du diagnostic ci-dessus) et
une fois (graine 8, base 0,5) sur un `rendre` que l'expert ne joue pas ; les deux autres corrections changent 5 et 16
parties sur 20 sans gagner une victoire de plus. Deux corrections seulement ont donc été éprouvées.

### J2-43 b après les tampons préalloués (Scripté, graine 1) — conteneur, **sous charge**

`nice -n 19 node --expose-gc tools/alloc.mjs --lieu <lieu> --chauffe 2000 --tics 5000 --profil 0` :

| Lieu | Avant (octets sur 5 000 tics ; par tic) | Après | Seuil | Verdict |
|---|---|---|---|---|
| Le détour | 5 991 280 ; 1 198 | **3 100 048 ; 620** | 85 200 | manqué |
| Premier contact | 3 110 072 ; 622 | **1 527 488 ; 305,5** | 59 848 | manqué |
| La lampe | 5 145 504 ; 1 029 | **2 782 888 ; 556,6** | 66 896 | manqué |

Les essais d'allocation de a2ddc98 (`tests/structures-moteur.test.mjs` : la passe n'alloue rien même quand aucun
compilateur ne compile chaine, sommerSegment, sectionSegment ou renommer ; `tests/alloc-rares.test.mjs` : le transport
n'alloue rien même quand aucun compilateur ne compile crediterTresor ; vus en échec pour chaine, sectionSegment et
crediterTresor) passent depuis 67c34e5 et 6766a15. Premiers
allocateurs restants (`--chauffe 2000 --tics 1500 --profil 1`) : Le détour, retenir 35 o/tic, crediterTresor 24 (code
optimisé, cause non trouvée), fragments 21, compterDelies 17 ; La lampe, prixExpression 66, fourches 35, ajusterTissu
24 ; Premier contact, hasOwnProperty 36, liaison 25, ajusterTissu 23, signerLiaison 22. Les parties du Scripté sont
identiques au bit près (Le détour 6 000 tics, Premier contact et La lampe 3 000 tics).

### Ce qui reste manqué après la décision 91 (b) (pour la décision 91 c)

L'expert ne règle jamais le cran hors de l'Ouvrage (« les crans qui font des boucles » de la décision 91 b, **non fait** :
lot-d91b.md, « Corrections après contre-épreuve », majeur 1), J2-34 (0/100 ; à la graine 1, mesurée au conteneur, la Fragilité reste à 1,0 faute de cycles et le cran 4 ne l'estime qu'à 0,8, au-dessus de 0,5), J2-07 (Détour, Premier
contact), J2-26 (cran 4), J2-16, J2-17 (a), J2-18 a et b, J2-22, J2-21, J2-24 (Détour, Premier contact), J2-32, J2-80
(Premier contact), J2-43 b (allocation 25 à 42 fois au-dessus du seuil). Mesures : tables ci-dessus.
