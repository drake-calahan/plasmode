# Lot L2 du J3, tâche 2 : Le dédale, Scripté et parade jusqu'à J3-68 (partie 4, § 3.5, § 8.1)

Cahier du J3, partie 4 § 8.1 : chaque lot de lieu se découpe en quatre tâches, la deuxième étant « Scripté et parade
jusqu'à J3-6x ». Cette tâche écrit le Scripté du Dédale et sa parade (§ 3.5 « Scripté » et « Parade écrite contre le
défi », § 2.6 « Scripté de lieu »), le joue sur les graines 1 à 10 (J3-68 : victoire avant le tic 7 200 sur chacune) et,
J3-68 manquant, en cherche la cause par des mesures. Elle ne fait ni la vérification (tâche 3 : J3-70, J3-73 et J3-74
sur leurs graines), ni la politique écran (tâche 4). Aucune notion de commande neuve (`deplacerCoeur` est dans
`NOTION_DE_COMMANDE` depuis A1). Aucun run de CI, aucune poussée vers `essais/**` ni `batteries/**`. Tout au conteneur,
**sous charge** (4 cœurs partagés), `nice -n 19`, au plus deux processus lourds.

**Verdict : au directeur.** Le Scripté est écrit et joué ; **J3-68 manque** (0 victoire sur 10). La cause mesurée est le
budget de sucre du lieu, puis le trésor du cœur : ni le Scripté (deux corrections faites, § 1.3) ni les leviers 1 à 3 du
registre (§ 5.2) n'y changent rien. Les leviers de données neufs qu'il faudrait (gisements relais sur le chemin) et la
règle du trésor du cœur sont au directeur (§ 6), chiffrés par une sonde versée au dépôt.

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 85cd933, la contre-épreuve de L2-1)

| Commit | Genre | Contenu |
|---|---|---|
| ba4cf8e | essais seuls, vus en échec | `tests/politique-dedale.test.mjs` (neuf, 11 essais) ; `tests/verif-dedale.test.mjs` : (3) et (6) refondus, forme d'avant citée (§ 4 E5), (7) neuf (m1 de contre-l2-1.md) ; `tests/outils-diagnostic.test.mjs` : fumée de `tools/sondes/dedale-l2.mjs`. Vus en échec (§ 1.5) |
| 606a9ee | code | `src/interface/automates/politique-dedale.js` (neuf) ; `tools/automates/scriptes.mjs` (« dedale » dans `SCRIPTES`) ; en-têtes de `tools/verif-dedale.mjs` et `tools/plafond-empreintes.mjs` |
| 484b980 | outil | `tools/sondes/dedale-l2.mjs` (sonde du budget de sucre, décisions 78 f et 86 j) |
| f4ad3e8 | essai seul, vu en échec | fumée : la ligne de la sonde porte `rayonCoeurMax` (« undefined » au lieu de 0) |
| 3b41186 | outil | `rayonCoeurMax` dans la sonde |
| (suivant) | rapport, relevés, registres | ce rapport ; `verif-dedale-l2-2.jsonl`, `verif-dedale-l2-2-levier1.jsonl`, `sonde-dedale-l2-2.jsonl` ; `criteres.json`, `criteres.md`, `taches.md`, `batteries/budget.md` |

### 1.2 Le Scripté (`src/interface/automates/politique-dedale.js`)

Contrat du § 2.6 : `creerMemoireDedale(options)`, `politiqueDedale(vue, distances, sortie, memoire)`, `paradeDedale`,
constantes nommées et exportées, options nommées (`parade` vrai par défaut, `sansDeplacer`, `autoCoupe`, booléens,
RangeError sinon ; `zone`, le disque de l'objectif, `ZONE` (62, 62, 42) par défaut, une autre zone servant aux essais
sur trames fabriquées). Il ne lit que la trame (champ 3 pour les murs et le corps, 9 et 10 pour les épingles et les
jetons, 11 pour le cœur, 7 pour les gisements, 15 pour les structures, 30 pour la pioche) et ne soumet que par
`soumettreJoueur` / `choisirCarte` (`tools/automates/scriptes.mjs`). `tests/frontiere.test.mjs` lit tout
`src/interface/automates/` : le fichier y passe.

Les étapes, dans l'ordre du § 3.5 :

1. tic 0 : sur les murs de la trame, la longueur de sortie de chaque cellule (BFS à pied, 8 voisines, diagonale fermée
   par un coin de mur), égale à `longueursSortie` du jeu sur toute la maille (essai (1)) ; le chemin de (62, 62) au
   premier pas hors du disque, 152 cellules, fin en (103, 72) ; points de passage aux pas 25, 50, …, 150, et 151 ;
2. chaque fin de pouls : deux Appels d'étendue sur les deux prochains points non atteints, à 4 cellules au moins du corps
   (décision 42) et à portée (`PORTEE_APPEL`, § 4 E2) ; sans jeton libre, `remplacer` sur l'épingle la plus ancienne qui
   ne sert ni un point voulu ni G3 ; le troisième jeton, Appel de gisement sur G3 dès qu'il est révélé, non vide, non
   tenu, non épinglé et à portée ;
3. (parade) `rendre` chaque structure du champ 15 à plus de 6 cellules du chemin (distance à pied) et hors de tout
   gisement tenu (rayon + 2), une fois par numéro ;
4. (parade) le premier `deplacerCoeur { coeur: 0 }` dès qu'une cellule du corps est à 100 pas du départ ou plus sur le
   chemin, et au plus tard à la décision de la trame du tic 1 799, vers la cellule du corps reliée au cœur de plus petite
   longueur de sortie ;
5. (parade) ensuite, nouvelle cible quand le cœur est arrivé et que le corps a avancé ; correction (§ 4 E1) : aussi quand
   la cible n'est plus au corps ou quand le cœur, en route, n'a pas avancé depuis la décision d'avant ;
6. ni Poussée ni `regler` (essai (8)) ;
7. `autoCoupe` : à la décision du tic 1 799, un `couper` en travers du chemin, 40 pas derrière la cellule la plus
   avancée (segment de ± 7 cellules), une fois ; jamais de `deplacerCoeur` ;
8. pioche ouverte : la carte 0 (§ 4 E3).

### 1.3 Deux corrections du Scripté, mesurées

- **Le cœur arrêté avant sa cible (étape 5).** Écrite telle que le § 3.5 la dit (« le cœur a atteint sa cible et le
  corps a avancé : nouveau deplacerCoeur »), l'étape 5 ne relance jamais un cœur que la migration de faim a écarté de
  sa cible ou dont le déplacement a fini sans l'atteindre : le cœur reste. La correction relance la commande quand la
  longueur de sortie du cœur n'a pas baissé depuis la décision d'avant, ou quand la cible n'est plus au corps (essai (5),
  pris par la mutation qui l'ôte). C'est un écart au texte du § 3.5 (§ 4 E1, au directeur).
- **Le corps relié au cœur se lit comme le corps du jeu.** La première écriture fermait une diagonale du corps dont aucun
  coin n'était au joueur ; `composerCorps` (coeur.js) l'ouvre si chacun des deux coins est libre ou au joueur, et la
  ferme sur un mur ou un autre organisme. Sur le Dédale, le corps du cœur se lisait alors coupé loin derrière le front, et
  l'étape 5 ne trouvait plus de cible plus avancée (diagnostic de session, script jetable non versé : je n'en cite pas
  les chiffres). L'essai (4) bis fige la règle du jeu ; il a échoué sur la première écriture (§ 1.5) et passe depuis
  606a9ee.

### 1.4 Le relevé et la sonde

- `tools/verif-dedale.mjs` joue maintenant les variantes `complet`, `sansDeplacer` et `autoCoupe` (avant : refus nommant
  la tâche 2). Le code de refus reste, inatteignable tant que `scriptes.mjs` connaît « dedale » (en-tête à jour).
- `tools/sondes/dedale-l2.mjs` joue le Scripté complet sur neuf jeux de données d'essai **tenus en mémoire**
  (`dedale.json` n'est pas touché ; la fumée le vérifie) : `base` ; `leviers` (leviers 1 et 2 du registre ensemble) ;
  `triple` (G0, b1, b2 × 3) ; `relais` (gisements 7, 8, 9 de 299 S, comme b1, aux pas 40, 75 et 140 du chemin :
  (55, 77), (37, 46), (92, 61)) ; `relaisTriple` ; `g3Dedans` (G3 en (94, 63), pas 142, avant la brèche C) ;
  `g3DedansRelais` ; `relaisRiches` (les trois relais à 897 S) ; `relaisRichesG3` (G3 dedans et relais 7, 8 à 897 S).
  Une ligne par partie : issue, avance, pas, r, trésor le plus haut, cellules au plus haut, rayon le plus grand du cœur
  de départ, budget de sucre de l'organisme (cumuls : extrait, entretien, pompe, construit, pertes, périssable).

### 1.5 Essais vus en échec

À ba4cf8e, le code retiré de l'arbre (politique, sonde, et les changements de `scriptes.mjs`, `verif-dedale.mjs`,
`plafond-empreintes.mjs` mis de côté) :

- `tests/politique-dedale.test.mjs` : « Cannot find module …/src/interface/automates/politique-dedale.js » ;
- `tests/verif-dedale.test.mjs` : 3 échecs sur 13 (erratum du lot L2R, m4 de contre-l2-2.md : 13 entrées de la passe sur
  les deux fichiers ensemble ; `tests/verif-dedale.test.mjs` compte 12 essais à 606a9ee, `grep -c "^test("`) — (3) « Le dédale : le Scripté (…) vient de la tâche 2 du lot L2 ;
  les variantes complet, sansDeplacer et autoCoupe attendent », (6) la ligne de commande (code 2 au lieu de 0), et le
  fichier joint ; (7) (m1) passe : il éprouve l'outil de la tâche 1, déjà juste (§ 4 E6) ;
- fumée de la sonde : « Cannot find module …/tools/sondes/dedale-l2.mjs ».

L'essai (4) bis, écrit pendant le travail, a échoué sur la première écriture de la politique : attendu
`deplacerCoeur (18, 13)`, obtenu `(16, 12)` (« deux coins libres : reliée »). La fumée de `rayonCoeurMax` (f4ad3e8) a
échoué avant 3b41186 (« expected: 0 », undefined).

## 2. État des critères

| Critère | État | Valeur |
|---|---|---|
| J3-68 | **manque** (en cours) | 0 victoire sur 10 (graines 1 à 10, `--verdict` code 1, « manques : J3-68 ») ; avance du corps 61 à 69 pas sur 151 ; aucun tic100 ; premier `deplacerCoeur` au tic 1 800 sur les 10 ; pas du cœur 0 ou 1 ; G3 jamais tenu |
| J3-73 | en cours (tâche 3) | avant-goût, graines 1 à 10 seulement (le critère en veut 20) : sous `sansDeplacer`, le cœur de départ ne sort jamais (rayon² le plus grand 245, disque 1 764) ; sous `autoCoupe`, jamais (281) ; aucune victoire |
| J3-74 | en cours (tâche 3) | le Scripté complet ne sort pas : r moyen 0,0039 S/s sur 1 à 10 (5 traversées commencées sur 10, graines impaires, un pas chacune, fenêtre jusqu'à la défaite) ; la fenêtre de r a son essai (m1, § 3) |
| J3-70, J3-81 | à faire (tâches 3 et 4) | — |

## 3. Mineurs de la contre-épreuve de L2-1

- **m1 (fait).** `tests/verif-dedale.test.mjs` (7) : une partie qui sort (départ en (102, 71), données en mémoire ;
  victoire au tic 170) ; `traversee.preleve` égale exactement la différence des cumuls du cœur lus après le tic du premier
  pas (119) et au tic de la sortie (170) ; la somme des prélèvements par pouls égale le cumul du cœur à la dernière fin de
  pouls (et chaque pouls sa différence). Il prend « le cumul du début lu avant le tic du pas » (C(fin) − C(début) diffère).
  Observation au directeur (§ 6 D5) : la durée de la fenêtre compte un tic de plus que le cumul (51 tics contre 50 ici).
- **m2 (non fait, rappelé).** Un recalage par le levier 1 rendrait toujours trois essais rouges ; aucun recalage n'est
  fait ici (le levier 1 est sans effet, § 5.2).
- **m3 (écrit ici).** Deux Choix de `prochainEssai` de la tâche 1 : « G3 tenu » se lit « tenu dans au moins la moitié des
  graines 1 à 10 » ; un J3-70 qui manque appelle le levier 1. Au directeur avec D1 de lot-l2-1.md.
- **m4 (corrigé ici).** `docs/v2/j3/arene-dedale-73c-l2-1.jsonl` a 21 lignes (en-tête et 20 lignes), sans résumé.

## 4. Écarts

- **E1 — étape 5 du § 3.5 complétée** (cœur arrêté ou cible perdue : la commande refaite ; § 1.3). Au directeur (D2).
- **E2 — Choix : un Appel seulement à portée.** `PORTEE_APPEL` = 275 cinquièmes (55 cellules, la portée d'une intention,
  60 cellules, moins une marge) ; sans elle, des Appels sur les points lointains étaient refusés « hors de portée »
  (mesure de session). Le § 3.5 ne le dit pas.
- **E3 — Choix : la pioche.** Le § 3.5 ne dit rien de la pioche ; le Scripté prend la carte 0 dès qu'elle est ouverte,
  à tout tic (Choix de La lampe, cahier du J2 § 4.5).
- **E4 — Choix : `parade: false`.** Le § 3.5 nomme l'option sans la décrire : ni l'étape 3 ni les étapes 4 et 5.
- **E5 — deux essais refondus, renommés.** `verif-dedale (3)` et `(6)` portaient dans leur nom le refus de la tâche 2
  (« … attendent la tâche 2 (refus qui la nomme) », « … Scripté absent (code 2) ») ; la tâche 2 faite, ils éprouvent le
  contraire. Forme d'avant citée en commentaire au-dessus de chacun ; aucun essai retiré ni sauté.
- **E6 — m1 passe sur le code d'avant** : c'est l'essai qui manquait à l'outil de la tâche 1, pas un code neuf.
- **E7 — `SCRIPTES` compte cinq lieux.** `tools/plafond-empreintes.mjs releverScriptes` (outil manuel, aucun essai ne
  l'appelle sur le dépôt) joue maintenant aussi le Dédale ; en-tête à jour.
- **E8 — mutations.** Aucun script de mutations au lot : les mutations nommées en tête de `tests/politique-dedale.test.mjs`
  ; cinq d'entre elles appliquées une à une par `sed` sur le fichier de la politique (sauvegardé, puis restauré) :
  relance ôtée (1 échec), écart « ≥ 6 » (1), coin de mur ouvert (1), seuil du tic 1 860 (3), Appel à moins de 4 cellules
  (survivait : l'essai (2) bis l'ajoute, 1 échec). La contre-épreuve les rejouera dans une copie jetable.

## 5. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, sous charge)

### 5.1 Le Scripté, graines 1 à 10

`nice -n 19 node tools/verif-dedale.mjs --variante complet,sansDeplacer,autoCoupe --graines 1-10 --essai l2-2 --sortie docs/v2/j3/verif-dedale-l2-2.jsonl`
(30 parties, 67 s réel, sous charge). `node tools/verif-dedale.mjs --verdict docs/v2/j3/verif-dedale-l2-2.jsonl` : code 1,
`"manques":["J3-68"]`, `"victoires":0,"n":10`, `"rMoyen":0.0039`, `"g3Tenu":0`, `"premierDeplacer":1800`.

| Graine | complet | avance | pas | sansDeplacer | autoCoupe (avance) |
|---|---|---|---|---|---|
| 1 | perdu, plusDeCoeur, 4 275 | 65 | 1 | perdu, plusDeCoeur, 4 624 | perdu, plusDeCellule, 5 284 (52) |
| 2 | perdu, plusDeCellule, 5 195 | 63 | 0 | plusDeCellule, 5 195 | plusDeCellule, 5 329 (50) |
| 3 | plusDeCellule, 5 351 | 69 | 1 | plusDeCellule, 5 072 | plusDeCellule, 5 535 (55) |
| 4 | plusDeCellule, 4 850 | 67 | 0 | plusDeCellule, 4 864 | plusDeCoeur, 5 640 (53) |
| 5 | plusDeCellule, 5 342 | 68 | 1 | plusDeCellule, 5 341 | plusDeCellule, 5 338 (51) |
| 6 | plusDeCoeur, 4 834 | 64 | 0 | plusDeCoeur, 4 823 | plusDeCoeur, 5 488 (51) |
| 7 | plusDeCellule, 4 913 | 62 | 1 | plusDeCellule, 4 718 | plusDeCoeur, 4 946 (52) |
| 8 | plusDeCellule, 5 363 | 61 | 0 | plusDeCellule, 5 363 | plusDeCoeur, 5 340 (48) |
| 9 | plusDeCoeur, 4 704 | 64 | 1 | plusDeCoeur, 4 711 | plusDeCoeur, 5 008 (50) |
| 10 | plusDeCellule, 5 240 | 68 | 0 | plusDeCellule, 5 238 | plusDeCellule, 5 513 (53) |

Le trésor du cœur aux fins de pouls ne dépasse pas 2,24 S sous `complet` (le pas en coûte 2) : 41 commandes
`deplacerCoeur` à la graine 1, un pas. Les causes `plusDeCoeur` (3 sur 10 sous `complet`) sont le D8 de lot-l2-1.md,
pré-existant.

### 5.2 Les leviers du registre

- **Levier 1** (brèche C à y 68, L0 150) :
  `nice -n 19 node tools/verif-dedale.mjs --variante complet --graines 1-10 --breche-c 68 --essai l2-2-levier1 --sortie docs/v2/j3/verif-dedale-l2-2-levier1.jsonl`
  (22 s réel) : mêmes issues, mêmes tics, mêmes avances que la base, graine par graine (le corps n'atteint jamais
  l'anneau C) ; `--verdict` code 1.
- `node tools/verif-dedale.mjs --prochain docs/v2/j3/verif-dedale-l2-2.jsonl docs/v2/j3/verif-dedale-l2-2-levier1.jsonl` :
  `{"action":"directeur","levier":"3 (directeur)",…}` — le levier 2 est sauté (G3 n'est tenu dans aucune graine).
- **Levier 3** (prix du pas 1,5 S, règle, copie jetable) :
  `nice -n 19 node tools/sondes/prix-pas-l2.mjs <copie> 1.5 --variante complet --graines 1-10 --json` (23 s réel) :
  0 victoire sur 10, pas moyen 1, r moyen 0,0055, avance moyenne 65,1, causes plusDeCellule 8, plusDeCoeur 2.
- Sonde, données `leviers` (1 et 2 ensemble) : identique à `base` (§ 5.3).

### 5.3 Le budget de sucre (sonde, graines 1 à 10)

`nice -n 19 node tools/sondes/dedale-l2.mjs --donnees base,leviers,triple,relais,relaisTriple,g3Dedans,g3DedansRelais,relaisRiches,relaisRichesG3 --graines 1-10 > docs/v2/j3/sonde-dedale-l2-2.jsonl`
(90 parties, 284 s réel, sous charge). Médianes sur 10 graines (S ; avance en pas sur 151 ; rayon du cœur en cellules,
il sort au-delà de 42) :

| Données | Victoires | Avance (min–max) | ≥ 100 pas | Extrait | Entretien | Construit | Cellules max | Trésor max | Pas | r | Rayon du cœur (max) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| base | 0 | 64,5 (61–69) | 0 | 299 | 242,2 | 157,5 | 108 | 2,2 | 0,5 | 0,003 | 9,5 (15,7) |
| leviers | 0 | 64,5 (61–69) | 0 | 299 | 242,2 | 157,5 | 108 | 2,2 | 0,5 | 0,003 | 9,5 (15,7) |
| triple | 0 | 80 (77–82) | 0 | 897,7 | 665,2 | 342,7 | 151 | 4,5 | 22,5 | 0,090 | 15,4 (15,8) |
| relais | 0 | 133,5 (131–140) | 10 | 897 | 627,7 | 459,2 | 178 | 8,7 | 7,5 | 0,025 | 29,7 (31,4) |
| relaisTriple | 0 | 131 (125–138) | 10 | 1 489,2 | 990,9 | 689,8 | 259 | 14,7 | 43,5 | 0,201 | 17,1 (32) |
| g3Dedans | 0 | 64,5 (61–69) | 0 | 299 | 242,2 | 157,5 | 108 | 2,2 | 0,5 | 0,003 | 9,5 (15,7) |
| g3DedansRelais | 0 | 133,5 (130–139) | 10 | 897 | 627,8 | 458,9 | 178 | 8,7 | 5,5 | 0,020 | 29,7 (31,4) |
| relaisRiches | 0 | 146,5 (141–151) | 10 | 1 816,3 | 1 173,4 | 728,0 | 236,5 | 8,7 | 24,5 | 0,131 | 31,7 (32) |
| relaisRichesG3 | 0 | 151 (141–151) | 10 | 2 019,8 | 1 237,9 | 857,4 | 268 | 11,1 | 30,5 | 0,154 | 32 (33,1) |

(« Trésor max » : le plus haut des dix graines ; r : médiane des parties où un pas a eu lieu ; causes : `base` 7
plusDeCellule et 3 plusDeCoeur, `relaisRiches` et `relaisRichesG3` 10 finDatee.)

Lecture :

- **Le corps.** Sur la base, G0 (299 S) est tout le sucre extrait ; l'entretien en mange 242 ; le corps plafonne à 108
  cellules et à 61–69 pas. b1 et b2 ne sont jamais tenus (extrait = 299). Tripler G0, b1 et b2 ne porte le front qu'à 80.
  Il faut du sucre **sur le chemin** : trois relais de 299 S portent le front au-delà de 100 pas dans les 10 graines,
  plus riches (897 S) jusqu'à 151 pas (le premier pas hors du disque) dans 7 graines sur 10 avec G3 dedans.
- **Le cœur.** Même quand le front sort, le cœur ne suit pas : son rayon ne dépasse jamais 33,1 (disque 42), son trésor
  aux fins de pouls ne passe pas 14,7 S, et r reste sous 0,21 S/s (J3-74 en veut 0,4) — erratum du lot L2R (m5 de
  contre-l2-2.md) : les **médianes** du tableau ; partie par partie, relaisTriple passe 0,21 aux graines 3, 6, 7 et 9 (au
  plus 0,2529, graine 9), toujours loin sous 0,4. Le pas coûte 2 S au trésor ; le
  cœur garde au plus ce que sa garde lui laisse, et le Scripté n'a pas le droit de `regler { garde }` (§ 3.5, Choix,
  J3-74). La traversée bute donc sur une règle, pas sur la politique.
- G3 n'est jamais atteint sur la base (en (110, 72), hors du disque : 48² + 10² = 2 404 > 42²) : le levier 2 (sa
  richesse) ne peut pas jouer.

## 6. Au directeur

- **D1 — J3-68 manque ; cause : le budget de sucre du lieu, puis le trésor du cœur.** Mesures § 5. Les leviers 1 et 2
  du registre sont sans effet (le corps n'atteint ni l'anneau C ni G3) ; le levier 3 (prix du pas 1,5 S) aussi (0 sur
  10, pas moyen 1). Ce qu'il faudrait trancher, aucun n'étant au registre (J3-84) :
  - (a) données : des gisements relais sur le chemin (sonde : `relais`, `relaisRiches`, `relaisRichesG3`), seuls
    capables de porter le corps au-delà de 100 pas ; quantité et places à décider ;
  - (b) règle : de quoi le cœur paie ses pas pendant la traversée (trésor gardé, prix du pas, ou permission au Scripté de
    `regler { garde }`, que le § 3.5 lui refuse) ; sans (b), même (a) le plus généreux mesuré (relaisRichesG3) laisse le
    cœur à 33 cellules du centre au plus ;
  - (c) le D6 de lot-l2-1.md (« le corps ne grandit pas sous les automates ») est confirmé sous le Scripté.
- **D2 — l'étape 5 complétée** (E1) : à inscrire au § 3.5, ou à refuser (le Scripté perd alors le cœur dès que la faim
  le déplace).
- **D3 — Choix E2, E3, E4** (portée des Appels, pioche, `parade: false`).
- **D4 — `prochainEssai` renvoie au levier 3 (directeur)** après le levier 1 ; m3 (§ 3) y est écrit.
- **D5 — la fenêtre de r** compte (fin − début) / 10 secondes, mais le cumul ne court que de la fin du tic du premier pas
  à la fin du tic d'avant la sortie : un tic de moins (essai (7) : 51 tics contre 50). À trancher avant J3-74 (≈ 2 % sur
  une fenêtre de 5 s, négligeable sur une traversée de plusieurs minutes).
- **D6 — `plusDeCoeur`** reste la cause de 3 défaites sur 10 du Scripté (D8 de lot-l2-1.md, pré-existant).

## 7. Non fait

- La tâche 3 (J3-70 sur 11 à 30, J3-73 a et b sur 1 à 20, J3-74 sur 1 à 20, nécessité) et la tâche 4 (politique écran,
  `LU`, J3-81) : hors de cette tâche. J3-73 et J3-74 n'ont ici qu'un avant-goût sur 1 à 10.
- Aucun recalage de `dedale.json` : les leviers de données du registre sont sans effet, les données neuves sont au
  directeur (D1).
- Aucun script de mutations (E8).

## 8. Suite complète, vérificateur, registres

- `nice -n 19 npm test` (sur 3b41186 et les registres, seul processus lourd, 870 s réel, sous charge) : 2 093 essais,
  2 087 passent, 6 échouent, les six de la dette seuls : 427 et 428 (coupe de tronc contournée, vraie boucle), 541
  (exploration clairsemée), 543 et 544 (les deux famines du tiers lointain), 1972 (« trésor : à deux nutriments, … la
  base de non-régression prise à 05807ab »). Aucun échec intermittent d'allocation R2.
- `nice -n 19 npm run verifier` : code 0 (« recalages : 0 lieu livré, 0 clé changée, toutes inscrites » ;
  « vérification : 222 fichiers, syntaxe correcte »).
- Registres : `criteres.json` (J3-68, J3-73, J3-74) et `criteres.md` rendu par `node tools/verif-j3.mjs --criteres-md` ;
  `taches.md` (ligne L2-2 ; `node tools/verif-j3.mjs --taches` : ok, aucune violation, attente « aucune contre-épreuve
  inscrite ») ; `batteries/budget.md` (projection écrite avant toute poussée : aucune, 0 heure-cœur).
- Relevés versés : `docs/v2/j3/verif-dedale-l2-2.jsonl` (30 lignes), `docs/v2/j3/verif-dedale-l2-2-levier1.jsonl`
  (10 lignes), `docs/v2/j3/sonde-dedale-l2-2.jsonl` (90 lignes et 9 résumés).
