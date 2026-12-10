# Batteries du jalon 2 : arène, projection et nuits

Lot L, tâches 8 et 9 (cahier du jalon 2, § 2.1, § 2.4, § 7.7 ; décision 90 g du § 0.25). Les batteries tournent sur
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
- Essai : `tests/arene-j2.test.mjs` (4 essais) ; vu en échec avant le code (« Cannot find module tools/arene-j2.mjs »,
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

### J2-41 Nécessité des notions — **échoue (6 lignes sur 14 jugées)**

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
