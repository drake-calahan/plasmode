# Lot C3 du jalon 3 : battement, départ pré-simulé, matière, ordre et état, coût

Partie 1 du cahier, rang 9 du § 7.1 ; critères J3-08, J3-10 (a), J3-11, J3-15, J3-18 ; décision 88 (c). Tâche C3-1,
agent du lot C3. Branche j3. Toute mesure de temps est prise au conteneur, sous charge (4 cœurs partagés), hors de
`npm test`.

## 1. Fait

| Point | Essai d'abord (vu échouer) | Code | État |
|---|---|---|---|
| Décision 88 (c) : la brûlure de 2 % du Trésor gonflé suit le pouls de l'organisme (P.periodePouls) | 97430a7 (Tachycarde : brûlures aux tics [59] au lieu de [29, 59]) | 9026994 (`brulerTresorsGonfles`, coeur.js, tics ≡ periodePouls − 1) | fait |
| J3-08 battement, Arythmie, test du § 4, pouls de référence | 740ebc7, 7939aa4 | 7600540 (`sceneDisqueNourri` à deux nutriments ; sonde `tools/sondes/deux-coeurs-c3.mjs`) | en cours : écart au directeur (§ 4) |
| J3-11 départ pré-simulé | e64e047, db8540e ; fumée de l'outil 298480b | 9479479 (`src/logique/depart.js`, chargerLieu, partie.js) ; 7aec91b (`tools/cout-depart.mjs`) | passe |
| J3-18 (3, 4) instantané au tic 1 500 de l'acte II, restauration sans rejeu du départ | e64e047, db8540e | 9479479 | en cours (point 2 non revérifié, § 3) |

### 1.1 Décision 88 (c)

`etapeCoeurs` (coeur.js) appelle `brulerTresorsGonfles` à chaque tic ; un organisme qui porte la greffe Trésor gonflé
brûle 2 % de chaque trésor à ses tics ≡ `periodePouls − 1` : 30 tics en Tachycarde (deux brûlures en 60 tics, aux tics
29 et 59), 120 en Bradycarde, 60 sinon. Avant : au pouls de référence (tics ≡ 59 mod 60). Essai :
`tests/battement-j3.test.mjs`, « décision 88 (c) » (Tachycarde [29, 59], Bradycarde [119] sur 120, Fidèle [59]).
`docs/v2/modele.md` § 3.18 suit. La mutation T4 de `tools/sondes/mutations-e1.mjs` visait le texte d'avant : son motif
est suivi (la forme d'avant citée en commentaire), et `--verifier` le trouve une fois.

### 1.2 J3-08

`tests/battement-j3.test.mjs`, 7 essais sur 7 :

1. battement exact sur 10 000 battements, deux cœurs d'une croix de 5 cellules, `battre` seul, contre `periodeArythmie` ;
2. distribution de l'Arythmie (40 à 80 tics) sur 10 000 rangs × 5 graines ;
3. test du § 4 (repu au plus 180 tics après le trésor plein, à la façon de J1-27, par cœur) en trois variantes :
   (a) Arythmie, disque de 200 cellules ; (b) K = 2, acte II, disque nourri en S et en P ; (c) deux cœurs, le second
   non provisoire à 4 cellules à l'est du premier. (b) et (c) sont jouées sur un disque de **400** cellules (§ 4) ;
4. pouls de référence sur 600 tics : trésor de P = 60 (1 − 0,00174)^600 à 1e-12, repousse de la colonie à r/60 par
   tic, 10 rotations du suivi de la Retenue aux tics ≡ 59, permise 20 P, 10 battements Fidèle et 11, 11, 10, 10, 12 en
   Arythmie (graines 1 à 5).

`sceneDisqueNourri` reçoit l'option `nutriments` (1 ou 2 ; RangeError sinon) : à 2, le gisement et la provision de P
sont posés comme ceux de S (modele.md, § 8).

### 1.3 J3-11

- `src/logique/depart.js` (neuf) : `verifierDepartSimule`, `jouerDepartSimule(monde, departSimule, { graine, genome,
  heritages })`, `departsJoues()` (compteur d'essai), `DEPART_TICS_MAX = 1200`.
- `chargerLieu(donnees, { graine, bruitLongueur, genome, heritages, jouerDepart })` : la goutte posée et la règle du
  lieu installée, il joue le départ (génome exprimé, puis héritages, puis `tics` tics, chaque commande du journal
  soumise pour le joueur au début de son tic, l'ordre du journal gardé à tic égal). `departSimule` sort de
  `CHAMPS_EN_ATTENTE`. `verifierLieu` refuse, en français : tics hors de 1 à 1 200 (RangeError), un journal qui n'est
  pas une liste [{ tic, commande }] (TypeError), une commande au tic `tics` ou au-delà (RangeError : « le journal
  commande au tic 120, au-delà du départ (tics 120) »).
- `creerPartie` : pour un lieu, l'état porté (`appliquerPorte`) et les réglages forcés sont passés à `chargerLieu`
  comme `heritages`, donc posés avant le départ ; pour une scène, inchangé. `restaurerPartie` et `creerJumelle`
  construisent le lieu sans jouer le départ (`jouerDepart: false`) : l'instantané le porte.
- `tests/depart-simule.test.mjs`, 4 essais sur 4 : points 1 à 3 aux graines 1 à 10 (départ de 300 tics, génome
  Tachycarde et une marque de lieu portés ; empreinte et instantané JSON identiques à la partie jouée en direct ; le
  génome change le départ aux 10 graines) ; point 4 (refus) ; point 5 au départ de 1 200 tics (Retenue Piller partout,
  3 jetons libres, les épingles du départ atteintes). Le lieu d'essai (maille d'Éveil, acte II, colonie de P à 12
  cellules du départ, laborantin commun) est dans `tests/aides/lieu-depart.mjs`.
- L'essai L1 de `tests/lieux-acte2.test.mjs` est refondu (ancienne forme citée) : `journal: 'journal-essai'` devient une
  liste d'une commande, et le refus de `tics` 1 201 porte `journal: []` au lieu de `'j'` ; l'assertion est la même.
- `tools/cout-depart.mjs` (fumée dans `tests/outils-diagnostic.test.mjs`) : le lieu d'essai, départ de 1 200 tics,
  chargé dans un Worker (`node:worker_threads`), entrelacé avec les mêmes tics joués en direct (creerPartie puis
  avancerPartie, trame comprise) ; médiane de 5 ; voie 2 si la charge ≤ 1,5, sinon voie 4 sans verdict ; garde-fou de
  la voie 3 (chargement ≤ 1,1 × direct) à toute charge ; il vérifie aussi que les deux finissent au même état.

### 1.4 J3-18 (3, 4)

`tests/sauvegarde.test.mjs`, essai « J3-18 (3, 4) » : partie de l'acte II sur le lieu d'essai, départ pré-simulé de
300 tics, Retenue Cueillir sur la colonie au tic 400, colonie entamée au tic 1 500 (N < K − 1, vérifié), un changement
de type demandé à la main au tic 1 500 juste avant l'instantané (`typeEnAttente` vrai) ; `instantanePartie`, passage
par JSON, `restaurerPartie` ; empreinte égale au tic 1 500, puis au tic 3 000 contre la partie non interrompue ; graines
1 à 3, 3 sur 3 ; `departsJoues()` inchangé par la restauration.

## 2. Mesures (sous charge)

| Quoi | Valeur | Commande |
|---|---|---|
| Coût de chargement d'un départ de 1 200 tics, Worker, médiane de 5 entrelacées | 0,147 s (0,143 à 0,151) ; voie 2, charge 0,59 sur 4 cœurs le 2026-12-12 à 21:31 UTC : ≤ 0,5 s, **passe** | `nice -n 19 node tools/cout-depart.mjs` |
| Les mêmes 1 200 tics joués en direct (trame comprise), même Worker | 0,360 s (0,354 à 0,396) ; ratio 0,407 ≤ 1,1 : garde-fou **passe** | idem |
| J3-08 (3 b) K = 2 : écart repu − trésor plein, graines 1 à 5 | 200 cellules : 196 à 198 tics ; 400 cellules : 95 à 96 | `node tools/sondes/deux-coeurs-c3.mjs --coeurs=1 --nutriments=2 --cellules=200,400` |
| J3-08 (3 c) deux cœurs, décalage 4 à 7, graines 1 à 5 | 200 cellules : cœur 0, 223 à 340 tics ; 400 cellules, décalage 4 (celui de l'essai) : 137 à 139 et 73 à 81 ; décalage 7 : jusqu'à 174 | `node tools/sondes/deux-coeurs-c3.mjs --cellules=200,400 --decalages=4,5,6,7` |
| Témoin K = 1, un cœur | 200 cellules : 103 à 146 ; 400 cellules : 53 à 54 | `node tools/sondes/deux-coeurs-c3.mjs --coeurs=1 --cellules=200,400` |

Le coût de chargement est sous le seuil d'un facteur 3,4 ; le départ coûte moins que le jeu en direct parce qu'il
n'écrit pas de trame. La dette datée de J3-11 (mesure au substitut au plus tard à la fin de C4) reste ouverte.

### 2 bis. npm test et vérificateur

`nice -n 19 npm test` à 67344dd : 1 861 essais, 1 855 passent, 6 échouent, les six de la dette nommée (dette.md :
émergence 322, 323, 410, 412, 413 et trésor 1414 du registre ; aucun intermittent). `npm run verifier` : 202 fichiers,
syntaxe correcte. `node tools/verif-j3.mjs --taches` : 0 violation ; C3-1 attend sa contre-épreuve.

## 3. Non fait

- **J3-10 (a)** (`tests/matiere-acte2.test.mjs`, 6 000 tics, 3 souches, K = 3, mutations 1 à 6) : non fait au lot C3,
  faute de temps dans cette tâche. Rien n'est écrit ; le critère reste « a faire ».
- **J3-15** (`tools/cout-entrelace.mjs` contre la tête du J2, sceneGrandCorps à 5 000 cellules et scène de référence ;
  essais d'allocation étendus) : non fait. `sceneGrandCorps` est du lot C4 ; le critère reste « a faire ».
- **J3-18 points 1 et 2** : le point 1 (étapes neuves aux places du § 5.3) est tenu par l'essai « ordre du J2 » de
  `tests/ordre.test.mjs` (liste des 25 étapes, `tissusPassifs` au bloc 1/s, lot C1) ; le lot C3 n'ajoute aucune étape ni
  aucun champ déclaré (le départ pré-simulé n'a pas d'état propre). Le point 2 (chaque champ neuf de l'acte II déclaré,
  défaut à la mort, porté par l'instantané) n'est pas revérifié champ par champ au lot C3 ; seuls typeTissu et mtEcart
  le sont (tests/tissu-types.test.mjs, lot C1). Le critère reste « en cours ».
- Aucun script de mutations n'est joué au lot C3 (hors la mutation T4 de `mutations-e1.mjs`, suivie) : le rapport ne
  cite aucun chiffre de mutation. La contre-épreuve les jouera.
- Le commentaire de l'essai E1b de `tests/alleles-acte2.test.mjs` (« tics ≡ 59 mod 60 ») reste vrai à la période 60
  qu'il joue ; il n'est pas modifié.

## 4. Écarts

1. **J3-08 (3 b) et (3 c) jouées sur 400 cellules, pas 200.** Sur le disque de 200 cellules de J1-27, la règle « repu
   au plus 180 tics après le trésor plein » ne tient pas : à K = 2, l'entretien de S plus haut (72,9 contre 64,3 au tic
   300, graine 1) retarde le Lobe (196 à 198 tics) ; à deux cœurs, les cœurs se partagent l'apport (φ moyen 0,76 contre
   0,80) et le cœur 0 est repu 223 à 340 tics après son trésor plein. Sur 400 cellules, tout tient (95 à 96 ; 137 à 139
   et 73 à 81). Les essais disent « 400 cellules » et « écart au directeur » dans leur titre : (c) l'est dès 740ebc7, (b) l'est
   devenue par un commit d'essai seul (7939aa4), vue échouer encore avant le code (7600540).
2. **Méthode** : les points 1, 2, 3 (a) et 4 de J3-08 passaient avant tout code du lot C3 (ils gardent des règles des
   lots C1, C2 et E1) ; ils sont des gardes, comme au lot C2.
3. **J3-11, signature** : `jouerDepartSimule(monde, departSimule, { graine, genome, heritages })` suit le cahier ;
   `graine` n'est qu'un contrôle (la graine est celle du monde) et `heritages` est une fonction qui pose l'état porté
   (appliquerPorte reste dans src/jeu, la logique ne l'importe pas).
4. **J3-11, tic du monde** : après le départ, `monde.tic` vaut `tics` ; il n'est pas remis à 0 (les étapes périodiques
   garderaient sinon une autre phase que la partie jouée en direct, ce que le point 3 interdit). La règle du lieu est
   installée avant le départ et joue pendant lui, comme en direct.
5. **J3-11, lieu d'essai** : aucun des deux lieux à départ (La fièvre, Trois cœurs) n'est livré ; les essais et l'outil
   jouent un lieu de l'acte II fabriqué sur la maille d'Éveil (colonie à 12 cellules du départ). À 22 cellules, le
   corps ne l'entame pas avant le tic 1 500 (db8540e).
6. **J3-18 (3)** : le changement de type en attente est demandé à la main (typeCible) au tic 1 500, dans les deux
   parties : l'essai porte sur l'instantané, pas sur la règle qui demande un type.

7. **Correction après le npm test du lot** : le premier `npm test` complet (0754ecf, nice -n 19) a rendu 7 échecs, les
   six essais de la dette nommée (dette.md) et l'essai « tri déterministe » de `tests/etat.test.mjs` : depart.js rangeait
   le journal par `.sort(`. Corrigé par `trier` (alea.js) au commit suivant ; l'essai passe (16 sur 16 avec
   tests/depart-simule.test.mjs), le second `npm test` est au § 2 bis.

## 5. Au directeur

1. **J3-08 (3 b, 3 c)** : trancher la scène du test du § 4 à K = 2 et à deux cœurs. Proposition : le disque de 400
   cellules (mesures au § 2), la borne de 180 tics gardée ; autre voie : garder 200 cellules et porter la borne à
   360 tics pour ces deux variantes. Rien n'est changé à la règle.
2. **J3-11, contrat avec L4** : le tic du monde vaut `departSimule.tics` après le chargement ; les rondes et objectifs du
   lieu se comptent depuis ce tic (la règle du lieu lit `departSimule.tics`). La règle du lieu (objectifs, observateur)
   joue pendant le départ : un objectif évalué pendant lui (La fièvre : ι au cœur) doit l'ignorer. À confirmer à la
   tâche L4-1.
3. **J3-10 (a) et J3-15** non faits : à rendre à un lot (C3 bis, ou C4 pour J3-15 avec `sceneGrandCorps`).
4. **J3-18 point 2** : à revérifier champ par champ (une ligne d'essai dans `tests/etat.test.mjs` par champ neuf du J3).

## 6. Heures-cœur

Aucune poussée vers essais/** ni batteries/** : 0 heure-cœur au plafond (projection écrite avant tout travail,
budget.md). Travail local au conteneur, sous charge : ≈ 0,6 heure-cœur (sondes ≈ 0,05, essais ciblés ≈ 0,15, `npm test`
complet ≈ 0,4), estimées des durées × processus, non comptées au plafond.
