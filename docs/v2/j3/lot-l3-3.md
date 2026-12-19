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
Morsure, § 4.1) : un défaut du code, au directeur. Les lignes de J3-71 tiennent à la lettre (20 sur 20 perdues), mais la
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
| Ablation `citerne` (vouer) | 1 à 10 | privé 0, muni 0, bras identiques : le novice ne voue jamais | publié, **sans valeur** (§ 3.3) |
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
| citerne | privé | 0 sur 10 | identique au muni de la Retenue | 0 |
| citerne | muni | 0 sur 10 | identique au muni de la Retenue | `vouer` 0 sur 10 parties |

- Privé de la Retenue, le novice perd 10 sur 10 et son avancement tombe (médiane 0,105 contre 0,685 muni) : la Retenue
  compte. Mais le bras muni ne gagne aucune graine (le seuil du cahier, partie 1 de J3-58 : ≥ 60 %).
- Le bras de la Citerne est **vide** : muni, le novice ne voue jamais (`vouer` absent de ses commandes), et les deux
  bras sont identiques graine à graine. Le cahier le prévoit : « le novice de L2 porte les candidats de A1 (dont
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
- La règle n'est pas écrite : `docs/v2/modele.md` l. 1546 (« retire l'épingle et verrouille son jeton 60 tics en
  gardant la cible ») ne dit rien de la Morsure. Je n'ai rien changé (une règle va au directeur) ; voir D1.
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

## 6. Au directeur

- **D1, défaut de `remplacer` sur une Morsure (§ 4.1).** *Proposition*, au choix du directeur, chacune avec un essai vu
  échouer d'abord : (a) traiter le jeton comme `leverEpingle` (`jetonMorsure`, cause remise à 0, verrou 60 tics, cible
  gardée), ce qui rend `remplacer` cohérent avec `rappeler` ; ou (b) refuser « intention inconnue » sur une épingle de
  Morsure, comme `pousser` refuse les épingles qui ne sont pas les siennes. Je recommande (a) et une ligne dans
  `modele.md` l. 1546. Le Scripté (`politique-carmin.js`, remplacement de la plus vieille épingle) peut en plus éviter
  les épingles de Morsure, mais cela ne corrige pas la logique : un joueur fait la même chose à la main.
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
  fois pour tenir sous deux processus lourds), dans la copie à cd88e23 (le code de la tâche ; ce commit-ci n'ajoute que
  des documents) : **2 565 essais, 2 559 passent, 6 échouent**, les six de la dette nommée : n° 522 et 523 (coupe de
  tronc contournée, vraie boucle), 642 (exploration clairsemée), 644 et 645 (les deux famines du tiers lointain), 2355
  (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun échec intermittent d'allocation R2.
  2 850,9 s réel, 5 174,6 s de calcul, sous charge. Les essais du lot passent : `tests/verif-carmin.test.mjs` (15) et
  les deux fumées (`mutations-l33`, `carmin-l33`).
- `nice -n 19 npm run verifier` : code 0 (« recalages : 1 lieu livré, 0 clé changée, toutes inscrites » ;
  « vérification : 231 fichiers, syntaxe correcte »).
- Registres : `criteres.json` (J3-64, J3-70, J3-71 : valeurs ; J3-70 et J3-71 : relevés ; `lieux.carmin` de J3-71 « en
  cours » ; états des critères inchangés) et `criteres.md` rendu par `node tools/verif-j3.mjs --criteres-md` ;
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
