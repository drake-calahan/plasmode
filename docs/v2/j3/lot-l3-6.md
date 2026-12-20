# Lot L3 du J3, tâche 6 : Carmin, vérification après la décision 145

Cahier du J3, § 0.32, décisions 145 (f, g) et 146 (suite 21 : L3-5, puis **L3-6**, puis I5-carmin-b) ; partie 4 § 3.1
« Lieu 5, Carmin », § 5 « Lieu livré », § 8.1 (tâche 3 du lot de lieu : « vérification, gradient et nécessité »).
Cette tâche rejoue, à la tête de L3-5, J3-64 (graines 1 à 10), J3-70 (graines neuves 11 à 30), J3-71 (graines 1 à
20). Elle publie aussi :
- le raid et la parade (J3-35) ;
- le Jardinier (J3-36 b) ;
- le repu de l'expert (J3-16) ;
- la notion neuve (J3-75) ;
- la durée (J3-82).

Base : `j3` = 90a7508 (la contre-épreuve de L3-5). `src/` est inchangé depuis 36927d0, le commit du relevé de L3-5
(`git diff --stat 36927d0 HEAD -- src/` : vide). Toutes les parties sont jouées **sous charge** : 4 cœurs partagés avec
la file du J4, `nice -n 19`, deux processus lourds au plus. Aucune mesure de coût (décision 144 e). Aucune donnée de
lieu, aucune règle, aucun écran touchés. Aucun run de CI.

**En bref.**

| Critère | Verdict | Pourquoi |
|---|---|---|
| J3-64 (complet, graines 1 à 10) | **manque** | 0 victoire sur 10, stockInsuffisant 10 ; les 10 empreintes sont celles de L3-5 |
| J3-70 (11 à 30, gradient) | **manque** | complet 0 sur 20 (il en faut 18) ; naïf, aléatoire, inerte 0 sur 20 ; l'ordre, l'inerte et l'aléatoire tiennent, trivialement |
| J3-71 (1 à 20) | **tient à la lettre, nécessité non montrée** (145 f) | sansCiterne perd 20, stock moyen 49,3 P ≤ 85 ; cueillirSansCiterne perd 20 ; le complet perd aussi 20 |
| J3-35 (raid, parade) | **publié seulement** | préalable J3-64 manque (batterie R10) ; graines 1 à 10 : 0 raid dans les deux bras, donc 0 % et 0 % ; le complet et sansParade jouent la même partie (empreintes égales) |
| J3-36 (b) (Jardinier) | **publié seulement** | 0 sur 10 ; même partie que le complet à chaque graine (empreintes égales) ; batterie R10, 100 graines |
| J3-36 (a) (Glouton) | **publié seulement** (approche) | le Glouton n'existe pas (R10) ; pillerPartout perd 10 sur 10 |
| J3-16 (repu de l'expert) | **publié seulement** | S 7,7 %, P 0,0 % en moyenne sur 10 graines (seuil 30 %) ; batterie C5, 100 graines, lieu non livré |
| J3-75 (notion avant 2:00) | **publié seulement** (le § 3.1 publie Carmin sans verdict) | premier cran du Scripté : 23 parties sur 30 avant le tic 1 200 ; médiane 810 |
| J3-82 (durée) | **manque, non mesuré** | mesure de coût interdite tant que le J4 teste (144 e) ; L8 |

**Carmin n'est pas livré.** J3-64 et J3-70 manquent, donc la livraison du § 5 n'est pas préparée (décision 146 :
« Sinon, la suite s'arrête et les mesures viennent au directeur »). La suite 21 s'arrête ici ; voir § 6.

## 1. Fait

### 1.1 Commits (sur `j3`, après 90a7508)

| Commit | Genre | Contenu |
|---|---|---|
| 93754ea | essais seuls, vus en échec | `tests/verif-carmin.test.mjs` (11) et (12). Sortie avant le code : « not ok 1 - verif-carmin (11) … », « not ok 2 - verif-carmin (12) … », `# fail 2` ; `'undefined'` au lieu de `'function'` (lectureRaids et lectureNotion absentes) |
| 1ba31db | code | `tools/verif-carmin.mjs` : `lectureRaids` (J3-35) et `lectureNotion` (J3-75), publiées par `--verdict` (`publication.j335`, `publication.j375`). Après : verif-carmin (4), (4) bis, (6), (11), (12) passent 5 sur 5 |
| (suivant) | rapport et registres | ce rapport ; relevés `docs/v2/j3/verif-carmin-l3-6.jsonl` (160 parties), `docs/v2/j3/sonde-carmin-l3-6.jsonl` (expert, 10 graines), `docs/v2/j3/raids-carmin-l3-6.json` (complet, graines 11 à 30) ; `criteres.json` et `criteres.md` (J3-64, J3-70, J3-71) ; `taches.md` ; `batteries/budget.md` |

### 1.2 Ce que l'outil gagne (`tools/verif-carmin.mjs`)

**`lectureRaids(lignes, plage = [1, 10])`** lit J3-35 sur un relevé, à la règle de la partie 2 :
- Le bras parade est le Scripté complet, le bras sans parade la variante `sansParade`, sur les mêmes graines.
- L'issue est celle du premier raid de chaque partie : sauvé, tombé ou sans issue.
- Une graine sans raid compte comme échec dans les deux bras.
- Un premier raid sans issue (la partie finit avant `raidFini`) compte aussi comme échec dans les deux bras. C'est un
  **Choix** de la tâche, calqué sur la graine sans raid. Aucun cas dans le relevé.
- Elle rend la part des sauvés au bras parade, celle des tombés au bras sans parade, et `aLaLettre` (≥ 50 % et ≥ 80 %).
- Elle est publiée sans verdict : J3-35 se juge sur 100 graines (R10), et son préalable est J3-64.

**`lectureNotion(lignes)`** lit J3-75 sur les parties du Scripté complet :
- l'événement lu est le premier changement de cran du joueur (`evenements.retenueAcceptee`) ;
- elle rend le nombre de parties où il vient, combien avant le tic 1 200 (strictement), le min, le max et les quartiles
  (interpolation linéaire entre rangs).

Les mutations qui doivent faire échouer les essais (11) et (12) sont nommées dans leur commentaire. Aucune sonde de
mutations neuve : la contre-épreuve les applique.

### 1.3 Le relevé de vérification

Commandes, dans `/home/user/plasmode-j3`, deux files en parallèle au plus :
1. `nice -n 19 node tools/verif-carmin.mjs --variante complet --graines 1-30 --essai l3-6 --sortie <f>` ;
2. `nice -n 19 node tools/verif-carmin.mjs --variante sansCiterne,cueillirSansCiterne --graines 1-20 --essai l3-6
   --sortie <f>` ;
3. `nice -n 19 node tools/verif-carmin.mjs --variante sansParade,jardinier,pillerPartout --graines 1-10 --essai l3-6
   --sortie <f>` ;
4. `nice -n 19 node tools/verif-carmin.mjs --variante naif,aleatoire,inerte --graines 11-30 --essai l3-6 --sortie <f>`.

Les quatre fichiers sont réunis dans `docs/v2/j3/verif-carmin-l3-6.jsonl` (160 lignes). Le verdict se lit par
`node tools/verif-carmin.mjs --verdict docs/v2/j3/verif-carmin-l3-6.jsonl`, code 1 :
- `juges` : J3-64, J3-70, J3-71 sansCiterne, J3-71 cueillirSansCiterne ;
- `absents` : aucun (la graine 26 se joue jusqu'au bout depuis 145 a) ;
- `manques` : J3-64, J3-70.

## 2. Les critères, un à un

### 2.1 J3-64 : manque

- Le complet, graines 1 à 10 : 0 victoire, stockInsuffisant 10.
- Stocks finaux : 72,2 78,4 79,5 0,3 12,3 0,1 77,4 36,6 78,8 36,7 P (lignes de l'outil sur stderr).
- `detail.j364` : sEtoile 54,42 P ; partCiterne 0,244 ; antibiotique 0 ; c2Prise 0 ; citerneTardive 0,1 ; raids 0.
- Les 10 empreintes finales sont égales à celles du complet de `verif-carmin-l3-5.jsonl` (par exemple 488 081 498 à la
  graine 1, 144 456 481 à la graine 2) : la tête rejoue L3-5 à l'identique.
- `node tools/verif-carmin.mjs --prochain docs/v2/j3/verif-carmin-l3-6.jsonl` rend `directeur` : « aucune condition
  de levier du § 3.1 ne tient (S* 54.4 P, antibiotique 0 %, C2 prise 0 %, Citerne tardive 10 %) ».

### 2.2 J3-70 : manque

| Variante, graines 11 à 30 | Victoires | Causes (lignes de l'outil) | Stock moyen (`publication.variantes`) |
|---|---|---|---|
| complet | 0 sur 20 | stockInsuffisant 15, plusDeCellule 4 (graines 11, 17, 25, 29), plusDeCoeur 1 (14) | S* 36,6 P (médiane, `publication.verification`) |
| naïf | 0 sur 20 | stockInsuffisant 19, plusDeCellule 1 | 20,6 P |
| aléatoire | 0 sur 20 | stockInsuffisant 12, plusDeCoeur 5, plusDeCellule 3 | 11,9 P |
| inerte | 0 sur 20 | plusDeCellule 12, plusDeCoeur 8 | 0 P |

- Le Scripté doit gagner au moins 18 sur 20 : **non** (0).
- L'ordre inerte ≤ aléatoire ≤ naïf ≤ Scripté tient, trivialement (0 partout) ; l'inerte ne gagne rien ; l'aléatoire
  perd 20 (≥ 14). `detail.j370` : `ordre: true`, `naifPerd: 20`.
- Les meilleurs stocks du complet sur 11 à 30 : 77,0 (graine 20), 76,6 (16), 75,4 (27). Le plafond de la livraison
  (≈ 78 à 80 P) se retrouve sur les graines neuves.
- Effondrements (stock final sous 17,5 P, le seuil de lot-l3-5.md § 2) : 7 graines sur 20 (11, 14, 17, 19, 21, 25,
  29). Avec 4, 5 et 6 de la livraison, cela fait 10 sur 30.
- La graine 26, qui plantait à L3-3, finit au tic 7 200 : 43,46 P, un raid (§ 2.4). C'est la valeur de la tête que
  publie m2 de contre-l3-5.md.

Le complet de 11 à 30 est donc pire qu'à L3-3 : 0 sur 20, S* 36,6 contre 40,1 P (médiane sur 19 parties).

### 2.3 J3-71 : tient à la lettre, nécessité non montrée (145 f)

| Variante, graines 1 à 20 | Perd | Stock moyen à la fin | Seuil |
|---|---|---|---|
| sansCiterne | 20 sur 20 | 49,3 P (au plus 73,6 P, graines 8 et 16) | perd ≥ 18 et moyenne ≤ 85 P : tient |
| cueillirSansCiterne | 20 sur 20 | 22,0 P | perd ≥ 18 : tient |
| complet (pour l'appariement) | 20 sur 20 | S* 36,6 P (`publication.necessite`) | — |

- Le complet perd les mêmes 20 graines. La nécessité de la Citerne n'est donc pas montrée : la décision 145 (f) garde
  l'inscription « tient à la lettre, nécessité non montrée » tant que J3-64 manque.
- Mesure de la règle de choix de 145 (e) sur 1 à 20 : 1,1 × 73,6 = 80,96 P, sous 100. La nécessité tiendrait si le
  complet gagnait.
- La nécessité de la Poussée (décision 66) n'est pas mesurée : sa batterie est D13 (145 g).

### 2.4 J3-35, raid et parade : publié seulement

`publication.j335` (graines 1 à 10) :

| Bras | Parties | Raids | Sauvés | Tombés | Sans raid | Part |
|---|---|---|---|---|---|---|
| parade (complet) | 10 | 0 | 0 | 0 | 10 | 0 (seuil 0,5) |
| sans parade | 10 | 0 | 0 | 0 | 10 | 0 (seuil 0,8) |

- À la lettre, aucun des deux seuils ne tient (`aLaLettre: false`), car une graine sans raid compte comme échec. Mais
  J3-35 n'est pas jugeable :
  - c'est une batterie de R10 (100 graines) ;
  - son préalable (J3-64) manque.
- **Le complet et `sansParade` jouent la même partie** aux graines 1 à 10 : les 10 empreintes finales sont égales
  (`jouerCarmin`, champ `empreinteFin`). La parade (étapes 5 et 6 du § 3.1) n'a donc aucun effet sur ces graines, pas
  même la parade d'avant le raid (étape 5).
- Raids sur les 30 parties du complet : un seul, à la graine 26.
  - Annonce au tic 3 992, pont 6 214, tEffet 4 172, fin 4 412.
  - **Tombé** (`sauve: false`, 2 pertes), C2 non tenue au raidFini.
  - Le bras parade perd le seul raid joué.
- Ailleurs dans le relevé :
  - naïf, graine 11 : raid au tic 4 382, tombé ;
  - cueillirSansCiterne, graine 11 : raid au tic 5 392, tombé, C2 tenue.
- La sonde des raids sur les graines neuves : `nice -n 19 node tools/sondes/raids-carmin-l35.mjs --graines=11-30
  --json` (relevé `docs/v2/j3/raids-carmin-l3-6.json`) :
  - 6 135 décisions de Carmin ;
  - 5 729 échouent sur les jetons (93,38 %), contre 97,83 % sur 1 à 10 à L3-5 ;
  - le raid est candidat 255 fois ;
  - `dejaRaide` 140 (la graine 26, après son raid), `aucunPontIsole` 11 ;
  - 1 raid annoncé, dans 1 partie sur 20.

### 2.5 J3-36, Jardinier et Glouton : publié seulement

- **Jardinier**, graines 1 à 10 : 0 sur 10, stock moyen 47,2 P (`publication.variantes.jardinier`).
  - Les 10 empreintes sont celles du complet : l'option `jardinier` (sans les étapes 5 et 6, sans Morsure) ne change
    aucune partie, faute de raid.
  - Le seuil (≥ 80 % sur 100 graines, R10) n'est pas jugeable ici.
- **Glouton** : `politique-glouton.js` n'existe pas (lot R10). L'approche `pillerPartout` perd 10 sur 10, stock moyen
  23,8 P. Aux graines 1, 2, 3, 7, 8, 9 et 10, C1 finit sous 2 et C2 sous 11 (lignes de l'outil) : Piller tue les
  colonies, comme le prévoit le § 3.1.

### 2.6 J3-16, repu de l'expert : publié seulement

Commande : `nice -n 19 node tools/sondes/carmin-l33.mjs --graine=<g> --variante=expert --json`, graines 1 à 10. Relevé :
`docs/v2/j3/sonde-carmin-l3-6.jsonl`. La part des tics où un cœur non provisoire du joueur est repu :
- **S** : 0,192 (graine 2), 0,375 (3), 0,151 (9), 0,053 (10), 0 ailleurs. Moyenne (0,192 + 0,375 + 0,151 + 0,053) / 10
  = **7,7 %**.
- **P** : 0 sur les 10 graines.
- Le seuil est 30 % de moyenne par lieu, sur 100 graines. Les 10 graines sont dessous, mais la graine 3 seule le
  dépasse (37,5 %).
- C'est une batterie de C5, au lieu non livré : publié.
- L'expert y perd 10 sur 10 (stockInsuffisant 9, plusDeCellule 1 à la graine 6) ; aucun raid.

### 2.7 J3-75, la notion neuve : publié seulement

`publication.j375` sur les 30 parties du Scripté complet (graines 1 à 30), le premier changement de cran :
- présent dans 30 parties sur 30 ;
- **23 sur 30 avant le tic 1 200** (2:00) ;
- quartiles 720, 810, 885 ; min 660, max 1 800.

Le § 3.1 publie Carmin sans verdict (« Le lieu n'a pas de départ pré-simulé »). Ce n'est pas la mesure du cahier :
- le cahier la lit sur le novice de J3-76 (100 graines, L8) ;
- elle porte sur le premier aperçu de la Retenue, et le premier cran en est une borne haute.

`c1Atteint` (C1 tenue) a pour médiane le tic 574 sur 1 à 10 et 649 sur 11 à 30 (`publication.livraison` et
`.verification`).

### 2.8 J3-82, la durée : manque, non mesuré

`tools/perf.mjs --lieu` appartient à L8 et se joue en ratio entrelacé contre Premier contact. La décision 144 (e) et la
tâche interdisent toute mesure de coût pendant que la file du J4 teste. Rien n'est mesuré. Les durées des lignes du
relevé (`secondes`) ont été prises sous charge : ce ne sont pas des mesures.

## 3. Livraison : non préparée

Le § 5 de la partie 4 demande que J3-60, J3-64, la part de J3-70 et les lignes de J3-71 passent, chacun contre-éprouvé.
La tâche demandait de préparer la livraison si J3-64 et J3-70 tenaient. Aucun ne tient. Rien n'a donc été touché :
- `LIEUX_ECRAN_ACTE_II` ;
- la ligne « Livraisons » de `docs/v2/j3/recalages.md` ;
- la campagne.

## 4. Écarts

- **E1, J3-35, J3-36, J3-16 sur 10 graines et non 100.** Ce sont des batteries (R10, C5). Elles ne se jouent pas sur un
  lieu non livré (§ 8.3 de la partie 4). Elles sont lues sur les graines du relevé, sans verdict.
- **E2, J3-75 lu sur le Scripté**, pas sur le novice de J3-76 (§ 2.7), comme à L3-3.
- **E3, raid sans issue (Choix de `lectureRaids`).** Il compte comme échec dans les deux bras. Le cahier ne parle que
  de la graine sans raid. Aucun cas dans ce relevé.
- **E4, la ligne J3-71 de la règle de 145 (e)** (« 1,1 × meilleur stock ») est lue ici sur 1 à 20. La décision la
  lisait sur 1 à 10.

## 5. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, sous charge)

| Quoi | Valeur | Commande |
|---|---|---|
| J3-64, complet 1 à 10 | 0 sur 10 ; empreintes égales à L3-5 | `nice -n 19 node tools/verif-carmin.mjs --variante complet --graines 1-30 …` ; `node tools/verif-carmin.mjs --verdict docs/v2/j3/verif-carmin-l3-6.jsonl` (code 1) |
| J3-70, 11 à 30 | complet 0, naïf 0, aléatoire 0, inerte 0 sur 20 | idem, et `--variante naif,aleatoire,inerte --graines 11-30` |
| J3-71, 1 à 20 | sansCiterne perd 20, 49,3 P ; cueillirSansCiterne perd 20, 22,0 P | `--variante sansCiterne,cueillirSansCiterne --graines 1-20` |
| levier suivant | directeur | `node tools/verif-carmin.mjs --prochain docs/v2/j3/verif-carmin-l3-6.jsonl` |
| J3-35, 1 à 10 | 0 raid par bras ; complet = sansParade (empreintes) | `--variante sansParade,jardinier,pillerPartout --graines 1-10` ; `publication.j335` |
| raid de la graine 26 | annoncé 3 992, tombé, C2 non tenue | ligne complet 26 du relevé |
| raids, complet 11 à 30 | jetons 5 729 / 6 135 (93,38 %) ; candidat 255 ; 1 annonce | `nice -n 19 node tools/sondes/raids-carmin-l35.mjs --graines=11-30 --json` |
| Jardinier, 1 à 10 | 0 sur 10, 47,2 P ; complet = jardinier (empreintes) | `publication.variantes.jardinier` |
| pillerPartout, 1 à 10 | 0 sur 10, 23,8 P | `publication.variantes.pillerPartout` |
| J3-16, expert 1 à 10 | S 7,7 %, P 0 % | `nice -n 19 node tools/sondes/carmin-l33.mjs --graine=<g> --variante=expert --json` |
| J3-75, complet 1 à 30 | 23 sur 30 avant 1 200 ; q1 720, médiane 810, q3 885 | `publication.j375` |
| essais neufs | (11) et (12) vus échouer, puis 5 sur 5 avec (4), (4) bis, (6) | `nice -n 19 node --test --test-name-pattern="verif-carmin \((1[12]\|4\|6)" tests/verif-carmin.test.mjs` |
| suite complète | § 8 | § 8 |

## 6. Au directeur

- **D1, la suite 21 s'arrête à L3-6 (décision 146).** J3-64 et J3-70 manquent après 145 (a) à (e). Deux conséquences :
  - I5-carmin-b (145 h, l'écran) peut se faire pour la lisibilité ;
  - la livraison, et donc le relecteur neuf, n'a pas d'objet tant que le Scripté ne gagne pas.

  Proposition : garder l'ordre de lot-l3-5.md D7.
  - D'abord, une sonde des **effondrements**, qui touchent maintenant 10 graines sur 30 (4, 5, 6, 11, 14, 17, 19, 21,
    25, 29 ; stock final ≤ 14,4 P ou partie perdue avant la fin). Exemple : à la graine 4, le Scripté répète l'Appel 131
    fois.
  - Puis le **plateau** (≈ 75 à 80 P sur les autres graines).
  - Aucune nouvelle variante avant ce diagnostic.
- **D2, la parade est inerte.** Aux graines 1 à 10, le complet, `sansParade` et `jardinier` sont la même partie
  (empreintes égales) : aucune étape de la parade n'agit, pas même l'étape 5, qui précède le raid. Sur 30 graines du
  complet, un seul raid est joué, et il tombe malgré la parade (graine 26). J3-35 et J3-36 (b) ne peuvent rien
  distinguer tant que Carmin ne raide pas. Le point D1 de lot-l3-5.md reste ouvert : `desRonde` et l'utilité du raid.
  Sur 11 à 30, 255 vérifications sont candidates pour une seule annonce.
- **D3, J3-71.** Les deux lignes tiennent à la lettre sur 1 à 20. La nécessité reste non montrée (145 f). Rien à
  changer avant que J3-64 tienne.
- **D4, points ouverts hérités, non traités ici** (hors de cette tâche) :
  - m1 de contre-l3-5.md : la mutation X7 survit à politique-carmin (11) ;
  - m4 de contre-l3-5.md : la borne du chargeur, 3 à 6 jetons pour toute rivale de l'acte II.

## 7. Non fait

- La livraison au sens du § 5 (§ 3) : ses conditions manquent.
- L'écran (145 h, I5-carmin-b), la politique écran, `LIEUX_ECRAN_ACTE_II` : hors de la tâche.
- J3-82 : non mesuré (144 e).
- Aucune commande de notion n'est livrée : NOTION_DE_COMMANDE et A1 (8) restent inchangés.
- Aucune sonde neuve : les chiffres cités viennent de `verif-carmin.mjs`, `carmin-l33.mjs` et `raids-carmin-l35.mjs`,
  déjà au dépôt avec leurs fumées. Aucune sonde de mutations neuve : les mutations des essais (11) et (12) sont nommées
  dans leurs commentaires.

## 8. Suite complète, vérificateur, registres

### 8.1 Sur 1ba31db (le code), avec le relevé et les registres en place

- `nice -n 19 npm test -- --test-concurrency=2` : **2 610 essais, 2 604 passent, 6 échouent**, 1 441 s sous charge.
  Les 6 sont ceux de la dette nommée :
  - la coupe de tronc contournée et la vraie boucle (538, 539) ;
  - l'exploration clairsemée (666) ;
  - les deux famines du tiers lointain (668, 669) ;
  - « trésor : à deux nutriments … base de non-régression prise à 05807ab » (2393).

  Aucun intermittent R2. 2 610 = 2 608 de L3-5 + les deux essais neufs.
- `nice -n 19 npm run verifier` : code 0. Sortie : « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à
  jour », « recalages : 1 lieu livré, 0 clé changée, toutes inscrites », « vérification : 231 fichiers, syntaxe
  correcte ».
- `node tools/verif-j3.mjs --registre` : ok, 114 critères (passe 22, a faire 54, en cours 37, echoue 1).
- `node tools/verif-j3.mjs --taches` : ok, aucune violation ; attente « L3-6 : aucune contre-épreuve inscrite ».
- Registres :
  - taches.md : ligne L3-6 ;
  - batteries/budget.md : L3, tâche 6, 0 run, 0 heure-cœur ; la projection est écrite avant toute poussée, et aucune
    poussée ne part vers essais/** ni batteries/** ;
  - criteres.json et criteres.md : J3-64, J3-70 et J3-71 complétés (« lot L3, tâche 6 »), le relevé ajouté à leurs
    `releves`.
- Poussée : `git push origin j3`, sur cette seule branche.
