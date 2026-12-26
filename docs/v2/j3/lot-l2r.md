# Lot L2R du J3 : Le dédale, l'économie de la traversée (décisions 108 et 109 du § 0.20, rang 16 a)

Passe de recalage du Dédale avant la tâche 3 de L2 (cahier du J3, § 0.20, décision 108) : mesurer d'abord dans une copie
jetable, puis adopter au dépôt le premier échelon qui tient le seuil (g). Base : `j3` = c322358 (contre-épreuve de
L2-2). **Aucun échelon ne tient le seuil (g) : rien n'est adopté (108 d), la chaîne s'arrête, la refonte du lieu va au
directeur (§ 6).** Les mineurs de contre-l2-2 (108 f), D5 et l'ordre des leviers (108 h) sont faits ; le levier 5 est au
registre (109 D1). J3-68 reste « en cours » (manque).

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après c322358)

| Commit | Rôle | Contenu |
|---|---|---|
| afede3a | essais seuls, vus en échec | `tests/politique-dedale.test.mjs` : (2) ter (m3, O2), (4) ter (m1, A4, A4b), (9) à (13) (marche économe) ; `tests/verif-dedale.test.mjs` : (1) et (5) refondus (forme d'avant citée), (1) bis (levier 5), (7) bis (D5) ; `tests/outils-diagnostic.test.mjs` : fumée L2R de la sonde (F5, --scripte, --variante, --copie et --prix) |
| a29a72c | code | `src/interface/automates/politique-dedale.js` (options remplir, sansGrandir, traine, garde, fausses par défaut ; m3/O2 corrigé), `tools/verif-dedale.mjs` (levier 5, ordre 1, 2, 5, 3, D5), `tools/sondes/dedale-l2.mjs` (--scripte, --variante, --copie et --prix, rayon2Max), `docs/v2/j3/recalages.md` (ligne du levier 5, condition du levier 3) |
| 4d50a89 | essai seul, vu en échec | fumée de `tools/sondes/mutations-l2r.mjs` (« Cannot find module », status 1) |
| 66f749f | code | `tools/sondes/mutations-l2r.mjs` (les 20 mutations du § 3, sur le modèle de mutations-i3.mjs) |
| (ce commit) | relevé, rapport, registres | `docs/v2/j3/sonde-dedale-l2r.jsonl`, ce rapport, `lot-l2-2.md` (errata m4, m5), `criteres.json` et `criteres.md` (J3-68), `taches.md` (ligne L2R), `batteries/budget.md` |

### 1.2 La marche économe (108 a ; `politique-dedale.js`)

Quatre options du Scripté, **fausses par défaut** : la variante `complet` de `tools/verif-dedale.mjs` et J3-68 jouent
le Scripté de L2-2 inchangé (aucune n'est adoptée, § 2). La sonde les joue par `--scripte`.

- **garde** : au déclencheur de l'étape 4 (100 pas ou tic 1 799), `regler { garde: 0,45 }` (GARDE_BASSE, le φC le plus
  bas de `REGLAGES.garde`, celui qui tire le plus de sucre au cœur), une fois, si le cran n'y est pas déjà.
- **remplir** : au déclencheur, les épingles d'étendue rappelées (pas celle d'un gisement) et `regler { curiosite: 0 }` ;
  le cœur ne part pas (étape 4 tenue) tant que le trésor n'a pas atteint PART_REMPLIR × plafond (0,9 × 120 S) ou que
  DUREE_REMPLIR (600) tics ne sont pas passés ; puis la Curiosité d'avant (`regler`) et le départ.
- **sansGrandir** : pendant la marche (un `deplacerCoeur` fait), plus d'Appel d'étendue une fois le front au pas l0 (la
  sortie), les épingles d'étendue rappelées.
- **traine** : pendant la marche, `rendre` toute structure (champ 15) dont la puce est derrière le cœur, sur le chemin, de
  plus que sa longueur + 2, et derrière laquelle aucun gisement tenu non vide n'est ; une fois par numéro.

Choix (au directeur, § 4) : la règle de la traîne, la Curiosité rendue après le remplissage, le déclencheur commun.

### 1.3 Le levier 5 (108 b, 109 D1 ; `verif-dedale.mjs`, `recalages.md`)

`DONNEES_BASE` porte `relais` (0) ; `donneesEssai(lieu, { relais: q })`, q dans `RELAIS_LEVIER_5` = 299, 598, 897 S,
ajoute les gisements 7, 8 et 9 de `PLACES_RELAIS` en (55, 77), (37, 46), (92, 61) (pas 40, 75 et 140 du plus court
chemin, couloirs A, B et C ; rayon 2, richesse 1,5, odorat 6 et parCellule q / 13, comme b1). Essai (1) bis : disques
libres de mur, le chemin reste de 151 pas, toute autre quantité refusée. `prochainEssai` suit l'ordre 1, 2, 5 (299, 598,
897), 3 (108 h). Registre : ligne `| dedale | 5 | gisements[7], gisements[8], gisements[9] | … | décision 108 b |` ;
`npm run verifier` l'accepte (§ 8). `--relais` à la ligne de commande de l'outil.

La variante « G3 dans le disque, en (94, 63) » (permise par 108 b) est jouée par la sonde (`g3DedansRelais`,
`relaisDoublesG3`, `relaisRichesG3`) : G3 y est à côté du relais 9 (pas 140 et 142), si bien que ces données gardent les
relais 7 et 8 seuls (Choix, § 4).

### 1.4 Le levier 3 (108 c) : mesuré sans toucher au dépôt

`PRIX_PAS_COEUR` de `src/logique/coeur.js` n'est pas changé au dépôt. La sonde le réécrit dans une copie jetable
(`--copie <dossier> --prix <n>`, comme `tools/sondes/prix-pas-l2.mjs` ; le dépôt est refusé, code 2), y joue sa propre
copie et ajoute `prix` aux lignes, `prixAvant` au résumé. Les copies : `git archive a29a72c src tools package.json`.
Forme d'avant (citée par 108 c) : `export const PRIX_PAS_COEUR = 2;`.

### 1.5 Les mineurs de contre-l2-2 (108 f) et D5

- **m1 (A4, A4b)** : essai (4) ter, un couloir fabriqué de l0 = 120 (> 100) : à 99 pas, au tic 59, rien ; à 100 pas, au
  tic 119, `deplacerCoeur` vers la cellule la plus avancée. Passe sur le code d'avant (il éprouve une branche juste,
  jamais vue) ; A4 et A4b y sont prises (§ 3).
- **m3 (O2)** : essai (2) ter, aucun jeton libre, trois épingles d'étendue d'âges 300, 100, 200 hors des points voulus :
  `remplacer` relève la plus ancienne pour le premier point, la suivante pour le second. **Il a trouvé un défaut** :
  c322358 relevait la même épingle (5) pour les deux points (second `remplacer` : « + epingle: 5, - epingle: 6 »). Corrigé : `epingleLibre` saute une épingle déjà relevée par une commande de la décision.
- **m2 (F5)** : la fumée L2R joue 1 900 tics où le cœur a bougé et compare `rayonCoeurMax` à √`rayon2Max` (champ neuf
  de la ligne). F5 y est prise.
- **m4** : `tests/verif-dedale.test.mjs` comptait 12 essais à 606a9ee (« 13 » : la passe sur deux fichiers) ; erratum
  daté dans `lot-l2-2.md` § 1.5. Il en compte 14 à a29a72c.
- **m5** : « r reste sous 0,21 S/s » vaut pour les médianes ; erratum daté dans `lot-l2-2.md` § 5.3 (relaisTriple passe
  0,21 aux graines 3, 6, 7 et 9, au plus 0,2529).
- **D5** : la durée de la fenêtre de r compte les tics du cumul : `(finLecture − premierPas − 1) / 10`, où finLecture est
  le tic de la sortie (cumulSortie y est lu) ou, sans sortie, `monde.tic` (le cumul y est lu ; la durée d'avant, juste
  dans ce cas, ne change pas : essai (2)). Forme d'avant : `(finT − premierPas) / 10`, un tic de trop à la sortie. Essai
  (7) bis : à la sortie, `secondes = (fin − debut − 1) / 10` et `r = preleve / secondes`.

### 1.6 Essais vus en échec (afede3a, code de c322358)

- `node --test tests/politique-dedale.test.mjs tests/verif-dedale.test.mjs` : 22 passent, 10 échouent — politique-dedale
  (2) ter, (9), (10), (11), (12), (13) ; verif-dedale (1), (1) bis, (5), (7) bis. (4) ter passe (m1, § 1.5).
- fumée L2R : « expected: 0, actual: 2 » (option `--scripte` inconnue, code 2).
- Avec la politique de la copie jetable dans l'arbre, avant le commit du code : politique-dedale 18 sur 18.

À a29a72c : politique-dedale 18 sur 18, verif-dedale 14 sur 14, frontière comprise 48 sur 48 ; fumées du Dédale (L2,
L2R) et de prix-pas-l2 : 3 sur 3.

## 2. Le seuil (g) n'est tenu par aucun échelon

Seuil (g), graines 1 à 10, Scripté complet : victoire avant 7 200 sur 10 ; tic de sortie médian de 5 400 à 6 900 ; r moyen
≥ 0,4 S/s ; 0 sortie sous `sansDeplacer`, `autoCoupe` et pour le novice privé de `deplacerCoeur`.

| Échelon | Ce qui est joué | Meilleur relevé | Verdict |
|---|---|---|---|
| (a) Scripté seul | base (dedale.json), 4 morceaux seuls puis ensemble | 0 victoire sur 10 ; avance au plus 64,5 pas (médiane) ; extrait 299 S (G0 seul) | manque |
| (b) (a) + levier 5 | relais 299, 598, 897 S, avec et sans G3 dedans ; morceaux | 0 victoire sur 10 ; r moyen 0,501 (relais 897 S, sansGrandir, traine, garde) | manque |
| (c) (b) + levier 3 | prix 1,5 puis 1 S | 2 victoires sur 10 (prix 1, relais 897 S, G3 dedans, sansGrandir, traine, garde) ; r moyen 0,274 | manque |

**108 (d) : rien n'est adopté.** Les options restent fausses par défaut ; `dedale.json` et `PRIX_PAS_COEUR` ne changent
pas ; le levier 5 n'est qu'au registre et à l'outil (`prochainEssai`), sans recalage. **Meilleure combinaison mesurée**
(108 d) : prix du pas 1 S, relais 897 S (relais 7 et 8) avec G3 dans le disque en (94, 63), morceaux sansGrandir, traine
et garde — 2 victoires sur 10 (graines 2 et 7, tics 6 400 et 7 060, médian 6 730), r moyen 0,274 (0,206 à 0,372), avance
médiane 149,5 pas (137 à 151), 131 pas du cœur (médiane), rayon du cœur 32,1 (médiane ; 42,2 et 43,2 aux victoires), 8
défaites « finDatee » ; sous `sansDeplacer` et `autoCoupe`, 0 sortie sur 10. Le novice privé de `deplacerCoeur` n'a pas
été joué : sans échelon adopté, il n'y a pas de données à éprouver.

Pour le seul r : relais 897 S, sansGrandir, traine et garde au prix 2 donnent r moyen 0,501 (0,496 avec G3 dedans), mais 0
victoire. Pour la seule victoire : le Scripté de L2-2 sans morceau, relais 598 S avec G3 dedans, prix 2 : 1 sur 10 (tic
6 830, r 0,107).

## 3. Mutations (copie jetable, une à la fois)

`nice -n 19 node tools/sondes/mutations-l2r.mjs <copie>` (copie : `git worktree add --detach <copie> 66f749f` ; chaque
mutation remplace un motif unique, joue les essais nommés dans la copie, restaure ; `--verifier` compte les motifs au
dépôt, essai de fumée dans `tests/outils-diagnostic.test.mjs`). Pendant le travail, les mêmes 20 mutations, appliquées
par un script jetable à une copie de l'arbre de a29a72c, étaient toutes prises ; résultat du script versé : 20 sur 20 prises, code 0 (chaque mutation fait échouer un seul essai, celui de la table). F8
(le dépôt accepté comme copie) fait réécrire par la fumée le prix de la copie elle-même : D5 et V1 à V3, joués après elle,
l'ont été sur une copie au prix 1 ; rejoués seuls sur la copie remise à 2 (`--seules=D5,V1,V2,V3`), ils sont pris de
même, code 0.

| Id | Mutation | Essai qui échoue |
|---|---|---|
| A4 | seuil de l'étape 4 « l0 − L > 100 » | politique-dedale (4) ter |
| A4b | déclencheur des 100 pas ôté (tic 1 800 seul) | politique-dedale (4) ter |
| O2 | l'épingle la plus récente relevée | politique-dedale (2) ter |
| M3 | m3 : une épingle par commande ôtée (le code de c322358) | politique-dedale (2) ter |
| T1 | traîne : marge « longueur + 2 » ôtée | politique-dedale (12) |
| T2 | traîne : gisement tenu derrière ignoré | politique-dedale (12) |
| R1 | PART_REMPLIR lu 0,5 | politique-dedale (11) |
| R2 | DUREE_REMPLIR doublée | politique-dedale (11) |
| R3 | Curiosité non rendue | politique-dedale (11) |
| G1 | garde ôtée | politique-dedale (10) |
| G2 | garde vers 0,6 | politique-dedale (10) |
| S1 | sansGrandir ôté | politique-dedale (13) |
| F5 | rayon du cœur lu au carré | fumée L2R |
| F6 | --scripte sans effet | fumée L2R |
| F7 | prix non écrit dans la copie | fumée L2R |
| F8 | dépôt non refusé | fumée L2R |
| D5 | durée d'avant | verif-dedale (7) bis |
| V1 | levier 5 jamais proposé | verif-dedale (5) |
| V2 | relais 9 hors du pas 140 (92, 63) | verif-dedale (1) bis |
| V3 | `memesDonnees` sans relais | verif-dedale (5) |

## 4. Écarts

- **E1 — la marche économe n'est adoptée par aucune variante** (108 d) : ses quatre options restent au code, fausses par
  défaut, pour que la mesure se rejoue (`--scripte`) ; aucune n'entre dans `VARIANTES` de `verif-dedale.mjs`.
- **E2 — Choix : la traîne.** 108 (a) dit « les branches derrière le cœur qui ne portent pas un gisement tenu ». Le
  Scripté ne voit que les structures du champ 15 (puce, longueur) ; il rend celles dont la puce est derrière le cœur de
  plus que leur longueur + 2 (en longueur de sortie) et derrière lesquelles aucun gisement tenu non vide n'est. Mesure de
  session (copie jetable) : sans la marge, une structure à cheval sur le cœur était rendue et coupait le cœur du corps
  (« plusDeCoeur », 9 sur 10 vers le tic 2 200, relais, traine et garde).
- **E3 — Choix : la Curiosité rendue** après le remplissage (108 a ne dit pas ce qu'elle devient ; à 0, le corps ne
  grandit plus).
- **E4 — Choix : G3 dedans sans le relais 9** (§ 1.3).
- **E5 — Choix : le déclencheur de la marche économe** est celui de l'étape 4 (100 pas ou tic 1 799) ; sur le Dédale,
  c'est toujours le tic 1 799 (premier `deplacerCoeur` au tic 1 800, ou 2 400 avec remplir, dans 580 parties sur 600 ;
  le front passe 100 pas au plus tôt au tic 2 920). Avec remplir, le trésor n'atteint jamais 0,9 × 120 S (au plus 96,7) :
  le remplissage dure toujours ses 600 tics.
- **E6 — la garde et l'étape 6.** Le § 3.5 dit « ni `regler {garde: forte}` … la Garde Forte retient du S au cœur au lieu
  de le laisser au trésor » ; 108 (a) dit « le cran qui tire le plus de sucre au cœur (φC le plus bas) ». L'option garde
  suit 108 (a) : 0,45. Mesure : sur le relais, pas du cœur 7,5 → 34 et r 0,026 → 0,153 ; le trésor le plus haut reste sous 11 S (8,7 → 10,9).
- **E7 — (4) ter passe sur le code d'avant** : le déclencheur des 100 pas était juste, jamais éprouvé (m1).
- **E8 — les relevés d'échelons ne passent pas par `verif-dedale.mjs --essai`** : les morceaux de la marche économe et la
  variante G3 dedans ne sont que dans la sonde ; un relevé de l'outil n'aurait mesuré que le Scripté de L2-2.

## 5. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, deux processus au plus, sous charge)

Relevé : `docs/v2/j3/sonde-dedale-l2r.jsonl` (600 parties, 60 résumés), sur a29a72c, rejoué par les commandes ci-dessous après
la mesure faite dans des copies jetables pendant le travail (les configurations rejouées donnent les mêmes chiffres). Copies du levier 3 :
`git archive a29a72c src tools package.json | tar -x -C <copie>`.

1. `nice -n 19 node tools/sondes/dedale-l2.mjs --donnees base --graines 1-10 --scripte 'aucun;remplir;sansGrandir;traine;garde;econome'` (60 parties, 118 s réel, sous charge)
2. `nice -n 19 node tools/sondes/dedale-l2.mjs --donnees relais --graines 1-10 --scripte 'aucun;remplir;sansGrandir;traine;garde;sansGrandir,traine,garde;econome'` (70 parties, 233 s)
3. `nice -n 19 node tools/sondes/dedale-l2.mjs --donnees g3DedansRelais,relaisDoubles,relaisDoublesG3,relaisRiches,relaisRichesG3 --graines 1-10 --scripte 'aucun;sansGrandir,traine,garde;econome'` (150 parties, 563 s)
4. `nice -n 19 node tools/sondes/dedale-l2.mjs --copie <copie> --prix 1,5 --donnees relais,g3DedansRelais,relaisDoubles,relaisDoublesG3,relaisRiches,relaisRichesG3 --graines 1-10 --scripte 'sansGrandir,traine,garde;econome'` (120 parties, 416 s)
5. la même avec `--prix 1` (120 parties, 425 s)
6. `nice -n 19 node tools/sondes/dedale-l2.mjs --copie <copie> --prix 1 --donnees relaisRichesG3 --graines 1-10 --scripte 'sansGrandir,traine,garde' --variante sansDeplacer,autoCoupe` (20 parties, 72 s)
7. `nice -n 19 node tools/sondes/dedale-l2.mjs --copie <copie> --prix 1 --donnees relaisDoublesG3,relaisRichesG3 --graines 1-10 --scripte 'aucun;garde;traine,garde'` (60 parties, 245 s, seul)

Données (`DONNEES_SONDE`) : `relais` 299 S par relais (7, 8, 9) ; `relaisDoubles` 598 S ; `relaisRiches` 897 S ;
`…G3` et `g3DedansRelais` : G3 en (94, 63), relais 7 et 8. Morceaux « econome » : les quatre. Colonnes : victoires
(entre parenthèses, avant le tic 7 200), tic de sortie médian des victoires, avance du front en pas sur 151 (médiane,
extrêmes), S extraits (médiane), trésor le plus haut aux fins de pouls (des dix), pas du cœur (médiane), r moyen (une partie
sans pas compte 0), rayon du cœur de départ en cellules (médiane ; il sort au-delà de 42), cœurs sortis, `rendre` de
l'étape 3 et de la traîne (sommes sur 10), parties où b1 / b2 sont tenus.

### 5.1 Échelon (a), le Scripté seul (base)

| Prix (S/pas) | Données | Morceaux | Variante | Victoires (avant 7 200) | Tic de sortie médian | Avance (min–max) | Extrait | Trésor max | Pas | r moyen | Rayon du cœur | Cœurs sortis | rendre (étape 3) | rendre (traîne) | b1/b2 tenus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | base | aucun | complet | 0 (0) | — | 64,5 (61–69) | 299 | 2,2 | 0,5 | 0,004 | 9,5 | 0 | 0 | 0 | 0/0 |
| 2 | base | remplir | complet | 0 (0) | — | 52 (48–56) | 299 | 11,3 | 4,5 | 0,006 | 7,3 | 0 | 0 | 0 | 0/0 |
| 2 | base | sansGrandir | complet | 0 (0) | — | 64,5 (61–69) | 299 | 2,2 | 0,5 | 0,004 | 9,5 | 0 | 0 | 0 | 0/0 |
| 2 | base | traine | complet | 0 (0) | — | 64,5 (61–69) | 299 | 2,2 | 0,5 | 0,004 | 9,5 | 0 | 0 | 1 | 0/0 |
| 2 | base | garde | complet | 0 (0) | — | 64 (61–68) | 299 | 2,2 | 7 | 0,043 | 6,8 | 0 | 0 | 0 | 0/0 |
| 2 | base | remplir,sansGrandir,traine,garde | complet | 0 (0) | — | 51 (48–55) | 299 | 14,5 | 8 | 0,021 | 7,4 | 0 | 0 | 0 | 0/0 |

### 5.2 Échelon (b), plus le levier 5 (prix 2 S)

| Prix (S/pas) | Données | Morceaux | Variante | Victoires (avant 7 200) | Tic de sortie médian | Avance (min–max) | Extrait | Trésor max | Pas | r moyen | Rayon du cœur | Cœurs sortis | rendre (étape 3) | rendre (traîne) | b1/b2 tenus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | relais | aucun | complet | 0 (0) | — | 133,5 (131–140) | 897 | 8,7 | 7,5 | 0,026 | 29,7 | 0 | 0 | 0 | 0/0 |
| 2 | relais | remplir | complet | 0 (0) | — | 131 (125–135) | 862,2 | 27,8 | 15,5 | 0,038 | 17,8 | 0 | 0 | 0 | 0/0 |
| 2 | relais | sansGrandir | complet | 0 (0) | — | 133,5 (131–140) | 897 | 8,7 | 7,5 | 0,026 | 29,7 | 0 | 0 | 0 | 0/0 |
| 2 | relais | traine | complet | 0 (0) | — | 134 (130–140) | 897 | 8,7 | 9 | 0,027 | 29,7 | 0 | 0 | 26 | 0/0 |
| 2 | relais | garde | complet | 0 (0) | — | 132,5 (128–136) | 892,1 | 10,9 | 34 | 0,153 | 30,1 | 0 | 0 | 0 | 0/0 |
| 2 | relais | sansGrandir,traine,garde | complet | 0 (0) | — | 133 (126–139) | 897 | 11,3 | 41,5 | 0,161 | 31,1 | 0 | 0 | 26 | 0/0 |
| 2 | relais | remplir,sansGrandir,traine,garde | complet | 0 (0) | — | 124,5 (84–127) | 805 | 35,5 | 39 | 0,152 | 20,8 | 0 | 0 | 3 | 0/0 |
| 2 | g3DedansRelais | aucun | complet | 0 (0) | — | 133,5 (130–139) | 897 | 8,7 | 5,5 | 0,027 | 29,7 | 0 | 0 | 0 | 0/0 |
| 2 | g3DedansRelais | sansGrandir,traine,garde | complet | 0 (0) | — | 133 (126–136) | 897 | 11,3 | 41,5 | 0,159 | 30,1 | 0 | 0 | 26 | 0/0 |
| 2 | g3DedansRelais | remplir,sansGrandir,traine,garde | complet | 0 (0) | — | 124,5 (84–127) | 805 | 35,5 | 39 | 0,152 | 20,8 | 0 | 0 | 3 | 0/0 |
| 2 | relaisDoubles | aucun | complet | 0 (0) | — | 148,5 (144–151) | 1449,1 | 8,7 | 15,5 | 0,07 | 30,4 | 0 | 2 | 0 | 0/0 |
| 2 | relaisDoubles | sansGrandir,traine,garde | complet | 0 (0) | — | 140 (133–144) | 1449,8 | 10,9 | 102,5 | 0,387 | 31,7 | 0 | 0 | 22 | 0/0 |
| 2 | relaisDoubles | remplir,sansGrandir,traine,garde | complet | 0 (0) | — | 136,5 (134–140) | 1381,1 | 35,5 | 77 | 0,362 | 30,2 | 0 | 0 | 6 | 0/0 |
| 2 | relaisDoublesG3 | aucun | complet | 1 (1) | 6830 | 151 (150–151) | 1654,2 | 8,7 | 17 | 0,079 | 32 | 1 | 2 | 0 | 0/0 |
| 2 | relaisDoublesG3 | sansGrandir,traine,garde | complet | 0 (0) | — | 139 (132–150) | 1452,3 | 10,9 | 103 | 0,389 | 31,7 | 0 | 0 | 20 | 0/0 |
| 2 | relaisDoublesG3 | remplir,sansGrandir,traine,garde | complet | 0 (0) | — | 136,5 (134–139) | 1381,3 | 35,5 | 77 | 0,362 | 30,2 | 0 | 0 | 6 | 0/0 |
| 2 | relaisRiches | aucun | complet | 0 (0) | — | 146,5 (141–151) | 1816,3 | 8,7 | 24,5 | 0,133 | 31,7 | 0 | 3 | 0 | 0/0 |
| 2 | relaisRiches | sansGrandir,traine,garde | complet | 0 (0) | — | 139,5 (134–143) | 1892,9 | 114,7 | 116,5 | 0,501 | 31,7 | 0 | 0 | 21 | 0/0 |
| 2 | relaisRiches | remplir,sansGrandir,traine,garde | complet | 0 (0) | — | 137,5 (135–143) | 1644,5 | 96,7 | 93 | 0,492 | 30,4 | 0 | 0 | 7 | 0/0 |
| 2 | relaisRichesG3 | aucun | complet | 0 (0) | — | 151 (141–151) | 2019,8 | 11,1 | 30,5 | 0,15 | 32 | 0 | 3 | 0 | 0/0 |
| 2 | relaisRichesG3 | sansGrandir,traine,garde | complet | 0 (0) | — | 139,5 (132–150) | 1894,2 | 114,8 | 113,5 | 0,496 | 31,7 | 0 | 1 | 21 | 0/0 |
| 2 | relaisRichesG3 | remplir,sansGrandir,traine,garde | complet | 0 (0) | — | 136,5 (134–145) | 1645,1 | 96,7 | 93,5 | 0,492 | 30,4 | 0 | 0 | 7 | 0/0 |

### 5.3 Échelon (c), plus le levier 3 (prix 1,5 puis 1 S)

| Prix (S/pas) | Données | Morceaux | Variante | Victoires (avant 7 200) | Tic de sortie médian | Avance (min–max) | Extrait | Trésor max | Pas | r moyen | Rayon du cœur | Cœurs sortis | rendre (étape 3) | rendre (traîne) | b1/b2 tenus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1,5 | relais | sansGrandir,traine,garde | complet | 0 (0) | — | 134 (127–138) | 885,5 | 35,9 | 61,5 | 0,181 | 30,9 | 0 | 0 | 24 | 0/0 |
| 1,5 | relais | remplir,sansGrandir,traine,garde | complet | 0 (0) | — | 125,5 (83–129) | 805 | 35,5 | 48 | 0,155 | 24,5 | 0 | 0 | 5 | 0/0 |
| 1,5 | g3DedansRelais | sansGrandir,traine,garde | complet | 0 (0) | — | 134 (127–137) | 885,5 | 35,9 | 62 | 0,181 | 30,9 | 0 | 0 | 24 | 0/0 |
| 1,5 | g3DedansRelais | remplir,sansGrandir,traine,garde | complet | 0 (0) | — | 125,5 (83–129) | 805 | 35,5 | 48 | 0,155 | 24,5 | 0 | 0 | 5 | 0/0 |
| 1,5 | relaisDoubles | sansGrandir,traine,garde | complet | 0 (0) | — | 138,5 (134–143) | 1449,8 | 25,4 | 112,5 | 0,332 | 31,7 | 0 | 3 | 26 | 0/0 |
| 1,5 | relaisDoubles | remplir,sansGrandir,traine,garde | complet | 0 (0) | — | 137,5 (135–143) | 1400,0 | 35,5 | 111,5 | 0,306 | 31,8 | 0 | 0 | 13 | 0/0 |
| 1,5 | relaisDoublesG3 | sansGrandir,traine,garde | complet | 0 (0) | — | 138 (134–146) | 1452,8 | 24,9 | 112,5 | 0,333 | 31,7 | 0 | 3 | 28 | 0/0 |
| 1,5 | relaisDoublesG3 | remplir,sansGrandir,traine,garde | complet | 0 (0) | — | 137 (134–150) | 1401,2 | 35,5 | 111,5 | 0,307 | 31,8 | 0 | 0 | 13 | 0/0 |
| 1,5 | relaisRiches | sansGrandir,traine,garde | complet | 0 (0) | — | 139 (135–146) | 1893,5 | 47,2 | 119,5 | 0,387 | 31,7 | 0 | 1 | 23 | 0/0 |
| 1,5 | relaisRiches | remplir,sansGrandir,traine,garde | complet | 0 (0) | — | 139 (135–145) | 1725,0 | 65,2 | 114 | 0,32 | 31,8 | 0 | 0 | 10 | 0/0 |
| 1,5 | relaisRichesG3 | sansGrandir,traine,garde | complet | 0 (0) | — | 141 (135–151) | 1904,7 | 44,9 | 120 | 0,391 | 31,7 | 0 | 2 | 22 | 0/0 |
| 1,5 | relaisRichesG3 | remplir,sansGrandir,traine,garde | complet | 0 (0) | — | 139,5 (134–150) | 1735,6 | 65,2 | 114 | 0,326 | 31,8 | 0 | 0 | 11 | 0/0 |
| 1 | relais | sansGrandir,traine,garde | complet | 0 (0) | — | 129 (124–130) | 891,9 | 8,7 | 80 | 0,187 | 31,7 | 0 | 0 | 26 | 0/0 |
| 1 | relais | remplir,sansGrandir,traine,garde | complet | 0 (0) | — | 88,5 (81–130) | 647,5 | 35,5 | 56,5 | 0,08 | 30,1 | 0 | 0 | 12 | 0/0 |
| 1 | g3DedansRelais | sansGrandir,traine,garde | complet | 0 (0) | — | 129 (124–130) | 891,8 | 8,7 | 79,5 | 0,187 | 31,7 | 0 | 0 | 26 | 0/0 |
| 1 | g3DedansRelais | remplir,sansGrandir,traine,garde | complet | 0 (0) | — | 88,5 (81–130) | 647,5 | 35,5 | 56,5 | 0,08 | 30,1 | 0 | 0 | 12 | 0/0 |
| 1 | relaisDoubles | sansGrandir,traine,garde | complet | 0 (0) | — | 139,5 (135–144) | 1442,8 | 8,7 | 118,5 | 0,227 | 32 | 0 | 0 | 23 | 0/0 |
| 1 | relaisDoubles | remplir,sansGrandir,traine,garde | complet | 0 (0) | — | 140,5 (138–144) | 1418,5 | 35,5 | 119 | 0,209 | 31,9 | 0 | 0 | 15 | 0/0 |
| 1 | relaisDoublesG3 | sansGrandir,traine,garde | complet | 1 (1) | 6370 | 143 (134–151) | 1453,8 | 8,7 | 118 | 0,241 | 32 | 1 | 0 | 22 | 0/0 |
| 1 | relaisDoublesG3 | remplir,sansGrandir,traine,garde | complet | 0 (0) | — | 147,5 (137–150) | 1431,7 | 35,5 | 119,5 | 0,216 | 32 | 0 | 0 | 16 | 0/0 |
| 1 | relaisRiches | sansGrandir,traine,garde | complet | 0 (0) | — | 141,5 (137–147) | 1867,6 | 20,2 | 126 | 0,25 | 32 | 0 | 1 | 21 | 0/0 |
| 1 | relaisRiches | remplir,sansGrandir,traine,garde | complet | 0 (0) | — | 143 (141–147) | 1736 | 35,5 | 119,5 | 0,184 | 31,9 | 0 | 0 | 11 | 0/0 |
| 1 | relaisRichesG3 | sansGrandir,traine,garde | complet | 2 (2) | 6730 | 149,5 (137–151) | 1922,1 | 55,7 | 131 | 0,274 | 32,1 | 2 | 0 | 20 | 0/0 |
| 1 | relaisRichesG3 | remplir,sansGrandir,traine,garde | complet | 0 (0) | — | 150 (142–150) | 1832,5 | 46 | 130 | 0,221 | 32,5 | 0 | 0 | 12 | 0/0 |
| 1 | relaisDoublesG3 | aucun | complet | 0 (0) | — | 151 (150–151) | 1691,3 | 8,7 | 25 | 0,065 | 31,9 | 0 | 0 | 0 | 0/0 |
| 1 | relaisDoublesG3 | garde | complet | 0 (0) | — | 146 (135–150) | 1459,1 | 8,7 | 119 | 0,257 | 32 | 0 | 1 | 0 | 0/0 |
| 1 | relaisDoublesG3 | traine,garde | complet | 1 (1) | 6370 | 143 (134–151) | 1453,8 | 8,7 | 118 | 0,241 | 32 | 1 | 0 | 22 | 0/0 |
| 1 | relaisRichesG3 | aucun | complet | 0 (0) | — | 151 (150–151) | 2017,8 | 8,7 | 38,5 | 0,112 | 32 | 0 | 3 | 0 | 0/0 |
| 1 | relaisRichesG3 | garde | complet | 2 (2) | 6825 | 146 (136–151) | 1908,5 | 26,8 | 123 | 0,259 | 32 | 2 | 2 | 0 | 0/0 |
| 1 | relaisRichesG3 | traine,garde | complet | 2 (2) | 6745 | 149,5 (137–151) | 1922,1 | 55,7 | 131 | 0,273 | 32,1 | 2 | 0 | 20 | 0/0 |

### 5.4 La meilleure combinaison sous les variantes de nécessité (prix 1)

| Prix (S/pas) | Données | Morceaux | Variante | Victoires (avant 7 200) | Tic de sortie médian | Avance (min–max) | Extrait | Trésor max | Pas | r moyen | Rayon du cœur | Cœurs sortis | rendre (étape 3) | rendre (traîne) | b1/b2 tenus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | relaisRichesG3 | sansGrandir,traine,garde | sansDeplacer | 0 (0) | — | 151 (146–151) | 1962,7 | 120 | 0 | 0 | 30,3 | 0 | 0 | 0 | 0/0 |
| 1 | relaisRichesG3 | sansGrandir,traine,garde | autoCoupe | 0 (0) | — | 131 (111–138) | 1267,8 | 14,8 | 0 | 0 | 9,8 | 0 | 1 | 0 | 0/0 |

### 5.5 Lecture

- **(a)** Sur la base, G0 (299 S) reste tout le sucre extrait, quel que soit le morceau. `garde` fait marcher le cœur (7
  pas au lieu de 0,5) sans le faire sortir ; `remplir` coûte au front 12,5 pas (Curiosité à 0 pendant 600 tics) pour 11 S
  de trésor ; `sansGrandir` ne joue jamais (le front n'atteint pas la sortie) ; `traine` rend une structure en tout
  sur les 10 parties. Le pas coûte 2 S ; 151 pas en coûtent 302 : le lieu n'a pas le sucre de sa traversée.
- **(b)** Les relais portent le front au-delà de 100 pas dans presque toutes les parties (504 sur 520 hors base), jusqu'à 151 avec 598 ou 897 S et G3
  dedans. La garde change la marche (pas du cœur 7,5 → 34 à 299 S, 15,5 → 102,5 à 598 S, 24,5 → 116,5 à 897 S) et r
  (jusqu'à 0,501), mais **le cœur reste en deçà de 33 cellules** (médianes de 30 à 32 ; disque 42) : il suit le front à
  15–25 pas, et le front, au-delà de 100 pas, avance d'environ un pas par 90 tics (médiane 1,10 pas par 100 tics, de 0,68
  à 1,70, sur les 445 parties finDatee hors base ; 100 pas atteints au tic 3 250 en médiane, de 2 920 à 5 850). La garde et la traîne retiennent la croissance : avec 598 ou 897 S et G3 dedans, le Scripté
  sans morceau mène le front à 151 (médiane), avec sansGrandir, traine et garde à 139–139,5.
- **(c)** Le prix à 1,5 puis 1 S donne plus de pas au cœur (jusqu'à 131) sans le faire sortir plus loin : 2 victoires
  sur 10 au mieux, tardives (6 400 et 7 060), et r moyen plus bas qu'au prix 2 (0,274 contre 0,496 sur relaisRichesG3 ; cause non
  mesurée). `remplir` nuit partout où il compte (avance 88,5 à 1 S sur le relais 299 S).
- **rendre de l'étape 3** (publié par 108 g) : 27 en 580 parties `complet` (26 parties) ; 0 sur la base ; au plus 3 sur
  10 par configuration (relaisRiches et relaisRichesG3 sans morceau, relaisDoubles(G3) au prix 1,5).
- **b1 et b2 ne sont tenus dans aucune des 600 parties** : la question du lieu (« un chemin qui ne mène nulle part ») n'est
  toujours pas posée (108 g : au directeur avec la tâche 3, § 6).
- Causes des 571 défaites `complet` : 445 finDatee, 82 plusDeCoeur, 44 plusDeCellule ; sur la base, 7 plusDeCellule et 3
  plusDeCoeur par morceau (remplir : 6 plusDeCoeur).

## 6. Au directeur

- **D1 — 108 (d) : rien ne tient, la chaîne s'arrête ; refonte du lieu.** Meilleure combinaison et chiffres au § 2.
  Ce que les mesures disent pour la refonte (propositions, aucune mesurée comme tenant) :
  - le sucre n'est pas seul en cause : avec 2 × 897 S de relais et G3 dedans, et le pas à 1 S, le cœur sort 2 fois sur
    10, tard ; **la vitesse du front** au-delà de 100 pas (≈ 1 pas par 90 à 100 tics) et **l'écart cœur–front** (15 à 25
    pas) bornent la traversée : 151 pas en 7 200 tics ne laissent pas au cœur le temps de suivre ;
  - pistes : un chemin plus court (L0 de 151 à ~110, hors de la borne de J3-60 (5), à rouvrir), un départ du cœur avant
    3:00, ou une faim plus longue que 15:24 (108 b la garde) ; chacune est une règle ou une donnée hors du registre ;
  - le seuil « tic de sortie médian 5 400 à 6 900 » demande que le cœur gagne environ 4 cellules par minute de plus que
    le meilleur relevé.
- **D2 — E1 de L2-2, adopté par 108 (h), s'inscrit au § 3.5 (texte proposé pour le directeur, errata)** : remplacer
  l'étape 5 par « 5. Chaque fin de pouls où le cœur a atteint sa cible et où le corps a avancé au-delà, ou quand la cible
  n'est plus une cellule du corps, ou quand le cœur, pas encore arrivé, n'a pas avancé sur le chemin depuis la décision
  d'avant (sa longueur de sortie n'a pas baissé) : nouveau `deplacerCoeur` vers la cellule la plus avancée ; la commande
  neuve remplace la cible en cours. » E2 (Appels à portée, 55 cellules), E3 (carte 0 de la pioche) et E4 (`parade: false`
  = sans les étapes 3 à 5) sont au code depuis L2-2, rien à changer.
- **D3 — l'étape 6 et la garde** (E6) : le texte du § 3.5 (« la Garde Forte retient du S au cœur ») et 108 (a) (« φC le
  plus bas tire le plus de sucre au cœur ») se contredisent ; la mesure suit 108 (a). À dire au § 3.5 si un échelon est un
  jour adopté (J3-74 ne vérifie pas `regler` aujourd'hui : `grep garde tools/verif-dedale.mjs`, rien).
- **D4 — b1 et b2 jamais tenus** (600 parties sur 600) : la question du lieu n'est pas posée ; avec la tâche 3 (108 g).
- **D5 — Choix E2 à E5** (traîne, Curiosité, G3 sans relais 9, déclencheur).
- **D6 — la tâche 3 ne part pas** (111 : « ne part que si L2R a adopté un échelon »).

## 7. Non fait

- Tâches 3 et 4 de L2 : hors de L2R (consigne), et 111 les arrête.
- Aucun recalage de `dedale.json`, aucun changement de `PRIX_PAS_COEUR` au dépôt (108 d).
- Le novice privé de `deplacerCoeur` (`tools/arene.mjs --lieu dedale --automate novice --fermer deplacerCoeur`) : non
  joué, aucun échelon à éprouver.
- Aucune commande de notion livrée (NOTION_DE_COMMANDE inchangé).

## 8. Suite complète, vérificateur, registres

- `nice -n 19 npm test` (sur 66f749f et les registres de ce commit, seul processus lourd, 868 s réel, sous charge) :
  2 104 essais, 2 098 passent, 6 échouent, les six de la dette seuls : 427 et 428 (coupe de tronc contournée, vraie
  boucle), 541 (exploration clairsemée), 543 et 544 (les deux famines du tiers lointain), 1981 (« trésor : à deux
  nutriments, … la base de non-régression prise à 05807ab »). Aucun échec intermittent d'allocation R2.
- `nice -n 19 npm run verifier` : code 0 (« recalages : 0 lieu livré, 0 clé changée, toutes inscrites » ;
  « vérification : 222 fichiers, syntaxe correcte ») ; le registre accepte la ligne du levier 5.
- Registres : `criteres.json` (J3-68 : « en cours », valeur complétée, relevé sonde-dedale-l2r.jsonl, commit a29a72c) et
  `criteres.md` rendu par `node tools/verif-j3.mjs --criteres-md` ; `taches.md` (ligne L2R ; `node tools/verif-j3.mjs
  --taches` : ok, aucune violation, attente « aucune contre-épreuve inscrite ») ; `batteries/budget.md` (projection écrite
  avant toute poussée : aucune vers essais/** ni batteries/**, 0 heure-cœur).
- Relevé versé : `docs/v2/j3/sonde-dedale-l2r.jsonl` (600 lignes de partie et 60 résumés, § 5).
- Copies jetables (`git worktree`) retirées après usage.
