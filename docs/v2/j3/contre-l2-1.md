# Contre-épreuve de la tâche L2-1 du J3 (Le dédale, relevé et données)

**Tâche éprouvée.** Lot L2, tâche 1 « relevé et données » (partie 4 § 8.1 ; décision 107 : L2 en quatre tâches, avec
90 (f) : rejouer A1 (5, dédale) sur dedale.json). Rapport de l'auteur : `docs/v2/j3/lot-l2-1.md`. Commits, dans l'ordre
(`git log --oneline f2ae7cb..a7933e9`) : 6821849 (essais), 00e9a7e (code et données), a7d66af (essai de fumée), 7442e49
(sonde), a7933e9 (rapport et registres). Les cinq messages commencent par « v2 : » et finissent par les deux lignes
demandées (comparaison des deux dernières lignes de chaque message : 5 sur 5).

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de L2-1.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-l21, à a7933e9 : la copie propre (npm test, verifier, registres, relevés rejoués) ;
- /tmp/contre-l21-essais : la copie jetable de l'ordre essai/code (6821849, 00e9a7e, a7d66af, 7442e49), puis des
  mutations, une à la fois, à a7933e9.

Mes sondes restent au bloc-notes de la session, dossier `contre-l21/` : `mutations.mjs` (une mutation, ses fichiers
d'essais, restauration), `bfs.mjs` (plus court chemin relu du JSON sans le code du jeu), `r-independant.mjs` (r de J3-74
recompté sans `tools/verif-dedale.mjs`). Toute durée est prise au conteneur, **sous charge** (4 cœurs partagés, `uptime`
jusqu'à 4,89 pendant la suite), sous `nice -n 19`, avec au plus 2 processus lourds à la fois.

## 1. Ordre essai puis code

| Commit d'essais | Fichiers | Sur le code d'avant | Après le code |
|---|---|---|---|
| 6821849 | verif-dedale, lieux-acte2, verifier-recalages, arene-acte2, donnees-lieux | 9 échecs sur 51 : `tests/verif-dedale.test.mjs` (module absent), L2 (1) lieuLivre, les cinq essais du Dédale de J3-60, les deux essais « Leviers » de J3-84 | 00e9a7e : 61 sur 61 (le fichier verif-dedale compte alors ses 11 essais) |
| a7d66af | fumée de prix-pas-l2 (`--test-name-pattern prix-pas-l2`) | 1 sur 1 en échec (« expected: 0, actual: 1 ») | 7442e49 : 1 sur 1 |

`git show --stat` : 6821849 et a7d66af ne touchent que `tests/` ; 00e9a7e et 7442e49 ne touchent aucun fichier de
`tests/`. Le chiffre de l'auteur (« 9 échecs sur 51 ») est reproduit. Les deux essais J2-50 refondus passent sur le code
d'avant (ils sont lus sur les seules lignes de l'acte I) ; leur forme d'avant est citée dans l'essai.

## 2. Suite, vérificateur, registres

- `nice -n 19 npm test` sur a7933e9 : `# tests 2080`, `# pass 2074`, `# fail 6`, `# duration_ms 1174034` (19 min 34 s
  réel, sous charge). Les six échecs sont ceux de la dette, et eux seuls : 427, 428 (coupe de tronc contournée, vraie
  boucle), 541 (exploration clairsemée), 543, 544 (famine, tiers lointain), 1960 (« trésor : à deux nutriments … base de
  non-régression prise à 05807ab »). Aucun échec d'allocation intermittent. A1 (5, dédale) passe (n° 583, 12,1 s sous
  charge ; l'auteur dit 9,5 s).
- `nice -n 19 npm run verifier` : code 0 (« recalages : 0 lieu livré, 0 clé changée, toutes inscrites » ; « vérification :
  221 fichiers, syntaxe correcte »).
- `npm run verifier-ecran` : code 0 ; « dedale : pas encore livré (lot L2) », comme les cinq autres lieux ; le couloir de
  substitution gagne au tic 890.
- `node tools/verif-j3.mjs --registre` : `"ok":true`, 114 critères. `--criteres-md` rend `criteres.md` à l'identique
  (`git status` vide après). `--taches` avant cette inscription : `"ok":true`, aucune violation, attente « L2-1 : aucune
  contre-épreuve inscrite ».

## 3. Critères portés

| Point | Verdict | Constat |
|---|---|---|
| J3-60, ligne du Dédale (points 1, 3 à 8) | tenu | lieux-acte2 13 sur 13. `dedale.json` comparé clé à clé au JSON du § 3.5 : aucune clé en plus ni en moins, une seule valeur différente, l'observateur, écrit au cahier « (laborantin commun, § 2.2) » et repris du JSON commun du § 2.2 sans `abri` (Choix de L1, identique à l'essai). Plus court chemin recompté **sans le code du jeu** (`bfs.mjs` : grille relue du JSON, anneau rᵢ² < d² ≤ rₑ², brèches bornes comprises, 8 voisines, diagonale fermée) : L0 151 en (103, 72) ; G0 0, b1 30, b2 81, G3 158, G4 221, G5 202, G6 263, comme le § 3.5. La phrase de nécessité est mot pour mot la ligne « Le dédale \| Déplacer le cœur » de revision3.md (l. 809). |
| J3-68, J3-70, J3-73, J3-74 : outil, relevé et verdict (mesure à la tâche 2) | tenu (outil) ; non mesurables ici | verif-dedale 11 sur 11 ; les six mutations nommées par l'auteur prises (§ 4). Relevé de l'auteur rejoué : `nice -n 19 node tools/verif-dedale.mjs --variante inerte,naif,aleatoire,expert,novice --graines 1-10` (138 s réel, sous charge) : 50 lignes, **identiques** à `verif-dedale-l2-1.jsonl` hors le champ `secondes`. Recompté sur le relevé : 0 victoire sur 50 ; causes 19 plusDeCoeur, 30 plusDeCellule, 1 finDatee ; avance 6 à 19 ; expert 44 à 63 pas (moyenne 53,3), r médian 0,270 ; novice r médian 0,273 ; aucun `tic100`, aucun G3 tenu ; rayon² au plus 389 ; matière 1,09·10⁻¹⁴ au plus. r recompté **sans l'outil** (`r-independant.mjs`, expert, graines 1 à 3) : 0,26879, 0,32037, 0,25886, égaux aux `traversee.r` du relevé. |
| J3-73 (c), avant-goût sur 10 graines | tenu (relevé) ; non jugé (20 graines) | `nice -n 19 node tools/arene.mjs --lieu dedale --automate novice --fermer deplacerCoeur --critere 73c --graines 1-10` (50 s réel) : 21 lignes identiques à `arene-dedale-73c-l2-1.jsonl` hors `temps` ; privé 0 victoire sur 10 (0 deplacerCoeur), muni 0 sur 10 (28 à 60 deplacerCoeur, 48 à 73 pas). |
| J3-84, tableau « Leviers » | tenu | verifier-recalages 7 sur 7 ; trois mutations nommées prises ; leviers 1 et 2 de données (clés de l'outil = clés du registre, essai (1)), 3 « au directeur », 4 « décision 38 » : la décision 38 (O-5, `migrationBornee`, « seulement si J3-73 (c) manque ») est adoptée au § 0.8 (« 35 à 42. Adoptées. »). |
| Levier 1 : borne de J3-60 (5) | tenu | `--longueurs` : y0 70 → 151, 68 → 150 ; `bfs.mjs` : 66 → 148, 68 → 150, 72 → 154. Seul y0 68 reste dans 150 à 158 (D7 de l'auteur). |
| Levier 3, mesure au directeur (D2) | tenu | `nice -n 19 node tools/sondes/prix-pas-l2.mjs /tmp/contre-l21-essais 1.5 --variante expert --graines 1-10` (26 s réel) : 0 victoire sur 10, pas moyen 55,7, avance moyenne 10,6, r moyen 0,4678, r médian 0,269 (recompté des dix lignes), comme le § 5.3. |
| A1 (5, dédale) sur dedale.json (décision 90 f) | tenu | passe dans npm test ; mutation X1a (candidat deplacerCoeur de l'expert ôté) le fait échouer. Non refondu : 12 s sous charge. |
| lieuLivre et verifier-ecran (D3) | tenu | arene-acte2 9 sur 9 ; mutations Mp et Mq prises ; aucun essai de J3-100 n'est touché par le diff. |
| J3-81 (ligne du lieu) | non vérifiable | porte sur politique-dedale.js (tâches 2 et 4), absente. |

## 4. Mutations

Dans la copie jetable à a7933e9, une à la fois, avec `git checkout -- src tools tests` après chacune (`mutations.mjs`).
Base : les fichiers visés passent sans mutation (61 sur 61, fumée 1 sur 1, A1 (5, dédale) 1 sur 1).

| Id | Mutation | Essai qui échoue |
|---|---|---|
| Ma | borne 7 200 lue « au plus » | verif-dedale (4) J3-68 |
| Mb | r moyen pris sur les graines 1 à 10 | verif-dedale (4) J3-68 et J3-74 |
| Mc | sortie du cœur de départ non comptée sous sansDeplacer | verif-dedale (4) J3-73, (5) |
| Md | levier 2 avant le levier 1 | verif-dedale (5) |
| Me | brèche du levier 1 d'une rangée | verif-dedale (1) (4 essais) |
| Mf | levier 4 rendu comme un essai de données | verif-dedale (5) |
| Mg | brèche C déplacée dans dedale.json | J3-60 (5) |
| Mh, Mh2 | G3 mal dosé ; b1 déplacé | J3-60 (6) ; J3-60 (5) |
| Mi | ambition 3 au Dédale | J3-60 (5 essais) |
| Mj | rang 7 | J3-60 (2 essais) |
| Mk | phrase de nécessité changée | J3-60 (3) |
| Ml | notion de la table (curiosite) absente du lieu | J3-60 (3), (4) et (7) |
| Mm | clés lues sans ôter les accents graves | verifier-recalages (L2), 2 essais |
| Mn | clé hors du levier acceptée | verifier-recalages (L2) |
| Mo | levier directeur sans décision accepté | verifier-recalages (L2) |
| Mp | lieuLivre réduit à lieuChargeable | arene-acte2 L2 (1) |
| Mq | livraison lue sans les données | arene-acte2 L2 (1) |
| Mr, Ms, Mt | sonde : refus du dépôt ôté ; prix non écrit (« la copie porte le prix ») ; prix d'avant mal relu | fumée prix-pas-l2 |
| X1a | candidat deplacerCoeur de l'expert ôté | A1 (5, dédale) |
| **S1 (signe, à moi)** | S prélevé de la traversée pris à l'envers | verif-dedale (2) expert |
| **O1 (ordre, à moi)** | chaîne du gradient : naïf ≤ aléatoire au lieu d'aléatoire ≤ naïf | verif-dedale (4) J3-70 |
| **E4 (oubli d'état, à moi)** | décisions des automates non comptées (`derniereDecision`) | verif-dedale (2) expert |
| **E1 (oubli d'état, à moi)** | `cumulPouls` jamais remis : le prélèvement « par pouls » devient cumulé | **aucun : survit** (11 sur 11) |
| **E2 (oubli d'état, à moi)** | cumul au premier pas non pris : la fenêtre de r part du tic 0 | **aucun : survit** (11 sur 11) |
| **E3 (oubli d'état, à moi)** | cumul à la sortie non pris : la fenêtre de r va au dernier tic | **aucun : survit** (11 sur 11) |

25 prises sur 28. Une remarque de méthode : au premier passage, Mr (refus ôté) a laissé `PRIX_PAS_COEUR = 1.5` dans
la copie jetable (la fumée joue alors la sonde sur sa propre racine ; l'essai le voit, « le dépôt est intact », mais ne
restaure pas) ; les dix mutations jouées après elle ont été rejouées sur une copie restaurée, mêmes verdicts.

## 5. Lecture du diff

- **Données d'un lieu** : `dedale.json` est le JSON du § 3.5 (§ 3). Aucune donnée d'un autre lieu n'est changée.
- **Règle neuve** : aucune dans `src/` (seuls `dedale.json` et une ligne de `notions.json` y changent). Les Choix
  (tableau « Leviers », `lieuLivre` pour verifier-ecran, chemin de règle `murs.anneaux`, r « exact » à un cœur) vont au
  directeur (D1, D3, D4, D5 de l'auteur).
- **Essais affaiblis** : les deux essais J2-50 sont refondus sur les lignes de l'acte I, forme d'avant citée ; la ligne
  de l'acte II reste éprouvée par `verifierNotions` et J3-60 (3), et l'ordre des lignes par J3-60 (3). Aucun essai
  retiré, sauté ni renommé.
- **Relevés** : rejoués, identiques (§ 3). Aucun relevé recopié.
- **État logique lu par l'écran** : aucun ; `tools/verif-dedale.mjs` est un outil de banc, il lit le monde après chaque
  tic sans rien y écrire (aucun état neuf), comme `tools/verif-lampe.mjs`.
- `crediterTresor` n'est appelé que par le transport (transport.js l. 757, prélèvement du cœur) : `cumul.coeur[0]` est
  bien le S prélevé, trésor et Lobe compris, somme de tous les cœurs (E5 de l'auteur, exact).

## 6. Défauts

Aucun défaut bloquant ni majeur. Mineurs :

- **m1 — la fenêtre de r (J3-74) et le prélèvement par pouls (J3-68) sans essai.** E1, E2 et E3 survivent : aucun
  essai ne fixe le début de la fenêtre (cumul au premier pas commandé), sa fin (cumul à la sortie) ni le prélèvement
  d'un pouls. Le code est juste (r recompté sans l'outil, graines 1 à 3 de l'expert, égal au relevé), mais J3-74 se
  jugera avec cet outil. *Attendu* : avant la mesure de J3-74 (tâche 2), un essai qui compare `traversee.preleve` à la
  différence des cumuls lus aux tics du premier pas et de la sortie (sur une partie qui sort, par la fabrique
  `politique`), et qui vérifie que la somme des `prelevement` égale le cumul du cœur sur la partie.
- **m2 — un recalage par le levier 1 rend trois essais rouges.** `dedale.json` à y0 68 à 72 (le levier 1 que le
  registre déclare) : J3-60 (5) échoue (« 150 !== 151 ») et deux essais verif-dedale (1) aussi (`DONNEES_BASE` figé à
  70). Le lot qui recalera devra les refondre (forme citée), ou les essais lisent la base dans les données. *Attendu* :
  le dire au registre des leviers ou dans l'essai.
- **m3 — deux Choix de `prochainEssai` non écrits.** « G3 tenu » se lit « tenu dans au moins la moitié des graines 1 à
  10 » (`g3Tenu >= ceil(n/2)`), et un J3-70 qui manque appelle le levier 1. Ni l'en-tête de l'outil ni lot-l2-1.md ne
  le disent. *Attendu* : les écrire comme Choix, au directeur avec D1.
- **m4 — relevé de l'arène mal décrit.** lot-l2-1.md § 7 dit `arene-dedale-73c-l2-1.jsonl` « en-tête, 20 lignes,
  résumé » ; le fichier a 21 lignes, sans résumé (l'arène imprime son résumé sur la sortie, pas dans le fichier).

Observation hors L2 (pré-existante, L1) : 19 parties sur 50 finissent par `plusDeCoeur` quand le cœur unique meurt, alors
que `objectifs-acte2.js` porte `CAUSES_PERTE.coeurDepartMort` (cause 8 du § 3.2) ; c'est le D8 de l'auteur, que je
confirme sur le relevé rejoué.

## 7. Verdict

**Tenu.** Chaque point porté par la tâche 1 est reproduit : données du § 3.5 (recomptées sans le code du jeu), outil
et verdict de J3-68, J3-70, J3-73, J3-74 (mutations prises, relevés rejoués à l'identique, r recompté), tableau
« Leviers » de J3-84, lieuLivre, A1 (5, dédale) sur dedale.json, mesure du levier 3. J3-68, J3-70, J3-73 (a, b), J3-74
et J3-81 attendent le Scripté (tâches 2 à 4) : ils ne sont ni tenus ni manqués ici. Mineurs m1 à m4 ; m1 est à faire
avant la mesure de J3-74.
