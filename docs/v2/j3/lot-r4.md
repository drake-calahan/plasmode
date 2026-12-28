# Lot R4 du J3 : le Phage (§ 7.1, rang 13)

Cahier du J3, partie 2 § 9 : « R4 | Phage | J3-22, J3-38 (a) en partie ». Le lot suit R3 (décision 103 : « R3 (Lichen …)
→ R4 (Phage) → I3 … »). Critère J3-22 (`tests/phage.test.mjs`, six points, seuil 6 sur 6, graines 1 à 10, 10 sur 10).
Modèle : partie 2 § 2.4 (le Phage), § 5.1 (`rivales/phage.js` : `installerPhage`, `propagerPhage`, `marquerMortsPhage` ;
`scenes.js` : `scenePhage`), § 5.2 (champs `iota`, `tPhage` ; `etatJ2.phage`), § 5.3 (ordre du tic), § 5.4 (champ 40,
événement 49) ; § 20 du modèle de la conception. Mutation nommée par la partie 2 § 6.1 : « R4 : `f_i` ôté de q_e ».
Mutations et sonde dans `tools/sondes/` avec leurs fumées (décisions 78 f et 86 j). Aucune notion de commande neuve (rien
à ajouter à `NOTION_DE_COMMANDE` ni à A1 (8), décision 90 e). Aucun run de CI, aucune poussée vers `essais/**` ni
`batteries/**`. Tout au conteneur, **sous charge** (4 cœurs partagés), `nice -n 19`, au plus deux processus lourds.

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 59c8d1e, la seconde contre-épreuve de R3)

| Commit | Genre | Contenu |
|---|---|---|
| 34305c4 | essais seuls | `tests/phage.test.mjs` (J3-22 points 1 à 6, lieu, trame), `tests/aides/phage.mjs` (la partie du point 6) ; `trame-format` (mortPhage 49), `trame-j2` (47 événements), scène de tous les champs (`iota`, `tPhage` exclus) refondus en citant leur forme d'avant ; vus en échec sur 59c8d1e (§ 1.6) |
| 5273321 | code | `rivales/phage.js` (neuf), `transport.js`, `regles.js`, `corps.js`, `trame.js`, `trame-format.js`, `lieux/charger.js`, `scenes.js` |
| 915c6b5 | essais seuls | J3-22 (1) par arête, (4, seuil), (source), (flux), cellule cachée du champ 40 ; vus en échec sous P1, P6, P13, P14, P16 (§ 5.1) |
| d17abd4 | essais seuls | fumées de `mutations-r4.mjs` et `phage-r4.mjs` ; vues en échec (scripts absents, 0 passe, 2 échecs) |
| d6c32aa | outils | `tools/sondes/mutations-r4.mjs` (P1 à P16), `tools/sondes/phage-r4.mjs` ; les deux fumées passent |
| a7d90c0 | essai | `tests/rivales-matiere.test.mjs` (neuf) : J3-38 (a), cas « 600 tics de Phage avec morts » ; écrit après le code (écart, § 4) |
| (le commit de ce rapport) | document | ce rapport, `docs/v2/modele.md` § 3.25, `docs/v2/trame.md` (champ 40, événement 49), registres (taches, criteres.json et criteres.md, budget) |

### 1.2 La règle (`src/logique/rivales/phage.js`)

- **État** : `etatJ2.phage` `{ source[3] (indices de cellules), gisement (celui de la première source au chargement),
  morts (du pouls en cours) }` ; champs vivants de l'acte II `iota` (Float64 × N) et `tPhage` (Uint8 × N), défaut 0,
  déclarés par `installerChampsPhage` (appelé par `installerRegles`), neutres dans l'empreinte d'un monde sans Phage ;
  par organisme `etatJ2.mortPhage[k]` (`corps.js`), la ligne « Mort par Phage ».
- **Flux** (`transport.js`) : `preparerPhage` au début de `transporter` (σ du début du tic, `fluxSortant` remis à 0) ;
  dans `transporterOrganisme`, après la résolution de chaque k, `cumulerFlux` range F = dt·g_e·(φ*_a − φ*_b) dans
  `monde.travail.fluxSortant[8·i + d]` du côté d'où il sort ; `propagerPhage` après le dernier organisme, avant
  `perirHorsTissu`. Rien de tout cela sans Phage (`T.phageActif` = 0).
- **Propagation** : la source occupée à ι = 1, les cellules qui ont absorbé sur son gisement (`travail.absorbe` > 0) à
  ι ≥ 0,5 ; puis, pour chaque cellule, O_i, f_i = min(1 ; O_i/σ_i), c_e = σ_i·f_i·F_e/O_i, q_e = ι_i·c_e ; à l'arrivée,
  ι_j ← (ι_j·σ_j,reste + Σ q)/max(σ_j,nouveau ; σ_j,reste + Σ c) (Choix, § 4.2), inchangé si σ_j,nouveau = 0 ; puis
  ι += 0,05·ι(1 − ι)·dt. Sur une arête qui touche un Sphincter, q_e × min(facteurG_i ; facteurG_j) (Choix, § 4.1).
- **Mort** (`regles.js`, étape des morts) : `marquerMortsPhage` avant `enterrer` (tPhage += 1 si ι > 0,5, sinon 0 ; à 30
  la cellule est marquée `mourante`), `enterrerPhage` après (`mourirAuSol` : toute la matière au sol ; la même matière à
  `etatJ2.mortPhage[k]`) ; `mortPhage {cellules}` publié au tic ≡ 59 (mod 60) s'il y en a eu depuis.
- **Trame** : champ 40 = round(255·ι) sur les cellules révélées au joueur (`org.revele`) et tenues, 0 ailleurs, remis à 0
  une seule fois dans un monde sans Phage ; `mortPhage` code 49 (a1 = cellules).
- **Chargeur** : `phage.source` sort de `CHAMPS_EN_ATTENTE` (forme d'avant citée en commentaire) ; `installerPhage` après
  les gisements. `verifierLieu` le validait déjà (trois points de la maille).
- **Scène** : `scenePhage({ graine, sphincter })` (§ 1.5).

### 1.3 Contrat pour L4 (La fièvre) et I3

- **JSON du lieu** : `"phage": { "source": [{x, y}, {x, y}, {x, y}] }` (partie 4, La fièvre : (56, 44), (57, 44),
  (58, 44)). `installerPhage` refuse une source hors de la maille ou sur un mur (`RangeError`). Le gisement du Phage est
  celui de la première source au chargement : la colonie de La fièvre doit être posée sous elle (gisement 1 en (57, 44),
  rayon 2 : les trois sources y sont).
- **Lire ι** : `monde.iota[i]` (Float64, 0 hors des cellules vivantes) ; l'objectif `sain` (lot L1) le lit au cœur de
  départ (l'essai J3-62 (1, 8) fabriquait un Float32 ; le champ réel est Float64). `monde.tPhage[i]` (Uint8).
- **Pertes** : `org.etatJ2.mortPhage[k]` (cumul de la partie, matière des cellules mortes du Phage) ; `cumul.detritus`
  la compte aussi.
- **Trame** : champ 40 (Uint8 × N) ; événement 49 `mortPhage`, a1 = cellules mortes du Phage depuis le pouls d'avant.
- **Sphincter** : un Sphincter fermé (organes, lot E4) coupe l'étiquette à 2 % sur ses arêtes (Choix § 4.1) ; c'est ce
  qui fait de « fermer » la parade de La fièvre (§ 5.2 : sans ce Choix, l'aval s'infecte quand même).
- **À ne pas toucher en jeu** : `LECTURE_PHAGE` (`{ litterale: 0, facteurG: 1 }`) est un interrupteur de mesure.
- **Non éprouvé ici** : le départ pré-simulé (C3) avec un Phage. Le Phage est une étape du tic ; `departSimule` le joue
  comme le reste, mais aucun essai de ce lot ne le regarde (à L4, J3-66/J3-72).

### 1.4 J3-38 (a), en partie

`tests/rivales-matiere.test.mjs` (neuf, la commande du critère) : 600 tics de `scenePhage`, graines 1 à 10, avec et sans
Sphincter, écart relatif de matière ≤ 1e-12 à chaque tic pour S et P, des morts du Phage dans chaque partie. Les autres
cas de (a) et (b) à (d) suivent leurs lots ; R9 les rejoue tous.

### 1.5 Scène `scenePhage({ graine, sphincter })` (Choix du lot)

Le cahier ne donne que « un organisme en ligne de 40 cellules sur une colonie infectée, avec ou sans un Sphincter fermé à
la cellule 20 (fabriqué par le drapeau de la partie 3) ». Choix : maille 48 × 8, acte II, K = 2, `installerRegles(monde,
{ structures: false })` (aucune passe ne réécrit le score du site fabriqué), murs partout sauf la ligne y = 4, x de 4 à
43 (cellules 1 à 40) ; colonie de P (K_col 120, taux 0,15, comme `sceneColonie`) sous les cellules 1 à 3, qui sont les
trois sources ; un gisement de S de 100 par case (décision 105 f ; d'abord 1e7, dit « inépuisable », jusqu'au § 8.4) sous les cellules 38 à 40 ; cœur sur la cellule 40 ; le joueur en Piller ; biomasse
1, φ 0,8, réserves à 50 %. `sphincter` : un Pont fabriqué d'une cellule (la 20), vocation sphincter, actif, tissu organe,
fermé au tic 0 par `basculerSphincter` (le drapeau de la partie 3).

### 1.6 Essais vus en échec

- 34305c4 sur une copie jetable de 59c8d1e (`git worktree add --detach /home/user/r4-avant 59c8d1e`, les essais copiés) :
  `tests/phage.test.mjs` échoue (`ERR_MODULE_NOT_FOUND … rivales/phage.js`) ; `trame-format : codes des événements`
  échoue ; `trame-j2 : codes neufs` échoue (46 événements, 47 attendus) ; « scène de tous les champs » échoue (exclus
  inexistants). Sur 5273321 : les trois refontes passent, `tests/phage.test.mjs` 8 sur 8.
- 915c6b5 : sur une copie jetable de 5273321 avec les essais neufs, `mutations-r4.mjs --seules=P1` : 2 échecs avec la
  forme d'avant de l'essai (points 4 et 5), 3 avec la neuve (le point 1 aussi) ; P6, P13, P14, P16 survivaient aux
  essais d'avant (0 échec sur 8) et sont prises par les neufs (§ 5.1).
- d17abd4 : les deux fumées, scripts absents : `# pass 0`, `# fail 2` ; à d6c32aa : `# pass 2`.
- a7d90c0 : sur 59c8d1e, `scenePhage` absent à l'import ; sur une copie de d6c32aa, la moitié du stock de S d'une
  cellule morte du Phage perdue (`monde.phi[0][i] *= 0.5` avant `mourirAuSol`) : « écart relatif de matière
  8.218608347980679e-9 », l'essai échoue.

## 2. J3-22 : ce que l'essai éprouve (`tests/phage.test.mjs`, 11 essais)

1. **(1)** sur 20 parties (graines 1 à 10, avec et sans Sphincter) de 1 200 tics, après chaque tic : Σ q_e (sortie du
   code, `travail.phage.qSortant`) ≤ ι_i·σ_i + 1e-12 ; la même somme recalculée de la règle depuis `fluxSortant` ;
   l'étiquette reçue par toutes les cellules ≤ l'envoyée ; chaque arête ≤ ι_i·F_e.
2. **(2)** ι ∈ [0 ; 1] sur toute la maille, après chaque tic.
3. **(3)** matière exacte (1e-12 en relatif, chaque k, chaque tic) ; Σ `etatJ2.mortPhage[k]` = matière des cellules qui
   meurent avec tPhage ≥ 30 (crochet `auDeces`), à 1e-9 ; au moins 3 morts ; Σ `mortPhage.cellules` = ce nombre, publié
   au tic ≡ 59.
4. **(4)** ι posé à 1 avant chaque tic sur la cellule 35 : vivante et tPhage = t aux tics 1 à 29, morte au 30e ; la 37,
   ι = 0 avant le 29e tic : vivante, tPhage = 1 au 30e ; **(4, seuil)** `marquerMortsPhage` : ι = 0,5 remet tPhage à 0,
   ι = 0,5000001 marque à 30.
5. **(5)** Sphincter fermé : max de ι en aval (cellules 21 à 40 tenues) à partir du tic 180 < 0,05 ; témoin sans
   Sphincter ≥ 0,05.
6. **(6)** deux processus (`tests/aides/phage.mjs`, `nice -n 19`) : mêmes empreintes de ι, tPhage et du monde à 1 200
   tics, avec et sans Sphincter.
7. **(lieu)** `chargerLieu` pose `etatJ2.phage.source` ; Éveil n'a pas de Phage. **(trame)** champ 40 = round(255·ι) sur
   les cellules révélées, 0 sur une cellule cachée ; `EVENEMENTS.mortPhage` = 49. **(source)** sources déplacées : ι > 0,9 ;
   les absorbeuses de la colonie ≥ 0,45. **(flux)** `cumulerFlux` range F > 0 et F < 0 du bon côté.

## 3. Non fait

- **La fièvre** (lieu, départ pré-simulé, objectif `sain`) : lot L4. Le départ pré-simulé avec Phage n'est pas éprouvé.
- **Rendu du champ 40** (voile violet, clignotement) : lot I3. **Aparté de `mortPhage`** : lot I5.
- **L'estimateur de l'expert pour `fermer`** (« lit l'étiquette en aval du site, sans simuler le Phage ») : lot de
  l'expert, hors R4.
- **J3-38 (a)** hors Phage, (b), (c), (d) : lots R6 à R9.

## 4. Écarts

1. **Le Sphincter lu par l'étiquette (Choix, au directeur § 6.1).** Le § 2.4 dit : « Un Sphincter fermé réduit le flux
   de ses arêtes à 2 %, donc l'étiquette aussi. Le Phage lit la conductance réduite par le transport : il n'a aucune règle
   propre au Sphincter. » Mesuré (§ 5.2) : sur la ligne en série vers le cœur, g × 0,02 sur les deux arêtes de la cellule
   20 ne réduit le flux moyen de l'arête 20 → 21 que de 1,30e-2 à 8,74e-3 par tic (− 33 %), et la croissance logistique
   (× e^6 en 1 200 tics) fait du moindre filet une infection : avec l'étiquette qui suit le flux seul, le point 5 tient 0
   fois sur 10 (ι en aval jusqu'à 0,544, 0,05 passé aux tics 648 à 750). Le lot multiplie q_e par min(facteurG_i ;
   facteurG_j), le facteur que les organes posent et que le transport lit (× 0,02 fermé, × 0,8 ouvert) : « donc
   l'étiquette aussi » à 2 %, sans constante propre au Sphincter. Le point 5 tient alors 10 sur 10 (ι en aval ≤ 4,9e-4).
2. **Le dénominateur du mélange (Choix).** À la lettre (σ_j,nouveau seul), une cellule qui perd du stock hors de ses
   arêtes (entretien, cœur, réserve) voit ι monter par la seule consommation : 490 tics hors de [0 ; 1] sur 20 parties,
   ι jusqu'à 1,98 (§ 5.2), le point 2 échoue (mutation P4). Le lot prend max(σ_j,nouveau ; σ_j,reste + Σ c entrants) :
   la consommation emporte les parts infectée et saine au prorata, une source (réserve, pompe) dilue.
3. **`fluxSortant` en Float64 × 8N**, et non 4N (§ 2.4) : Σ_k max(0 ; F_e,k) se cumule par sens, et une arête a deux
   sens (8·i + d, d la direction de `monde.voisin`).
4. **σ_i** est le stock mobile Σ_k (capacite·m + capaciteVeine·vol)·φ (la réserve et les chantiers n'y sont pas) ;
   σ_i pris au début du transport, σ_j,nouveau à sa fin. F_e,k = dt·g_e·(φ*_i − φ*_j), en matière par tic.
5. **Ordre dans `propagerPhage`** : source et absorbeuses, puis propagation, puis croissance ; une source non occupée n'a
   pas d'étiquette (la cellule de source morte est vide). Les trois sources de `scenePhage` sont toute la colonie : elles
   meurent au 30e tic (3 morts dans chaque partie à Sphincter, § 5.2).
6. **Une cellule déjà relevée par la maigreur** au tic où tPhage atteint 30 meurt de sa mort naturelle (`leguer`) et
   n'entre pas à la ligne « Mort par Phage ». Aucune partie mesurée n'en a eu (point 3 : ligne = cellules à tPhage ≥ 30).
7. **mortPhage** est publié au tic ≡ 59 (mod 60) du monde (« une fois par pouls ») : le pouls du monde, pas celui d'un
   organisme.
8. **Champ 40** : « cellules révélées » lu `org.revele` du joueur, et tenues (ι d'une case vide est 0 de toute façon,
   `retirer` remet le champ vivant à son défaut).
9. **J3-38 (a)** : l'essai (a7d90c0) vient après le code (5273321) ; vu échouer sur le code d'avant et sous une mutation
   de matière (§ 1.6), mais l'ordre essai d'abord n'est pas tenu pour lui.
10. **Point 4** : ι posé à la main avant chaque tic (la propagation et la croissance le gardent > 0,5 : vérifié à chaque
    tic) ; l'essai d'avant ne pouvait pas tenir ι = 0,5 exactement après un tic, d'où l'essai (4, seuil) sur
    `marquerMortsPhage` seul.

## 5. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, sous charge)

### 5.1 Mutations (`tools/sondes/mutations-r4.mjs`, une à la fois, copie jetable de d6c32aa)

Commande : `git worktree add --detach /home/user/r4-mut d6c32aa`, puis, du dépôt, `nice -n 19 node
tools/sondes/mutations-r4.mjs /home/user/r4-mut --json` (code 0, 1 min 37 s sous charge) ; `git status --short` de la
copie vide après.

| Id | Mutation | Échecs | Essais pris | Prise |
|---|---|---|---|---|
| P1 | `f_i` ôté de q_e (**nommée par la partie 2 § 6.1**) | 4 sur 11 | (1), (4), (source), (5) | oui |
| P2 | la source n'est pas posée à ι = 1 | 2 | (1), (source) | oui |
| P3 | la croissance logistique ôtée | 1 | (5) (le témoin ne passe plus 0,05) | oui |
| P4 | le dénominateur à la lettre | 2 | (1), (2) | oui |
| P5 | l'étiquette ne lit pas le facteur de conductance | 1 | (5) | oui |
| P6 | le flux négatif d'une arête n'est pas cumulé | 1 | (flux) | oui |
| P7 | le mélange sans ι_j·σ_j,reste | 4 | (3), (4), (source), (5) | oui |
| P8 | tPhage ne revient pas à 0 sous le seuil | 2 | (4), (4, seuil) | oui |
| P9 | la mort au 31e tic | 2 | (4), (4, seuil) | oui |
| P10 | enterrerPhage ôté de l'étape des morts | 2 | (3), (4) | oui |
| P11 | la ligne « Mort par Phage » sans la réserve | 1 | (3) | oui |
| P12 | l'événement mortPhage non publié | 1 | (3) | oui |
| P13 | le seuil de mort à ι ≥ 0,5 | 1 | (4, seuil) | oui |
| P14 | le champ 40 sur les cellules non révélées | 1 | (trame) | oui |
| P15 | le chargeur ne pose pas le Phage | 1 | (lieu) | oui |
| P16 | les absorbeuses ne prennent pas ι ≥ 0,5 | 1 | (source) | oui |

16 sur 16 prises. Avant 915c6b5, P6, P13, P14 et P16 survivaient (0 échec sur 8, copie de 5273321) ; P1 n'était prise que
par les points 4 et 5.

### 5.2 Le Phage en scène : `tools/sondes/phage-r4.mjs` (10 graines, 1 200 tics, avec et sans Sphincter)

Commandes : `nice -n 19 node tools/sondes/phage-r4.mjs --graines 1-10 --tics 1200 --json`, puis la même avec
`--sans-facteur`, puis avec `--litterale`. Bilans :

| Lecture | Point 5 (Sphincter, ι aval < 0,05) | ι aval max, Sphincter | Témoin ≥ 0,05 | Tics hors [0 ; 1] | ι max | Morts du Phage (20 parties) | Écart de matière max | Flux 20 → 21 témoin / Sphincter | Temps (20 parties) |
|---|---|---|---|---|---|---|---|---|---|
| le lot (facteurG 1, dénominateur max) | 10 sur 10 | 4,93e-4 | 10 sur 10 | 0 | 1 | 82 | 3,9e-15 | 1,30e-2 / 8,74e-3 | 1 535 ms |
| `--sans-facteur` (le flux seul) | **0 sur 10** | 0,544 | 10 sur 10 | 0 | 1 | 108 | 3,7e-15 | 1,30e-2 / 8,75e-3 | 1 669 ms |
| `--litterale` (σ_j,nouveau seul) | 10 sur 10 | 4,8e-3 | 10 sur 10 | **490** | **1,98** | 267 | 3,7e-15 | 1,17e-2 / 7,46e-3 | 2 278 ms |

Par graine (lecture du lot) : témoin, ι en aval passe 0,05 aux tics 488 à 497 et monte à 0,503–0,536 ; 3 à 6 morts du
Phage (« Mort par Phage » 6,44 à 8,75 S et 3,16 à 3,43 P) ; 25 à 28 cellules sur 40 à la fin. Sphincter : 3 morts (les
trois sources, au tic 30), 6,43 S et 3,15 P, 29 cellules à la fin, ι en aval 3e-4 à 5e-4. `--sans-facteur`, Sphincter :
ι en aval passe 0,05 aux tics 648 à 750 (graines 7 et 3 les plus tôt) ; le Sphincter retarde l'aval de 160 à 256 tics, il
ne l'isole pas.

**Coût de J3-22** : 20 scènes × 1 200 tics en 1 535 ms (somme des parties, sous charge), soit 0,0004 heure-cœur (seuil
du cahier : 0,02). `nice -n 19 node --test tests/phage.test.mjs` : 11 essais, voir § 7.

## 6. Au directeur

1. **Le Sphincter et l'étiquette (§ 4.1).** Le § 2.4 dit à la fois « réduit le flux de ses arêtes à 2 %, donc
   l'étiquette aussi », « aucune règle propre au Sphincter », et J3-22 (5) demande ι en aval < 0,05. Le flux seul n'y
   arrive pas (0 sur 10, § 5.2). Proposition : adopter le Choix du lot (q_e × min(facteurG_i ; facteurG_j), le facteur
   des organes que le transport lit déjà ; 10 sur 10) ; autres voies : une étiquette coupée à 0 sur une arête fermée, ou
   un point 5 qui ne demande qu'un retard (≥ 150 tics sur le témoin, tenu 10 sur 10 à la lettre : 160 à 256). Sans le Choix, fermer ne sauve pas
   le cœur de La fièvre (l'aval dépasse 0,5 en 1 200 tics dans 6 graines sur 10 : graines 3, 4, 6, 7, 9 et 10, § 5.2).
2. **Le dénominateur (§ 4.2)** : à confirmer ; à la lettre, ι sort de [0 ; 1] (point 2 du critère).
3. **`fluxSortant` 8N au lieu de 4N (§ 4.3)** : à confirmer.
4. **Source et colonie** : dans La fièvre comme dans `scenePhage`, les sources sont sur la colonie ; à ι = 1 elles meurent
   en 30 tics dès qu'elles sont tenues, et toute absorbeuse du gisement repart d'au moins 0,5 à chaque tic : le cahier (partie 5, l. 5484)
   cite la partie 4 (§ 12) : « à ι > 0,5 une colonie absorbante meurt en environ 30 tics ». Rien
   n'est changé ; à garder en tête pour l'objectif de La fièvre (30 P en stock).
5. **J3-38 (a) écrit après le code (§ 4.9)** : à excuser ou à faire refaire.
6. **Décisions ouvertes sans objet ici** : aucune notion de commande neuve.

## 7. Suite complète, vérificateur, registres

Toutes les durées sont sous charge (conteneur, 4 cœurs partagés, `nice -n 19`).

**Premier passage complet** (`nice -n 19 npm test`, lancé sur 5273321 pendant que les essais de 915c6b5 à a7d90c0
s'écrivaient : un passage d'un arbre en mouvement, pour voir tôt) : `# tests 2020`, `# pass 2014`, `# fail 6`,
`# skipped 0`, `# todo 0`, `# duration_ms 1055242` (≈ 17,6 min). Les six échecs sont exactement ceux de la dette : 426,
427 (« coupe de tronc est contournée », « vraie boucle »), 540 (« exploration sans cible reste clairsemée »), 542, 543
(« famine … le tiers lointain survit »), 1913 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »).

**Vérificateur** (`nice -n 19 npm run verifier`, sur a7d90c0 et les documents de ce commit) : code 0 ; « documents : 6
actes, un épilogue, 23 lieux, tableau des actes à jour », « recalages : 0 lieu livré, 0 clé changée, toutes inscrites »,
« vérification : 220 fichiers, syntaxe correcte ».

**Registres** : `node tools/verif-j3.mjs --registre` rend `"ok":true`, 114 critères (`passe` 10, `a faire` 75,
`en cours` 28, `echoue` 1) ; J3-22 passe (réserve du § 6.1 inscrite), J3-38 en cours. `node tools/verif-j3.mjs --taches`
rend `"ok":true`, aucune violation, deux attentes : P0-2 (contre-épreuve à désigner) et R4-1 (« aucune contre-épreuve
inscrite »). `criteres.md` rendu par `node tools/verif-j3.mjs --criteres-md`. Budget : ligne R4, 0 run, 0 heure-cœur.

**Passage complet sur la tête du lot** : § 7.1 (après le commit de ce rapport).

### 7.1 Passage complet sur la tête du lot (acd7ae2)

`nice -n 19 npm test`, sur acd7ae2 : `# tests 2021` (2 020 + l'essai de `tests/rivales-matiere.test.mjs`), `# pass 2015`,
`# fail 6`, `# skipped 0`, `# todo 0`, `# duration_ms 1038165` (≈ 17,3 min sous charge). Les six échecs sont exactement
ceux de la dette : 426, 427, 540, 542, 543, 1914 (« trésor : à deux nutriments … base de non-régression prise à
05807ab ») ; aucun échec d'allocation intermittent à ce passage.

**Échecs rejoués seuls, sur acd7ae2** (`nice -n 19 node --test --test-name-pattern=… <fichier>`) :

| Commande | Résultat |
|---|---|
| `--test-name-pattern="coupe de tronc est contournée\|vraie boucle est contournée" tests/coupe.test.mjs` | `# tests 2`, `# fail 2` (les deux de la dette) |
| `--test-name-pattern="prélève chacun pour lui-même" tests/tresor.test.mjs` | `# tests 1`, `# fail 1` (celui de la dette) |
| `--test-name-pattern="exploration sans cible reste clairsemée\|le tiers lointain survit" tests/emergence.test.mjs` | `# tests 3`, `# fail 3` (les trois de la dette) |

Ils échouent seuls comme dans la suite : ce sont les échecs connus, non nés de ce lot.

`nice -n 19 node --test tests/phage.test.mjs` seul : `# tests 11`, `# pass 11`, 4,5 s (temps réel, sous charge).

## 8. Corrections après contre-épreuve

Contre-épreuve : docs/v2/j3/contre-r4.md (c1d6375), « non tenu » : un majeur (D1), cinq mineurs (m1 à m5). Chaque
reproduction est rejouée d'abord, sur j3 à c1d6375 ou dans la copie jetable /home/user/r4c-essai ; tout est au conteneur,
**sous charge**, `nice -n 19`, au plus deux processus lourds. Commits, dans l'ordre :

| Commit | Genre | Contenu |
|---|---|---|
| 0a9d59e | essais seuls | J3-22 (3) et J3-38 (a, Phage) : matière de départ ≤ 1 000 par nutriment (m3) ; J3-22 (6) refondu, forme d'avant citée (m1) ; J3-22 (mort, repousse) et J3-22 (σ) (m2) ; `tests/aides/phage.mjs`, mode `serie` ; fumée de P17 à P22 (l'essai d'avant refondu en citant sa forme) |
| 4279743 | code | `scenePhage` : gisement de S de 100 par case au lieu de 1e7 (m3, forme d'avant citée) ; commentaire de phage.js à −33 % (m5) |
| 106feab | outil | `tools/sondes/mutations-r4.mjs` : P17 à P22 |
| (le commit de ce paragraphe) | document | ce § 8, criteres.json et criteres.md (J3-22 « en cours », J3-38), taches.md (R4-1) |

### 8.1 D1 (majeur) : J3-22 inscrit « passe » avant la décision sur les deux Choix

**Rejoué, réel.** Dans la copie, `const fe = 1;` (la lettre, « aucune règle propre au Sphincter ») : `not ok 1 - J3-22
(5)`, « graine 1 : ι en aval, Sphincter fermé : 0.47638619598090504 (passe 0,05 au tic 750) ». `den = sn;` (σ_j,nouveau
seul) : `not ok 1 - J3-22 (2)`, « graine 1, Sphincter false : {"t":1,"i":196,"v":1.0125057603830374} ». La sonde, sur
4279743 (`nice -n 19 node tools/sondes/phage-r4.mjs --graines 1-10 --tics 1200 --json`, puis avec les lectures) :

| Lecture | point5 | avalMaxSphincter | ticsHors | maxIota | mortsPhage | pireMatiere | flux20 témoin / Sphincter |
|---|---|---|---|---|---|---|---|
| le lot | 10 | 4,928e-4 | 0 | 1 | 82 | 3,87e-15 | 1,3005e-2 / 8,7445e-3 |
| `--sans-facteur` | **0** | 0,5436 | 0 | 1 | 108 | 3,68e-15 | 1,3005e-2 / 8,7501e-3 |
| `--litterale` | 10 | 4,84e-3 | **490** | **1,9787** | 267 | 3,68e-15 | 1,1742e-2 / 7,4635e-3 |
| `--litterale --sans-facteur` | **0** | 0,7643 | 490 | 1,9787 | 376 | 3,68e-15 | 1,1742e-2 / 7,1771e-3 |

Les chiffres sont ceux de la contre-épreuve et du § 5.2, le gisement fini compris (pireMatiere est celui de P, que m3 ne
change pas). **Correction** : le défaut n'est pas dans le code mais dans l'état inscrit. Le § 6.2 de la partie 2 dit :
« La décision s'écrit au § 0 du cahier du J3 avant le code ». Aucune des décisions 58 à 103 ne pose le facteur sur
l'étiquette ni le dénominateur, et la décision 99 (i) (« Le facteur du Sphincter vaut aussi dans les veines, g × min(fG_i,
fG_j) (§ 9) ») porte sur la conductance du transport, non sur l'étiquette. J3-22 est donc remis **« en cours »** dans
criteres.json et criteres.md. Sa valeur dit que les points 2 et 5 attendent la décision sur les deux Choix, avec les
mesures à la lettre. C'est la forme de contre-i2.md D1 (J3-87 « en cours » jusqu'à la décision). Le code garde les deux
Choix : il ne change pas avant la décision (§ 6.2 de la partie 1). Si la décision adopte les deux Choix, J3-22 passe à
« passe ». Sinon, le code (phage.js l. 182 et 193) et les essais (5) et (2) suivent la décision, refondus en citant leur
forme d'avant.

### 8.2 m1 : point 6 sur la seule graine 1, et tPhage nul au tic 1 200

**Rejoué, réel** (`scratchpad/r4c/tp2.mjs`, les plages de tics où tPhage n'est pas nul partout) : tics 1 à 29 dans les 20
parties (les trois sources), puis, sans Sphincter seulement, de 1 044 à 1 174 selon la graine (graine 1 : 1 078 à 1 106 et
1 108 à 1 151) ; rien au tic 1 200. **Correction** (essai seul, 0a9d59e) : J3-22 (6) refondu, forme d'avant citée en
commentaire. Il joue maintenant les graines 1 à 10, avec et sans Sphincter, en deux processus (`tests/aides/phage.mjs
serie 1200`). Il compare le relevé du tic 1 200 (les assertions d'avant sont gardées), celui du tic 20 (tPhage non nul y
est exigé) et la suite des empreintes de ι et de tPhage à chaque tic. Il exige aussi au moins 29 tics à tPhage non nul.
**Vu échouer** sous une mutation qui rend tPhage non déterministe hors de la graine 1 (P22) : forme neuve `not ok`,
« graine 2, Sphincter false : deux processus » ; la forme d'avant passe (`# pass 1`, `# fail 0`).

### 8.3 m2 : remises à 0 à la mort et σ_i sans essai

**Rejoué, réel** : C8, C9 et C11 survivaient aux 12 essais (contre-r4.md § 1.5). **Correction** (essais seuls, 0a9d59e ;
le code était juste, rien n'y change) :
- J3-22 (mort, repousse), graines 1 à 10 : la cellule 35, tenue à ι = 1, meurt au 30e tic ; elle a alors ι = 0 et
  tPhage = 0. `naitre` la fait repousser au même endroit, où elle a ι = 0 et tPhage = 0. Un tic plus tard, elle vit, avec
  tPhage = 0 et ι ≤ 0,5. Sous C8 (P17) : « graine 1 : ι de la cellule morte » ; sous C9 (P18) : « graine 1 : tPhage de la
  cellule morte ».
- J3-22 (σ) : (1) dans une partie, l'étape `transport` est enveloppée, et le stock mobile est recalculé avant et après
  elle. Sur 60 tics, `sigmaAvant` = le stock du début et `sigmaApres` = celui de la fin, à 1e-12 ; le transport change σ.
  (2) `propagerPhage` seul : le transport déplace F = 0,3·σ_S de la cellule 26 à la 27, avec ι 0,6 et 0,2. On vérifie ι
  après le mélange et la croissance, à 1e-12, calculé avec σ_i,reste = σ_i,début − F. Les valeurs sont prises telles que
  les deux lectures du dénominateur s'accordent, donc l'essai ne dépend pas du Choix de D1. Sous C11 (P20) : « ι_i
  0.4955620478628662, attendu 0.6012 » ; sous σ du début recalculé à la fin (P21) : « tic 1, cellule 196 : σ du début
  0.31602772199857926, attendu 0.32000000000000006 ».

### 8.4 m3 : tolérance de matière diluée par le gisement de S

**Rejoué, réel** (`scratchpad/r4c/gis.mjs`) : matière de S au départ 30 000 086,4 ; l'écart absolu de S va de 1,9e-8 à
7,5e-8 sur 1 200 tics. C'est le bruit d'arrondi d'un sol de 1e7 (ulp 1,9e-9), si bien qu'aucune tolérance sur cette scène
ne peut prendre une fuite de 1e-9 par tic. Rapporter l'écart à la matière hors du gisement n'y change rien : le bruit vient
du gisement lui-même. **Correction** : on pose un gisement de S fini. Essai d'abord (0a9d59e) : J3-22 (3) et J3-38 (a,
Phage) exigent une matière de départ ≤ 1 000 par nutriment. Ils échouent sur le code d'avant, « graine 1, Sphincter false,
k 0 : matière de départ 30000086.4 (au plus 1 000, sinon l'écart relatif est dilué) ». Puis le code (4279743) :
`scenePhage`, `quantite: 100` par case, forme d'avant citée. L'absorption ne lit pas la quantité du sol tant qu'il en
reste (transport.js, l. 708 à 719) : les cellules 38 à 40 prennent de 16,0 à 18,1 S chacune en 1 200 tics. Les empreintes
de ι et de tPhage au tic 1 200 sont identiques à 100 et à 1e7, sur les 20 parties, et les morts aussi (graine 1 : 6 et
3). La matière de S au départ vaut 386,4 ; l'écart absolu de S tombe à 2,3e-13 à 8,5e-13 et l'écart relatif à 2,2e-15
au plus. Le gisement tient environ 6 000 tics. C10 (P19) est prise par 3 essais sur 14 : J3-22 (3), J3-22 (σ) et J3-38
(a). Ce n'est pas une donnée de lieu : `scenePhage` est un Choix de ce lot (§ 1.5).

### 8.5 m4 : J3-38 (a) écrit après son code — au directeur

**Rejoué** : `git log --oneline 59c8d1e..4fb20ba` met a7d90c0 (essai) après 5273321 (code). C'est déclaré (§ 4.9). **Non
corrigé ici** : l'histoire de j3 ne se réécrit pas (aucune poussée forcée). L'essai a été vu échouer sur le code d'avant
(scène absente) et sous une perte de matière (§ 1.6). Depuis 0a9d59e, il est aussi vu échouer, avant le code 4279743, par
son assertion d'échelle. P19 le prend. Proposition au directeur : l'excuser comme 69 (f) l'a fait pour P0.

### 8.6 m5 : le commentaire de phage.js

**Rejoué, réel** : flux20Temoin 1,3005e-2 et flux20Sphincter 8,7445e-3 (§ 8.1), soit −32,8 %. **Correction** (4279743) :
« ne réduit le flux moyen de l'arête 20 → 21 que de 33 % (1,30e-2 → 8,74e-3 par tic) ». C'est un commentaire, sans essai.

### 8.7 Mutations après correction

`nice -n 19 node tools/sondes/mutations-r4.mjs /home/user/r4c-essai --json` (copie jetable à 106feab, une à la fois ;
code 0 ; 2 min 21 s sous charge ; `git status --short` de la copie vide après) : **22 sur 22 prises**. Essais :
tests/phage.test.mjs, 13 essais ; P19 joue aussi tests/rivales-matiere.test.mjs.

| Id | Échecs | Id | Échecs | Id | Échecs |
|---|---|---|---|---|---|
| P1 (nommée) | 6 sur 13 | P9 | 3 | P17 (C8) | 1 : (mort, repousse) |
| P2 | 3 | P10 | 3 | P18 (C9) | 1 : (mort, repousse) |
| P3 | 2 | P11 à P16 | 1 chacune | P19 (C10) | 3 sur 14 : (3), (σ), J3-38 (a) |
| P4 | 2 | | | P20 (C11) | 1 : (σ) |
| P5 | 1 : (5) | | | P21 (σ du début à la fin) | 1 : (σ) |
| P6 | 1 | | | P22 (graines du point 6) | 4 : (1), (4), (6), (mort, repousse) |
| P7 | 7 | | | | |
| P8 | 2 | | | | |

### 8.8 Au directeur (en plus du § 6)

1. **D1, les deux Choix** (§ 6, points 1 et 2) : J3-22 reste « en cours » jusqu'à la décision. Pour le Sphincter, la
   décision dit aussi ce que fait un Sphincter **ouvert**. Le Choix y passe l'étiquette à × 0,8, et le cahier ne prévoit
   rien pour ce cas ; ce n'est pas mesuré ici. Voie possible : le facteur seulement sur une arête fermée (× 0,02), 1 sur
   une arête ouverte.
2. **m4** : J3-38 (a) écrit après son code (a7d90c0 après 5273321), à excuser ou à faire refaire.
3. **Ordre « propagerPhage avant perirHorsTissu »** (contre-r4.md § 5 point 2) : il ne change rien avec le σ du lot
   (C3 équivalente), et aucun essai ne peut le garder. Il est tenu au code, comme le § 5.3 le pose.

### 8.9 Suite complète, vérificateur, registres (sur 106feab et les documents de ce § 8)

Toutes les durées sont prises **sous charge** (conteneur, 4 cœurs partagés, `nice -n 19`).

- `nice -n 19 npm test` : `# tests 2024`, soit 2 021 et les trois essais neufs (J3-22 (mort, repousse), J3-22 (σ), et la
  fumée de P17 à P22). `# pass 2018`, `# fail 6`, `# skipped 0`, `# todo 0`, `# duration_ms 1039186` (≈ 17,3 min). Les six
  échecs sont ceux de la dette : 426, 427, 540, 542, 543 et 1917 (« trésor : à deux nutriments … base de non-régression
  prise à 05807ab »). Aucun échec d'allocation.
- Rejoués seuls (`nice -n 19 node --test --test-name-pattern=…`) : coupe.test.mjs, les deux coupes, `# fail 2` sur 2 ;
  tresor.test.mjs, « prélève chacun pour lui-même », `# fail 1` sur 1 ; emergence.test.mjs, l'exploration clairsemée et
  les deux famines, `# fail 3` sur 3. Ce sont les échecs connus, non nés de ce lot.
- `nice -n 19 npm run verifier` : code 0. « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour »,
  « recalages : 0 lieu livré, 0 clé changée, toutes inscrites », « vérification : 220 fichiers, syntaxe correcte ».
- `node tools/verif-j3.mjs --registre` : `"ok":true`, 114 critères (passe 9, a faire 75, en cours 29, echoue 1) ; J3-22
  passe de « passe » à « en cours ». `node tools/verif-j3.mjs --taches` : `"ok":true`, aucune violation ; attentes P0-2
  et R4-1 (seconde contre-épreuve à faire). `criteres.md` est rendu par `--criteres-md`.
- `nice -n 19 node --test tests/phage.test.mjs tests/rivales-matiere.test.mjs` : `# tests 14`, `# pass 14`.
