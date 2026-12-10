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

<!-- FOURCHE -->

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

<!-- NUITS -->
