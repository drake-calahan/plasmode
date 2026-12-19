# Lot L3 du J3, tâche 3 : Carmin, vérification (J3-70, J3-71, ablation ; raid, Glouton, Jardinier, repu, notion, durée)

Cahier du J3, partie 4 § 8.1 : « 3. Vérification ». Pour Carmin (lieu 5, rang 4, premier lieu de l'acte II), cette tâche
joue la vérification sur les graines neuves 11 à 30 (J3-70), la nécessité sur les graines 1 à 20 (J3-71, lignes
`sansCiterne` et « `cran=0` et `sansCiterne` »), le bras privé de l'ablation (`tools/arene.mjs --lieu carmin --automate
novice --fermer <notion>`, Retenue et `citerne`), et publie, sans verdict, ce que les graines jouées disent du raid
(J3-35), du Glouton et du Jardinier (J3-36), du repu de l'expert (J3-16), de la notion neuve (J3-75) et de la durée
(J3-82). Elle ne fait pas la politique écran ni `LU` (tâche 4). Aucune notion de commande neuve, aucune donnée de lieu
changée, aucune règle écrite. Aucun run de CI, aucune poussée vers `essais/**` ni `batteries/**`. Tout au conteneur,
**sous charge** (4 cœurs partagés avec la file du J4), `nice -n 19`, au plus deux processus lourds.

**Résultat.** Carmin n'est toujours pas livré : le Scripté complet perd les 19 graines jouées de 11 à 30 (J3-70 manque),
comme les 10 de la livraison (J3-64, tâche 2). La graine 26 **plante dans la logique** (`remplacer` sur l'épingle d'une
Morsure, § 4.1) : un défaut du code contre la règle écrite (`modele.md` l. 1546), à corriger au premier lot qui touche la
logique (D1). Les lignes de J3-71 tiennent à la lettre (20 sur 20 perdues), mais la
nécessité de la Citerne n'est pas montrée, puisque le complet perd aussi. La cause des raids absents (D3 de la tâche 2)
est établie : Carmin n'a presque jamais 3 jetons disponibles (plus de 99 % des décisions des rivales, § 3.4).

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 605e23c, la contre-épreuve de L3-2)

| Commit | Genre | Contenu |
|---|---|---|
| 161c7be | essais seuls, vus en échec | `tests/verif-carmin.test.mjs` : (3) bis, la variante `pillerPartout` (vue en échec : « Cannot read properties of undefined (reading 'automate') ») ; `tests/outils-diagnostic.test.mjs` : fumées de `tools/sondes/mutations-l33.mjs` et de `tools/sondes/carmin-l33.mjs` (vues en échec, modules absents : « not ok 1 … not ok 2, # fail 2 ») |
| cd88e23 | code | `tools/verif-carmin.mjs` : variante `pillerPartout` (le Scripté au cran 2, publiée sans verdict) ; `tools/sondes/carmin-l33.mjs` (sonde des conditions du raid de Carmin, des raids annoncés, du repu, d'un plantage) ; `tools/sondes/mutations-l33.mjs`. Après : `verif-carmin` 15 sur 15, les deux fumées 2 sur 2 (25,8 s réel sous charge) |
| (suivant) | rapport et registres | ce rapport ; `docs/v2/j3/verif-carmin-l3-3.jsonl` (109 lignes) ; `docs/v2/j3/sonde-carmin-l3-3.jsonl` (21 lignes) ; `docs/v2/j3/arene-carmin-l3-3.jsonl` (42 lignes) ; `criteres.json`, `criteres.md`, `taches.md`, `batteries/budget.md` |

### 1.2 L'outil du relevé (`tools/verif-carmin.mjs`)

- Variante `pillerPartout : { automate: 'scripte', options: { cran: 2 } }`. C'est une **approche** du contournement
  « Piller partout (Glouton) » du § 3.1 (« il doit perdre »), et non le Glouton : `politique-glouton.js` n'existe pas
  (lot R10). Elle garde l'étape 7 du Scripté (Cueillir sous antibiotique). Publiée dans `publication.variantes`, sans
  verdict ; `verdictCarmin` ne la juge pas (essai (3) bis).

### 1.3 Les sondes (`tools/sondes/`, décisions 78 f et 86 j)

- `carmin-l33.mjs --graine=g --variante=v [--duree=t] [--json]` joue une partie comme `jouerCarmin` (même boucle,
  même empreinte : la fumée la compare sur 3 700 tics ; sur les graines 1 à 10 du complet, les 10 empreintes et les 10
  stocks de fin sont ceux de `verif-carmin-l3-2.jsonl`). Elle relève :
  - **raid** : à chaque décision des rivales (tic ≡ 2 mod 10) dès la ronde `raids.desRonde` (3), la première condition
    de `candidatRaid` (`src/logique/rivales/carmin.js`) qui manque, dans son ordre : `ronde`, `dejaRaide`, `enRaid`,
    `jetons` (moins de 3 jetons disponibles, `jetonsDisponibles` de `rivale.js` recopiée), `pacte`, `notions`,
    `joueur`, `aucunPontIsole`, `horsPortee` (d_r > 60), `coteOuEpingle` ; sinon `candidat`, avec l'U du raid, le
    meilleur U et `choisirCandidat`. La session des distances de Carmin est refermée aussitôt (`invaliderEstimateurs`).
    C'est une lecture **approchée** : elle se fait sur l'état laissé par le tic précédent ;
  - les raids annoncés (`raidAnnonce` : tic, pont, tEffet) ;
  - **repu** (J3-16) : la part des tics joués où au moins un cœur non provisoire du joueur a le bit repu, en S et en P ;
  - un **plantage** : l'exception est attrapée, la ligne `fin` porte le tic, le message et les trois dernières
    commandes du joueur au journal, code 3.
- `mutations-l33.mjs` : Q1 (sur l'outil) et S1 à S4 (sur la sonde), § 5.

## 2. État des critères

| Critère | Graines | Mesure | Verdict de la tâche |
|---|---|---|---|
| J3-64 | 1 à 10 | inchangé depuis la tâche 2 : 0 sur 10 (`--verdict` code 1) | **manque** |
| J3-70, ligne de Carmin | 11 à 30 | complet 0 sur 19 (graine 26 plantée), naïf 0, aléatoire 0, inerte 0 sur 20 | **manque** (le Scripté gagne 0, il en faut 18) ; l'outil le dit « absent » (graine 26) |
| J3-71, `sansCiterne` | 1 à 20 | perd 20, stock moyen 46,9 P ≤ 85 | tient à la lettre ; nécessité **non montrée** (§ 3.2) |
| J3-71, `cran=0` et `sansCiterne` | 1 à 20 | perd 20, stock moyen 21,0 P | tient à la lettre ; nécessité **non montrée** |
| Ablation Retenue (bras de J3-58) | 1 à 10 | novice privé 0 sur 10, muni 0 sur 10 | publié (E7, 100 graines ; lieu pas livré) |
| Ablation `citerne` (vouer) | 1 à 10 | privé 0, muni 0 ; mêmes avancements et mêmes commandes, empreintes différentes aux graines 2 à 10 : le novice ne voue jamais | publié, **sans valeur** (§ 3.3) |
| J3-35 | 1 à 10 (+ 11 à 30) | 0 raid du Scripté complet en 29 parties finies ; 1 raid annoncé à la graine 26, issue perdue au plantage | non jugeable (R10 ; préalable J3-64 manque) |
| J3-36 (a) | 1 à 10 | le Glouton n'existe pas ; `pillerPartout` perd 10 sur 10 | non jugeable (R10) ; approche publiée |
| J3-36 (b) | 1 à 10 | jardinier 0 sur 10 (tâche 2) | non jugeable (R10, 100 graines) ; publié |
| J3-16 | 1 à 10, expert | repu S 4,2 %, P 0,0 % (moyennes) | publié (C5, 100 graines) |
| J3-75, Carmin | 1 à 30, Scripté | Retenue acceptée : médiane tic 840 (q1 720, q3 900) | publié sans verdict (le cahier ne juge pas Carmin) |
| J3-82 | — | non mesuré (décision 144 e ; L8) ; secondes par partie sous charge publiées | non mesuré |

## 3. Les mesures et ce qu'elles disent

### 3.1 J3-70, graines 11 à 30 (`docs/v2/j3/verif-carmin-l3-3.jsonl`)

| Variante | Parties | Victoires | Causes | Stock P : médiane / moyenne / max |
|---|---|---|---|---|
| complet | 19 (26 plantée) | 0 | stockInsuffisant 16, plusDeCoeur 2, plusDeCellule 1 | 40,1 / 38,3 / 77,1 |
| naïf | 20 | 0 | stockInsuffisant 18, plusDeCoeur 1, plusDeCellule 1 | 11,7 / 25,4 / 74,1 |
| aléatoire | 20 | 0 | stockInsuffisant 14, plusDeCoeur 4, plusDeCellule 2 | 14,3 / 20,2 / 77,3 |
| inerte | 20 | 0 | plusDeCellule 12, plusDeCoeur 8 | 0 / 0 / 0 |

- Seuils : le Scripté ≥ 18 sur 20 : **non** (0 ; même avec la graine 26, au plus 1). Ordre inerte ≤ aléatoire ≤ naïf ≤
  Scripté à une graine près : oui (0 partout, trivialement). L'inerte ne gagne rien : oui. L'aléatoire perd ≥ 14 : oui
  (20). Ligne de l'acte : le naïf perd 20 sur 20 à Carmin.
- `node tools/verif-carmin.mjs --verdict docs/v2/j3/verif-carmin-l3-2.jsonl docs/v2/j3/verif-carmin-l3-3.jsonl` :
  code 1, `absents: ["J3-70"]` (la graine 26 du complet manque), `manques: ["J3-64"]`.
- Le complet de 11 à 30 refait le profil de la livraison : les meilleures graines (11, 16, 20, 27, 28) finissent entre
  72,2 et 77,1 P, sous 100 P, comme les graines 2, 7, 9 (77,4 à 78,8 P) ; trois parties meurent (14, 17, 29).
- Le naïf, une fois (graine 29), subit le seul raid du relevé : annoncé au tic 3 652, pont tombé (`sauve: false`).

### 3.2 J3-71, graines 1 à 20 (11 à 20 neuves, 1 à 10 de la tâche 2)

- `sansCiterne` : 20 perdues, stockInsuffisant 20, stock moyen 46,9 P (médiane 73,0, max 73,6) ; seuil ≤ 85 P : oui.
- `cueillirSansCiterne` : 20 perdues (stockInsuffisant 19, plusDeCoeur 1), stock moyen 21,0 P (max 36,7).
- **La nécessité n'est pas montrée** : le complet perd aussi les 20 graines (0 sur 20). Apparié graine à graine, le
  sans-Citerne finit *au-dessus* du complet de 36,6 à 73,5 P aux graines 8, 10, 12, 14 et 18 (le complet y meurt ou
  s'y délie) et au plus 6,2 P au-dessus ou 28,9 P en dessous ailleurs. Le cahier juge la nécessité sur un Scripté qui
  gagne (leçon a) ; tant que J3-64 manque, ces deux lignes ne disent rien de la Citerne.
- `pillerPartout` (approche du Glouton, graines 1 à 10) : 10 perdues, stock moyen 16,6 P (médiane 8,8 ; max 60,5) ; aux
  graines 2, 3, 7, 8, 9 et 10, les deux colonies finissent mortes ou presque (C1 et C2 sous 11). Piller tue les
  colonies, comme le dit le § 3.1.

### 3.3 Ablation, `tools/arene.mjs --lieu carmin --automate novice --fermer <notion> --graines 1-10`

| Notion fermée | Bras | Victoires | Avancement final par graine (1 à 10) | Commandes de la notion |
|---|---|---|---|---|
| retenue | privé | 0 sur 10 | 0,54 0,07 0,51 0,14 0,21 0,63 0,00 0,00 0,00 0,02 | 0 |
| retenue | muni | 0 sur 10 | 0,54 0,91 0,51 0,65 0,95 0,63 0,68 0,69 0,70 0,70 | `retenue` 0 à 19 par partie |
| citerne | privé | 0 sur 10 | ceux du muni de la Retenue (mêmes commandes ; empreintes différentes aux graines 2 à 10) | 0 |
| citerne | muni | 0 sur 10 | ceux du muni de la Retenue (mêmes commandes, mêmes empreintes) | `vouer` 0 sur 10 parties |

- Privé de la Retenue, le novice perd 10 sur 10 et son avancement tombe (médiane 0,103 contre 0,6885 muni) : la Retenue
  compte. Mais le bras muni ne gagne aucune graine (le seuil du cahier, partie 1 de J3-58 : ≥ 60 %).
- Le bras de la Citerne est **vide** : muni, le novice ne voue jamais (`vouer` absent de ses commandes), et les deux
  bras ont les mêmes avancements, les mêmes commandes et les mêmes cellules finales graine à graine ; ce ne sont pourtant
  pas les mêmes parties : leurs empreintes diffèrent aux graines 2 à 10 (par exemple 3 069 395 234 privé contre
  2 698 922 813 muni à la graine 2), la cause n'est pas cherchée ici. Le cahier le prévoit : « le novice de L2 porte les candidats de A1 (dont
  `retenue`, `deplacerCoeur` et `regler {garde}`) mais pas encore ceux de E5 (`vouer`, `soin`, `fermer`, `ouvrir`,
  `exprimer`) » (J3-73 (c), reprise M4 et M5). Le bras se rejoue en L8 avec le novice complet.

### 3.4 Le raid (J3-35, D3 de la tâche 2) : `tools/sondes/carmin-l33.mjs`

| Joueur | Décisions relevées | `jetons` | `candidat` | `aucunPontIsole` | Raids annoncés |
|---|---|---|---|---|---|
| Scripté complet, graines 1 à 10 | 3 600 | 3 573 (99,25 %) | 21 (graines 2 : 5, 10 : 16) | 6 (graine 6) | 0 |
| expert, graines 1 à 10 | 3 240 | 3 213 (99,17 %) | 20 (graines 2 : 4, 10 : 16) | 7 (graine 3) | 0 |
| Scripté complet, graine 26 (jusqu'au plantage, tic 4 560) | 96 | 58 | 5 | — (`dejaRaide` 33 après le raid) | 1 (tic 4 222, pont 6 214, tEffet 4 402) |

- **Cause de D3** : Carmin a 3 jetons en tout (`"jetons": 3` dans `carmin.json`, l. 18) et le raid en demande 3
  disponibles (`raid: gel({ … jetons: 3, … })`, `src/logique/rivales/donnees.js` l. 49). Il ne raide donc que dans les
  rares décisions où aucune de ses épingles ni aucun télégraphe ne tient un jeton. Quand il le peut, le raid est
  rarement le meilleur : aux graines 2 et 10, U du raid au plus −62,7 et −73,3 contre un meilleur U médian de 47,8 et
  32,6 ; à la graine 26, le raid devient candidat au tic 3 622 (U 14,4 contre 37,1), puis est choisi au tic 4 222
  (U 51,4, le meilleur).
- J3-35 se lit « au premier raid de chaque partie », et « une graine sans raid compte comme échec dans les deux bras » :
  sur les graines 1 à 10, aucun raid dans aucun bras (complet et `sansParade` de la tâche 2, 0 raid chacun) ; le seul
  raid du Scripté (graine 26) finit sur le plantage avant son issue. Rien n'est jugeable ; c'est une batterie de R10,
  dont le préalable (J3-64) manque.

### 3.5 Repu de l'expert (J3-16), notion neuve (J3-75), durée (J3-82)

- **J3-16** (sonde, expert à l'horizon 10, graines 1 à 10) : part des tics où un cœur non provisoire est repu, S :
  0,159 (graine 2), 0,204 (3), 0,053 (10), 0 ailleurs, moyenne **4,2 %** ; P : 0 sur les 10, moyenne **0,0 %**. Sous les
  30 % du seuil, sur 10 graines et non 100, au lieu non livré : publié, sans verdict (batterie de C5). Le Scripté
  complet : 0 et 0 sur les 10 graines.
- **J3-75, Carmin** (« premier aperçu de Retenue », publié sans verdict au cahier) : le novice de J3-76 (100 graines)
  n'est pas joué. Sur les 29 parties finies du Scripté complet (graines 1 à 30 sauf 26), le relevé donne
  `c1Atteint` médiane tic 629 (q1 569, q3 699, de 499 à 1 159) et `retenueAcceptee` médiane tic **840** (q1 720, q3 900,
  de 660 à 1 800) ; 22 sur 29 avant le tic 1 200 (2:00). C'est le premier changement de cran du Scripté, une borne
  haute de l'aperçu (le champ 38 n'est pas lu), pas la mesure du cahier.
- **J3-82** : non mesuré. `tools/perf.mjs --lieu` est de L8, et la décision 144 (e) interdit toute mesure de coût
  pendant que la file du J4 teste. Publié pour mémoire, **sous charge** (`nice -n 19`, charge relevée 5,9 à 6,4) :
  `secondes` des lignes du relevé, complet 13,3 s en moyenne (max 23,8), naïf 11,6, aléatoire 11,5, inerte 5,2.

## 4. Écarts et défauts

### 4.1 Défaut de la logique : `remplacer` sur une épingle de Morsure plante (graine 26)

- Commande : `nice -n 19 node tools/verif-carmin.mjs --variante complet,naif --graines 11-30` s'arrête à la graine 26
  du complet : `TypeError: Cannot set properties of undefined (setting 'etat')` à `verrouiller`
  (`src/logique/intention.js:164`), appelée par `remplacerEpingle` (`intention.js:328`), appelée par `remplacer`
  (`src/logique/commandes.js:194`). Reproduit par `nice -n 19 node tools/sondes/carmin-l33.mjs --graine=26 --json`
  (code 3) : plantage au tic 4 560 ; dernières commandes du joueur : tic 4 500 `mordre` (cible 2, (60, 55)), tic 4 560
  `appeler` ((46, 92), gisement) et `remplacer` (épingle 31, vers (57, 57)).
- Cause, lue dans le code : `remplacerEpingle` prend « le premier jeton pris »,
  `verrouiller(monde, org.etat.jetons[jetonDans(org, PRIS)], …)` (l. 328). Le jeton d'une Morsure n'est pas pris mais
  immobilisé (cause 3) ; s'il n'y a aucun jeton pris, `jetonDans` rend −1 et `jetons[-1]` est `undefined`.
  `leverEpingle` traite ce cas (l. 215 à 219 : « le jeton d'une Morsure est immobilisé, cause Morsure : il est
  verrouillé 60 tics comme celui d'un Appel », `jetonMorsure`), `leverTout` aussi (l. 310) ; `remplacerEpingle` non.
  S'il y a un autre jeton pris, le défaut est muet : `remplacer` verrouille ce jeton-là, et le jeton de la Morsure reste
  immobilisé sans épingle.
- La règle est écrite et le code ne la suit pas (m3 de contre-l3-3.md) : `docs/v2/modele.md` l. 1546 dit que
  `remplacer` « retire l'épingle et verrouille son jeton 60 tics en gardant la cible ». Pour une épingle de Morsure, son
  jeton est le jeton immobilisé, cause Morsure, comme le lisent `leverEpingle` (l. 215 à 219) et `leverTout` pour
  `rappeler` (`modele.md` l. 1547 : « son jeton est verrouillé 60 tics »). `remplacerEpingle` est donc en défaut contre la
  règle écrite. Cette tâche ne touche pas la logique (`src/` inchangé) : la correction va au premier lot qui la touche ;
  voir D1 et § 10.4.
- Conséquence : la graine 26 du complet n'a pas de ligne ; J3-70 reste « absent » pour l'outil. Le verdict n'en dépend
  pas (0 sur 19).

### 4.2 Écarts de mesure

- E1. J3-70 n'a que 19 parties du complet (graine 26, § 4.1).
- E2. La sonde du raid lit l'état du tic précédent (en-tête de `carmin-l33.mjs`) : ses comptes sont ceux de cet état,
  non de la décision exacte ; les 5 candidats et le raid de la graine 26 montrent qu'elle voit bien les décisions qui
  aboutissent.
- E3. `pillerPartout` n'est pas le Glouton du cahier (§ 1.2) ; l'ablation de la Citerne est vide (§ 3.3) ; J3-75 est
  lu sur le Scripté et non sur le novice (§ 3.5).
- E4. Mutation S4 survivante (§ 5) : sur la graine 1, aucun cœur n'est repu avant le tic 3 700, le filtre « non
  provisoire » n'est pas exercé par la fumée.

## 5. Mutations (`tools/sondes/mutations-l33.mjs`, copie jetable `git worktree add --detach` à cd88e23)

`nice -n 19 node tools/sondes/mutations-l33.mjs /home/user/l33-essai --json` (lancé depuis `j3`) : 119,7 s réel sous
charge, code 1 (une survivante).

| Id | Mutation | Essais | Échecs | Prise |
|---|---|---|---|---|
| Q1 | `pillerPartout` au cran 1 | `tests/verif-carmin.test.mjs` (15) | 1 ((3) bis) | oui |
| S1 | vérification du raid une ronde trop tard | fumée de `carmin-l33` (1) | 1 | oui |
| S2 | vérification au tic ≡ 3 (mod 10) | fumée (1) | 1 | oui |
| S3 | vérification dès la ronde 1 | fumée (1) | 1 | oui |
| S4 | repu compté aussi sur les cœurs provisoires | fumée (1) | 0 | **non** (E4) |

`node tools/sondes/mutations-l33.mjs . --verifier` : les 5 motifs trouvés une fois chacun. La mutation « session des
distances laissée ouverte » n'est pas dans la liste : sur la graine 1 à 3 700 tics, la sonde s'arrête toujours à
`jetons` et n'ouvre jamais la session ; la fumée ne peut pas la prendre.

Corrections après contre-épreuve (§ 10.2) : S4 est prise, S5 à S9 (X1 à X5 de contre-l3-3.md, dont la session des
distances laissée ouverte, S7) sont ajoutées ; 10 sur 10 prises.

## 6. Au directeur

- **D1, défaut de `remplacer` sur une Morsure, contre la règle écrite (§ 4.1, § 10.4).** `modele.md` l. 1546 dit
  « verrouille son jeton 60 tics en gardant la cible » ; pour une Morsure, son jeton est le jeton immobilisé. *Correction*,
  la lettre de la règle : `remplacerEpingle` traite le jeton comme `leverEpingle` (`jetonMorsure`, cause remise à 0,
  verrou 60 tics, cible gardée), avec un essai vu échouer d'abord, au premier lot qui touche la logique. Mesure, copie
  jetable : la graine 26 va alors au bout, perdue au tic 7 200 à 41,1 P (stockInsuffisant, 111 cellules, deux raids
  annoncés) ; J3-70 reste 0 sur 20. Sur les 30 parties du complet (graines 1 à 30), un seul `remplacer` vise une épingle
  de Morsure, celui de la graine 26 : la correction ne change aucune autre partie du complet. Refuser « intention
  inconnue » sur une épingle de Morsure serait une règle neuve : ce n'est plus proposé. Le Scripté
  (`politique-carmin.js`, remplacement de la plus vieille épingle) peut en plus éviter les épingles de Morsure, mais cela
  ne corrige pas la logique : un joueur fait la même chose à la main.
- **D2, raids : la condition des jetons (§ 3.4).** Carmin a 3 jetons et le raid en demande 3 libres : 99,2 % des
  décisions (6 786 sur 6 840, complet et expert, graines 1 à 10) échouent là. *Propositions*, par le registre (J3-84) pour une donnée, au directeur pour une règle : (a)
  `jetons` de Carmin à 4 dans `carmin.json` ; (b) `raid.jetons` à 2 ; (c) le raid compte les jetons que Carmin libérerait
  en levant ses épingles de colonie. À mesurer avec `carmin-l33.mjs` avant le levier 4 (`raids.desRonde`), qui ne
  changerait rien tant que les jetons manquent.
- **D3, J3-70 et J3-71 sans Scripté gagnant.** J3-70 manque (0 sur 19) ; les lignes de J3-71 tiennent à la lettre, mais
  le cahier lit la nécessité contre un Scripté qui gagne. *Proposition* : inscrire J3-71 de Carmin « tient, nécessité
  non montrée » et le rejouer quand J3-64 tiendra, sur les mêmes graines.
- **D4, ablation de la Citerne vide** (§ 3.3) : à rejouer en L8 avec le novice complet (E5), comme le bras (c) de J3-73.
- **D5, J3-35, J3-36, J3-16, J3-75, J3-82** : publications seulement (§ 3.4, § 3.5) ; rien n'est jugeable avant J3-64,
  D1 et D2. Le Glouton (R10) reste à écrire ; `pillerPartout` en donne une approche (perd 10 sur 10).
- Restent ouverts, sans décision : D1 à D7 de `lot-l3-2.md` § 6 (D3 y est maintenant mesuré, ci-dessus D2), et les
  mineurs m1 à m4 de `contre-l3-2.md`, que cette tâche n'a pas traités.
- **D6, nécessité de la Poussée à Carmin** (décision 66 ; `criteres.json`, J3-71, `lieux.carmin.notions.poussee`,
  « ablation : privé de la Poussée, le Scripté perd dans au moins 80 % des graines (D13) », lot L3) : non mesurée (§ 7).
  La Poussée n'y sert qu'à la contre-Poussée de la parade du raid ; sans raid (D2), le bras privé et le bras muni
  jouent la même partie, et D13 demande 100 graines, une batterie refusée au lieu non livré. *Proposition* : la mesurer
  après D2 et J3-64.

## 7. Non fait

- La nécessité de la Poussée (D6) ; la sonde de topologie du corps délié (D7 de la tâche 2 ; `contre-l3-2.md` § 5
  propose les graines 1, 4, 5, 6, 8 et 10) ; les mineurs m1 à m4 de `contre-l3-2.md`.
- Toute correction de la logique (D1) et toute donnée de lieu (D2) : décisions du directeur.
- Les batteries J3-16 (C5), J3-35 et J3-36 (R10), J3-58 (E7), J3-75 et J3-82 (L8) : lieu non livré (J3-64 manque,
  J3-110), et décision 144 (e) pour le coût. Seuls des échantillons de 10 graines sont publiés.
- La politique écran et `LU` (tâche 4).

## 8. Suite complète, vérificateur, registres

- `nice -n 19 node --test --test-concurrency=2 "tests/**/*.test.mjs"` (la suite de `npm test`, à deux fichiers à la
  fois pour tenir sous deux processus lourds), dans la copie à **cd88e23** : **2 565 essais, 2 559 passent, 6 échouent**,
  les six de la dette nommée : n° 522 et 523 (coupe de
  tronc contournée, vraie boucle), 642 (exploration clairsemée), 644 et 645 (les deux famines du tiers lointain), 2355
  (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun échec intermittent d'allocation R2.
  2 850,9 s réel, 5 174,6 s de calcul, sous charge. Les essais du lot passent : `tests/verif-carmin.test.mjs` (15) et
  les deux fumées (`mutations-l33`, `carmin-l33`). **Ce n'était pas la suite du commit poussé** (M1 de contre-l3-3.md) :
  l'ancienne forme disait « ce commit-ci n'ajoute que des documents », or `criteres.json` est lu par des essais ; à
  9dd8541, la suite a 2 565 essais, 2 558 passent, 7 échouent, les six de la dette et le n° 528 (décision 66,
  `tests/criteres-j3.test.mjs`, cassé par l'état « en cours » de Carmin à J3-71), comme le montre la CI du push (run
  50519559554). Corrigé en 729885b ; la suite des corrections, jouée sur le commit poussé, est au § 10.6.
- `nice -n 19 npm run verifier` : code 0 (« recalages : 1 lieu livré, 0 clé changée, toutes inscrites » ;
  « vérification : 231 fichiers, syntaxe correcte »).
- Registres : `criteres.json` (J3-64, J3-70, J3-71 : valeurs ; J3-70 et J3-71 : relevés ; `lieux.carmin` de J3-71 « en
  cours », remis à « a faire » par les corrections, § 10.1 ; états des critères inchangés) et `criteres.md` rendu par `node tools/verif-j3.mjs --criteres-md` ;
  `node tools/verif-j3.mjs --registre` : ok, 114 critères ; `taches.md` (ligne L3-3 ; `--taches` : ok, aucune violation,
  attente « aucune contre-épreuve inscrite ») ; `batteries/budget.md` (ligne « L3 (tâche 3) », écrite avant la poussée :
  aucun run, 0 heure-cœur au plafond ; 2 162,8 s de calcul pour les mesures, ≈ 0,60 heure-cœur au conteneur, plus la
  suite, 5 174,6 s, ≈ 1,44 heure-cœur au conteneur, sous charge).
- Aucune poussée vers `essais/**` ni `batteries/**` ; `j3` poussée à la fin.

## 9. Commandes (toutes sous `nice -n 19`, au conteneur, sous charge, depuis une copie à 605e23c puis cd88e23)

| Mesure | Commande | Réel |
|---|---|---|
| complet 11 à 25 (s'arrête à 26) | `node tools/verif-carmin.mjs --variante complet,naif --graines 11-30 --essai l3-3 --sortie a.jsonl` | 206,7 s |
| complet 27 à 30 | `node tools/verif-carmin.mjs --variante complet --graines 27-30 --essai l3-3 --sortie f.jsonl` | 54,6 s |
| naïf 11 à 30 | `node tools/verif-carmin.mjs --variante naif --graines 11-30 --essai l3-3 --sortie e.jsonl` | 232,8 s |
| aléatoire, inerte 11 à 30 | `node tools/verif-carmin.mjs --variante aleatoire,inerte --graines 11-30 --essai l3-3 --sortie b.jsonl` | 334,1 s |
| sansCiterne 11 à 20 | `node tools/verif-carmin.mjs --variante sansCiterne --graines 11-20 --essai l3-3 --sortie d.jsonl` | 123,7 s |
| cueillirSansCiterne 11 à 20 | `node tools/verif-carmin.mjs --variante cueillirSansCiterne --graines 11-20 --essai l3-3 --sortie c.jsonl` | 110,1 s |
| pillerPartout 1 à 10 | `node tools/verif-carmin.mjs --variante pillerPartout --graines 1-10 --essai l3-3 --sortie g.jsonl` | 121,5 s |
| ablation Retenue | `node tools/arene.mjs --lieu carmin --automate novice --fermer retenue --graines 1-10 --sortie h.jsonl` | 239,3 s |
| ablation Citerne | `node tools/arene.mjs --lieu carmin --automate novice --fermer citerne --graines 1-10 --sortie i.jsonl` | 213,9 s |
| sonde, complet et expert 1 à 10 | `node tools/sondes/carmin-l33.mjs --graine=g --variante=v --json` (20 parties) | 357,1 s |
| sonde, graine 26 | `node tools/sondes/carmin-l33.mjs --graine=26 --json` | 15,3 s |
| verdict | `node tools/verif-carmin.mjs --verdict docs/v2/j3/verif-carmin-l3-2.jsonl docs/v2/j3/verif-carmin-l3-3.jsonl` | — |

Le relevé versé (`verif-carmin-l3-3.jsonl`) est la suite des fichiers a, f, e, b, d, c, g ; les lignes de l'arène (h puis
i, en-têtes et résumés compris) sont versées dans `docs/v2/j3/arene-carmin-l3-3.jsonl` ; les 21 parties de la sonde dans
`docs/v2/j3/sonde-carmin-l3-3.jsonl` (une ligne par partie, avec sa commande).

## 10. Corrections après contre-épreuve

Contre-épreuve : `docs/v2/j3/contre-l3-3.md` (commit 3999301), verdict « non tenu » : M1 (majeur), m1 à m3 (mineurs).
Chaque défaut est rejoué ici, puis corrigé. Aucune donnée de lieu ni règle n'est changée ; `src/` est inchangé. Durées
**sous charge** (4 cœurs partagés avec la file du J4, `nice -n 19`, au plus deux processus lourds). Copies jetables :
`/home/user/l33-corr-mut` (mutations) et `/home/user/l33-corr-a` (mesures de D1), retirées à la fin ; scripts de mesure
hors dépôt, au scratchpad.

### 10.1 M1 (majeur) : l'essai n° 528 cassé par le registre. Reproduit, corrigé (registre)

Reproduction : `nice -n 19 node --test tests/criteres-j3.test.mjs` à 3999301 : 8 essais, 7 passent, 1 échoue, « décision
66 du J3 : J3-71 inscrit la Poussée nécessaire à Carmin (L3) et le cran à Trois cœurs (L6), rendus dans la table » :
« The input did not match the regular expression /carmin : a faire \[poussee : a faire\]/ » ; la ligne rendue porte
« carmin : en cours [poussee : a faire] ».

Choix : la première voie de la contre-épreuve. Aucune décision du directeur n'adopte « en cours », et la ligne de Carmin
ne tient pas : la nécessité de la Citerne n'est pas montrée tant que le complet perd (D3). L'état de Carmin à J3-71
revient donc à « a faire » ; l'essai n'est pas touché ; les relevés et le commit inscrits sous `lieux.carmin` restent
(ils sont vrais). D3 (« tient, nécessité non montrée ») reste au directeur ; s'il l'adopte, l'essai de la décision 66
sera refondu, ancienne forme citée.

Correction : 729885b (`criteres.json` ; `criteres.md` rendu par `node tools/verif-j3.mjs --criteres-md`). Après : 8 sur
8 ; `--registre` : ok, 114 critères (passe 22, à faire 54, en cours 37, échoue 1). Le § 8 est corrigé (ancienne phrase
citée). La suite, jouée cette fois sur le commit poussé, est au § 10.6.

### 10.2 m1 : la fumée de `carmin-l33` ne gardait pas la mesure de D2. Reproduit, corrigé (essais, sonde, mutations)

Reproduction, dans une copie jetable à 729885b, par un script hors dépôt qui applique une mutation de la sonde et
compare ses trois lignes à celles du code juste (graine 10 jusqu'au tic 4 100, graine 26 jusqu'au tic 4 300 ; 140,6 s) :
X1, X2, X3, X5 et S4 ne changent rien ; seule X4 change les raisons (graine 10 : `jetons` 50, au lieu de 43 et de 7
`candidat`). X2 (la pioche avant l'automate) ne change pas non plus les parties entières du complet, de l'expert ni du
naïf à la graine 10 (empreintes du relevé). Les deux parties du relevé de L3-3 qui ont une pioche passable sont
l'aléatoire de la graine 15, où la boucle la prend au tic 7 200 (`prendrePiochePassable`), et `pillerPartout` à la
graine 2 : sous X2, la première change (empreinte 948 302 937 contre 3 371 513 113), la seconde non.

Essais neufs, commis seuls (17cb7ad), dans `tests/outils-diagnostic.test.mjs` :
- graine 10 du complet jusqu'au tic 4 100, jouée dans le processus par `sonder()` : raisons exactes (`jetons` 43,
  `candidat` 7), 50 vérifications dès le tic 3 602, premiers tics, 7 candidats et 0 choisi, tics des cinq premiers écarts
  (3 632, 3 872, 3 962, 4 012, 4 042), aucun raid annoncé ; la session des distances de Carmin refermée après chaque
  lecture qui l'ouvre ; au premier candidat (3 jetons libres), trois lectures sur l'état touché puis rendu : un
  télégraphe de Morsure en attente donne `jetons`, un pacte en cours donne `pacte`, un pacte et un jeton pris donnent
  `jetons` ; l'empreinte finale est celle de `jouerCarmin` ;
- aléatoire, graine 15, partie entière : l'empreinte finale est celle du relevé (3 371 513 113) ;
- `repuDuTic` sur des cœurs fabriqués : un cœur provisoire repu ne compte pas ;
- la fumée de `mutations-l33` refondue (S5 à S9 ; ancienne forme citée dans son en-tête) ; l'en-tête de la fumée de la
  graine 1 corrigé (il nommait S4, que cet essai ne prend pas ; ancien texte cité ; assertions inchangées).

Vus échouer avant le code : 5 essais, 1 passe, 4 échouent (« S.sonder is not a function » deux fois, « repuDuTic is not
a function », liste des mutations sans S5 à S9).

Code (cfcfaf1) : `sonder()`, `repuDuTic` et `jetonsDisponibles` exportés ; le bloc principal ne joue qu'en ligne de
commande ; ses sorties sont inchangées, octet pour octet (graine 10 au tic 4 100, graine 26 au tic 4 300 ; graine 26
entière : code 3, lignes `raid`, `repu` et `fin` égales à celles de `sonde-carmin-l3-3.jsonl`). `mutations-l33.mjs` :
S5 à S9 (X1 à X5), motif de S4 suivi dans `repuDuTic`.

Première passe des mutations (copie jetable à cfcfaf1) : 9 sur 10 prises, 396 s ; **S7 (X3) survit** :
`candidatsRivale` referme la session après la sonde (`rivale.js` l. 231 à 235), seule la raison `horsPortee` la
laisserait ouverte, et la graine 10 n'en a pas. Essai seul e037969, vu échouer (« S.pontsIsoles is not a function ») :
au premier candidat, la lecture de d_r seule (`distancePonts` sur `pontsIsoles`) doit refermer la session ; code
97b1d65 (les deux lectures sorties de `raisonRaid`, sorties inchangées octet pour octet).

Seconde passe, copie jetable à 97b1d65 : `nice -n 19 node tools/sondes/mutations-l33.mjs /home/user/l33-corr-mut --json`
(lancé depuis `j3`) : **10 sur 10 prises**, code 0, 409 s :

| Id | Mutation | Échecs | Essai qui échoue |
|---|---|---|---|
| Q1 | `pillerPartout` au cran 1 | 1 sur 15 | (3) bis de `verif-carmin` |
| S1, S2, S3 | vérification une ronde trop tard, hors du tic ≡ 2, dès la ronde 1 | 2 sur 4 | graine 1 et graine 10 |
| S4 | repu compté sur les cœurs provisoires | 1 sur 4 | repu d'un tic |
| S5 (X1) | télégraphe compté `n++` | 1 sur 4 | graine 10 |
| S6 (X2) | pioche avant l'automate | 1 sur 4 | aléatoire, graine 15 |
| S7 (X3) | session des distances non refermée | 1 sur 4 | graine 10 |
| S8 (X4) | `<` devenu `<=` | 1 sur 4 | graine 10 |
| S9 (X5) | pacte lu avant les jetons | 1 sur 4 | graine 10 |

`node tools/sondes/mutations-l33.mjs . --verifier` : les 10 motifs, une fois chacun. La mesure de D2 ne change pas : la
sonde rend les mêmes lignes.

### 10.3 m2 : « bras identiques » et deux médianes arrondies. Reproduit, corrigé (texte)

Reproduction (lecture de `docs/v2/j3/arene-carmin-l3-3.jsonl`, script hors dépôt) : le bras privé de la Citerne et le
bras muni de la Retenue ont les mêmes avancements, les mêmes commandes et les mêmes cellules finales aux 10 graines,
mais leurs empreintes ne sont égales qu'à la graine 1 (graine 2 : 3 069 395 234 contre 2 698 922 813). Le bras muni de
la Citerne est la partie du muni de la Retenue (10 empreintes égales). Médianes d'avancement de l'ablation de la
Retenue : 0,103 (privé) et 0,6885 (muni).

Correction : § 2 (ligne de l'ablation de la Citerne) ; § 3.3 (tableau ; puce de la Retenue, ancienne forme « médiane
0,105 contre 0,685 muni » ; puce de la Citerne, ancienne forme « les deux bras sont identiques graine à graine ») ;
`criteres.json`, J3-71 (ancienne forme « bras identiques »), et `criteres.md` rendu. La cause des empreintes
différentes n'est pas cherchée.

### 10.4 m3 : D1 est un défaut du code contre la règle écrite. Reproduit, corrigé (texte) ; le code au premier lot qui touche la logique

Reproduction : `sed -n 1546p docs/v2/modele.md` : `remplacer` « retire l'épingle et verrouille son jeton 60 tics en
gardant la cible » ; l. 1547, `rappeler` : « son jeton est verrouillé 60 tics », que `leverEpingle` lit, pour une
Morsure, comme le jeton immobilisé (`intention.js` l. 215 à 219). La correction (a) de l'ancien D1 est la lettre de la
règle ; la (b) (refuser « intention inconnue ») serait une règle neuve.

Mesures, copie jetable à cfcfaf1, rendue propre après chacune :
- `remplacerEpingle` traite la Morsure comme `leverEpingle` (4 lignes), puis `nice -n 19 node tools/sondes/carmin-l33.mjs
  --graine=26 --json` : code 0, partie perdue au tic 7 200 (stockInsuffisant), stock 41,13 P, 111 cellules, empreinte
  141 046 442, deux raids annoncés (tic 4 222, pont 6 214 ; tic 5 732, pont 6 212) ; 18 s. C'est la mesure de la
  contre-épreuve. J3-70 serait 0 sur 20 ;
- portée : la logique instrumentée (un relevé de chaque `remplacer` qui vise une épingle de Morsure, rien d'autre de
  changé) sur les 30 parties du complet (graines 1 à 30), 319 s : un seul, à la graine 26 au tic 4 560, sans autre jeton
  pris (le plantage) ; aucun cas muet ; les 29 autres empreintes sont celles des relevés (`verif-carmin-l3-2.jsonl`,
  `verif-carmin-l3-3.jsonl`). Au complet, la correction ne change que la graine 26.

Correction : § 4.1 et D1 du § 6 refaits, et la phrase du résultat en tête (anciennes formes : « La règle n'est pas
écrite : `docs/v2/modele.md` l. 1546 (…) ne dit rien de la Morsure. Je n'ai rien changé (une règle va au directeur) » ;
D1 : « *Proposition*, au choix du directeur, chacune avec un essai vu échouer d'abord : (a) traiter le jeton comme
`leverEpingle` (…) ; ou (b) refuser « intention inconnue » sur une épingle de Morsure (…). Je recommande (a) et une ligne
dans `modele.md` l. 1546 ») ; `criteres.json`, J3-64. Le code n'est pas corrigé ici : cette tâche ne touche pas `src/`,
et la contre-épreuve place la correction « au premier lot qui touche la logique », avec un essai vu échouer d'abord (un
`remplacer` sur l'épingle d'une Morsure, sans autre jeton pris, puis avec un autre jeton pris).

### 10.5 Hors défaut

Les cinq fichiers parasites à la racine du conteneur (`/b.err`, `/b.fin`, `/b.log`, `/c.err`, `/c.log`, du 19/12 16:37)
sont toujours là (`ls -la`), hors du dépôt ; je n'y touche pas.

### 10.6 Suite complète, vérificateur, registres

- `nice -n 19 node --test --test-concurrency=2 "tests/**/*.test.mjs"` (la suite de `npm test`, deux fichiers à la fois),
  dans une copie à **ac345ba**, le commit des corrections qui porte les registres (`criteres.json`, `criteres.md`,
  `taches.md`) et ce rapport sans ce § 10.6 : **2 568 essais, 2 562 passent, 6 échouent**, les six de la dette nommée :
  n° 522 et 523 (coupe de tronc contournée, vraie boucle), 642 (exploration clairsemée), 644 et 645 (les deux famines du
  tiers lointain), 2358 (« trésor : à deux nutriments … base de non-régression prise à 05807ab » ; n° 2355 avant les
  trois essais neufs). Aucun intermittent R2. Le n° 528 (décision 66) passe ; les cinq fumées `l33` et les 15 essais de
  `verif-carmin` passent. 2 448 s réel, sous charge.
- Le commit suivant (celui de ce § 10.6) ne touche que `docs/v2/j3/lot-l3-3.md`, qu'aucun essai ni outil ne lit
  (`grep -l "lot-l3-3" tests/*.mjs tools/*.mjs tools/*/*.mjs` : seuls des commentaires de
  `tests/outils-diagnostic.test.mjs`, `tools/sondes/carmin-l33.mjs` et `tools/sondes/mutations-l33.mjs` le nomment) ; la
  CI du push de `j3` rejoue la suite sur lui.
- `nice -n 19 npm run verifier` à ac345ba : code 0 (« recalages : 1 lieu livré, 0 clé changée, toutes inscrites » ;
  « vérification : 231 fichiers, syntaxe correcte »).
- Registres : `node tools/verif-j3.mjs --registre` : ok, 114 critères (passe 22, à faire 54, en cours 37, échoue 1) ;
  `--criteres-md` rendu ; `--taches` : ok, aucune violation ; attente « L3-3 : contre-épreuve non tenu » (une seconde
  contre-épreuve est à faire). `batteries/budget.md` inchangé : aucun run de CI, aucune poussée vers `essais/**` ni
  `batteries/**`.
- Au directeur, inchangés : D2 à D6 (§ 6) ; D1 est maintenant une correction du code contre la règle écrite, à placer au
  premier lot qui touche `src/logique/` ; D3 décidera si l'état de Carmin à J3-71 passe à « en cours » (avec l'essai de
  la décision 66 refondu, ancienne forme citée).
