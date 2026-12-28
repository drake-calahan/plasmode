# Lot R9 du J3 : le raid de Carmin, la table de parade, les rejeux de R4 à R8 (§ 7.1)

Partie 2 du cahier (§ 2.8, § 2.9), critères J3-34, J3-38 et J3-39 ; J3-23 (b) remesuré (décision 101 a) ; décisions 116
(a), 130 (b) et (d), 131 (b) et (c). Logique seulement (rien sous `plasmode-ui`). Travail sur `j3`, au conteneur (4 cœurs
partagés, charge des autres sessions de 5 à 8), tout calcul long sous `nice -n 19` ; **tous les temps sont sous charge**.
Aucune poussée vers `essais/**` ni `batteries/**`, aucun run de CI (budget.md, ligne R9).

État : **J3-34 (a) tenu, 6 points sur 6 ; J3-34 (b) non tenu** : la table est publiée (`parade-raid.md`), et la parade
écrite sans soin sauve le pont sur **0** des graines 1 à 10 (seuil : 8). Le raid ne passe pas aux batteries ; la question
va au directeur (§ 6). J3-38 : (a) à (d) tenus, sauf « 10 sur 10 » pour le Troc proposé (6 graines sur 10 en donnent un).
J3-23 (b) : non tenu, le candidat raid coûte environ 4,7 ms par décision de Carmin (§ 5.2) ; au directeur.

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 5f7f568, la contre-épreuve de R8)

| Commit | Genre | Contenu |
|---|---|---|
| 20adbf2 | registre | ligne R9 de budget.md (projection écrite avant toute mesure, décision 76 i) |
| 394cd28 | essais d'abord | `tests/raid.test.mjs` (neuf, J3-34 (a), 6 essais), `tests/aides/raid.mjs` (neuve : jouerRaid, pontAttendu recalculé à part, jouerParadeRaid), `tests/rivales-instantane.test.mjs` (neuf : J3-38 (b), (c), (d)), `tests/rivales-matiere.test.mjs` (J3-38 (a) : Troc, Troc proposé accepté, Tribut ×2 (131 b), fusion, raid, sucre du Lichen), `tests/lieux-acte2.test.mjs` (raids au chargeur ; décision 130 d), `tests/aides/trois-souches.mjs` (option raids) ; rien sous `src/` ni `tools/` |
| 7f04bdc | code | `rivales/carmin.js` (candidatRaid, lancerRaid, avancerRaid, pontSauve, enRaid, viderRaid), `rivales/rivale.js`, `rivales/estimateurs.js` (estimerPousseeRaid), `poussee.js` (quantiteRaid), `trame.js`, `trame-format.js` (événements 40, 41 ; genre 10 ; RL_RAID_*), `troc.js` (champ 39, colonnes 12 à 14), `corps.js` (etatJ2.raid, dernierRaidRonde), `lieux/charger.js` (raids sorti de l'attente ; Lichen à Récolter, 130 d) ; montage : `sceneRaid`, `PARADES_RAID`, `PLAN_RAID` (`scenes.js`) |
| 8e19753 | refontes et fumées | `tests/trame-format.test.mjs` et `tests/trame-j2.test.mjs` (codes 40, 41, genre 10 ; chacun cite sa forme d'avant) ; fumées de `perf --rivales --raid --front`, `parade-raid.mjs`, `mutations-r9.mjs` (`tests/outils-diagnostic.test.mjs`), vues échouer 3 sur 3 à 7f04bdc |
| 2d2d641 | outils et code | `tools/parade-raid.mjs`, `tools/sondes/mutations-r9.mjs`, `tools/perf.mjs` (--raid, --front), `tools/sondes/front-commun-r5.mjs` (--raids, --inerte) ; `poussee.js` et `rivale.js` : les lignes d'avant gardées (motifs T2 de mutations-e1 et F11 de mutations-r5, perdus par 7f04bdc) ; `tests/aides/raid.mjs` : la lecture « front » de la contre-Poussée ; docs/v2/modele.md § 3.29, docs/v2/trame.md |
| 95fb9a6 | essais après mutations | `tests/raid.test.mjs` : deux ponts, un raid par ronde (contre D5) ; pontSauve et le cœur perdu (contre D10) ; vus échouer sous elles |

Puis le commit de ce rapport, de `parade-raid.md` et des registres (taches.md, criteres.json, criteres.md, budget.md).

### 1.2 Vus échouer avant le code

Les essais de 394cd28 posés sur une copie jetable de 20adbf2 (`git worktree add --detach /home/user/r9-reecrit 20adbf2`,
puis `git checkout cfbddd6 -- <les six fichiers d'essais>`, voir l'écart 8) :

```
nice -n 19 node --test --test-concurrency=2 tests/raid.test.mjs tests/rivales-instantane.test.mjs \
  tests/rivales-matiere.test.mjs tests/lieux-acte2.test.mjs
```

Résultat : `# tests 18`, `# pass 13`, `# fail 5`. Les 5 : `tests/raid.test.mjs`, `tests/rivales-instantane.test.mjs` et
`tests/rivales-matiere.test.mjs` ne se chargent pas (« SyntaxError: The requested module '…/scenes.js' does not provide an
export named 'PLAN_RAID' », ou 'sceneRaid') ; « chargerLieu pose raids (desRonde) dans monde.etatJ2.lieu.raids » ;
« décision 130 (d) : le Lichen à Récolter par défaut ». 3,4 s murales.

Relevé d'avant la réécriture, avec le montage `sceneRaid` posé à côté des essais (la première forme du commit d'essais,
cfbddd6) : `# tests 31`, `# pass 21`, `# fail 10`. Les 10 : les 6 de raid.test (« Cannot read properties of undefined
(reading 'phase') », ou « graine 1 : un raid ») ; J3-38 (b) ; J3-38 (a, raid) (« graine 1 : un raid entier ») ;
« chargerLieu pose raids » (« lieu : raids n'est pas joué avant la partie 2 (raid, rang 18) ») ; décision 130 (d)
(« Lichen sans cran du lieu : Récolter partout (2,2,…) »). Y passaient déjà sur le code d'avant, comme non-régression :
Troc, Troc proposé accepté, Tribut, fusion, sucre du Lichen, Phage, J3-38 (c) et (d).

### 1.3 Le raid (J3-34 (a) ; `rivales/carmin.js`, modele.md § 3.29)

Calendrier, cible, valeur, cadence et verdict comme le § 2.8 et les Choix du § 4. Essais (graines 1 à 10) : le calendrier
au tic près (Poussée de min(120 ; trésor S), aussi sous un trésor de S nul : refus 17) ; aucun raid avant `desRonde`
(desRonde 2 : aucun dans la ronde 1 alors que Carmin a 3 jetons libres et un pont visé) ; un seul par ronde (aussi avec
deux ponts, 95fb9a6) ; aucun avec un jeton verrouillé ; la cible égale au pont que recalcule `pontAttendu` (un et deux
ponts) ; aucune autre action de Carmin de t_A à t_A + 360 (épingles, événements, refus, feuille de genre 10, Retenue
inchangée) ; champ 24 (genre 10, de la trame du tic t_A à celle de t_A + 360), champ 17 (40 et 41), champ 39 ; matière
relative ≤ 1e-12 à chaque tic.

Sans parade, à chaque graine : t_A = 602, raidFini à 1 022, pont tombé, pertes 7, Poussée de 120 S ; la coupe 1 est refusée
« hors territoire » aux graines 3, 5 et 7, et à toutes avec deux ponts (relevés de mise au point, scratchpad).

### 1.4 Rejeux (J3-38, J3-39)

- (a) `tests/rivales-matiere.test.mjs`, écart relatif ≤ 1e-12 à chaque tic, graines 1 à 10 : Troc du joueur (Lichen
  [100, 0], joueur [20, 30]), Tribut ×2 sur la scène de J3-29 (5) (décision 131 b), fusion, raid entier (t_A à t_A + 420),
  600 tics de sucre du Lichen (lumière 1) ; Troc proposé accepté sur les graines 1, 2, 3, 4, 6 et 9 (les seules qui en
  donnent un en 1 800 tics ; l'essai exige au moins 6).
- (b) `tests/rivales-instantane.test.mjs` : instantané à t_A + 200 (phase 2), restauré par `restaurer` dans un monde neuf
  de la même scène : 600 tics aux mêmes octets de trame, raidFini compris, graines 1 à 10.
- (c) Troc proposé ouvert : instantané au premier tic ≡ 1 (mod 10) au moins 30 tics après la proposition ; au tic suivant,
  les deux mondes reposent les trésors ([50 ; 60,5] et [110 ; 0]) et soumettent `accepter` : mêmes octets 600 tics, le Troc
  a lieu. Voir l'écart 5.
- (d) deux processus, `tests/aides/trois-souches.mjs` avec raids, 6 000 tics : même relevé.
- J3-39 : la part de R9 (état déclaré du raid, porté par l'instantané ; aucune étape neuve ; genre 10 ; événements 40 et
  41 publiés ; aucune commande ni raison neuve). Le rejeu point par point des lots R4 à R8 n'est pas fait (§ 3).

### 1.5 Décision 130 (d), chargeur

Sans cran du lieu, le Lichen est posé à Récolter (`org.retenue.fill(1)`), Carmin reste à Piller, le cran du lieu prime
(essai de lieux-acte2). `chargerLieu` pose `raids: { desRonde }` dans `monde.etatJ2.lieu.raids` ; `raids` sort de
CHAMPS_EN_ATTENTE (forme d'avant citée dans charger.js) ; `etendue` y reste.

## 2. État des critères

| Critère | État | Valeur |
|---|---|---|
| J3-34 | echoue | (a) 6 sur 6 ; (b) table publiée, parade écrite sans soin 0 sur 10 (seuil 8) |
| J3-38 | en cours | (a) à (d) tenus ; Troc proposé sur 6 graines sur 10 seulement |
| J3-39 | en cours | part de R9 faite ; point 7 et rejeu du tout non faits |
| J3-23 | en cours | (b) remesuré : non tenu (Carmin 5,9 à 6,0 ms avec le raid) ; au directeur |

## 3. Non fait

- **L'étau** n'est pas au dépôt (lot L7) ; son JSON du cahier (partie 4 § 3.6) n'a pas de champ `raids`, alors que J3-23
  (b) le mesure « avec le raid ». Les mesures « sur L'étau » sont faites sur des scènes de remplacement, dites à chaque
  fois : J3-23 (b) sur la scène dessinée de `perf --rivales` ; 116 (a) sur la scène à trois souches ; 130 (b) sur le lieu de
  `retenue-azur-r6`.
- **131 (c)** (préemption sous Pacte à L'étau) : non mesuré ; aucune scène de remplacement ne signe de Pacte avec deux
  rivales. Il demande L'étau, ou une scène à Pacte, au lot L7.
- **J3-39 (7)** : `tools/alloc.mjs` sur L'étau et La fièvre, absents ; et l'audit point par point de J3-39 pour R4 à R8.
- **Mineurs m1 à m4 de contre-r8.md** : aucune décision du directeur ne les met dans ce lot ; non faits.
- **NOTION_DE_COMMANDE** : aucune commande neuve dans ce lot ; rien à ajouter, ni de cas A1 (8).
- **soin à Carmin** (décision 14) : la condition est remplie, mais les données du lieu Carmin sont celles de L3 ; aucun
  changement de lieu dans ce lot.

## 4. Écarts (Choix du lot, non écrits dans le cahier)

1. **Portée du pont** : le plus petit d_r des cellules à ≤ 2 (euclidienne) d'une cellule du pont (les 8 voisines des
   cellules de l'ossature sont au joueur : leur d_r est infini).
2. **sceneRaid** : `prise[1] = 40` (sans elle, U du raid −9,8 contre 34,0 pour le meilleur Appel d'étendue, graine 1, tic
   602 : la valeur du raid, somme de ses parts, perd contre les Appels quand la Rancune est nulle) ; jetons de Carmin
   verrouillés jusqu'au tic 600 ; gisements de 100 par case. Le joueur s'y affame (variante secondChemin : 504 cellules au tic 0, 241 au tic 600 ; scène de base : 359 au tic 0, 186 au tic 600, contre-r9.md § 4 ; libellé corrigé au lot R9b, m5 de contre-r9.md : il donnait les chiffres de la variante à la scène de base).
3. **enRaid** : de t_A à t_A + 360 compris (Carmin posait un Appel au tic t_A + 360) ; le champ 24 lit `monde.tic − 1`.
4. **Les parades** (parade-raid.md) : cellule de front, lecture « front » de la contre-Poussée (à la lettre, l'Appel de
   gisement sur la colonie servie est atteint aussitôt et la Poussée est refusée).
5. **J3-38 (c)** : l'instantané est pris à un tic ≡ 1 (mod 10). Au tic ≡ 2, le champ 34 diffère dès le premier tic
   restauré (octet 142 180, contactForces) : `travail.contactTenue` et `contactPression` ne sont pas déclarés. Et
   `accepter` est refusé « y changé » si les trésors ont bougé : les deux mondes les reposent au tic d'acceptation.
6. **Ordre essais / code** : les refontes de trame-format et trame-j2 (codes 40, 41, genre 10) n'étaient pas dans 394cd28 ;
   elles ont échoué sur le code 7f04bdc à la première suite complète, avec les fumées de mutations-e1 et mutations-r5
   (motifs perdus par 7f04bdc). Refondues dans 8e19753, motifs rendus dans 2d2d641.
7. **perf --rivales --raid** donne à Carmin, Azur et au joueur les 3 jetons de l'acte II, et remet l'état du raid à 0
   avant chaque décision.
8. **Historique réécrit avant toute poussée** : `verif-j3 --taches` relevait « essais avant le code » sur le premier
   commit d'essais (cfbddd6), qui portait aussi le montage `sceneRaid` sous `src/`. Les six commits du lot n'étaient pas
   poussés (j3 distant à 5f7f568, `git fetch origin j3`) : réécrits dans une copie jetable, les essais seuls (394cd28),
   le montage passé au commit du code (7f04bdc) ; les commits suivants rejoués, messages mis aux nouveaux noms. Les
   arbres sont les mêmes (`git rev-parse <c>^{tree}` : 7f04bdc = e8fa05e, 95fb9a6 = dcb52f4) ; les mesures faites sur
   les anciens commits (mutations, suite complète, sondes) valent pour les nouveaux. Ancien → nouveau : cfbddd6 →
   394cd28, e8fa05e → 7f04bdc, e233dd8 → 8e19753, 30c1fe1 → 2d2d641, dcb52f4 → 95fb9a6. Aucune poussée forcée.

## 5. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, sous charge)

### 5.1 Table de parade (J3-34 (b)) : `docs/v2/j3/parade-raid.md`

`nice -n 19 node tools/parade-raid.mjs --json` et `--litterale --json` (deux processus, 36 s murales chacun, processeur
34 s) : 0 sur 10 pour chacune des 6 parades, dans les deux lectures.

### 5.2 J3-23 (b) : `nice -n 19 node tools/perf.mjs --rivales --raid --front` (trois relevés), puis `--front` seul

| Relevé | Azur moy. / p99 / pire (ms) | Carmin | Deux au même tic | Charge avant → après |
|---|---|---|---|---|
| raid + Front 1 | 1,312 / 1,688 / 2,365 | 6,009 / 7,132 / 9,883 | 7,511 / 9,065 / 12,947 | 6,38 → 6,76 |
| raid + Front 2 | 1,297 / 1,460 / 2,272 | 5,925 / 6,760 / 7,791 | 7,374 / 8,359 / 10,126 | 6,62 → 5,80 |
| raid + Front 3 | 1,304 / 1,466 / 1,679 | 5,886 / 6,251 / 9,276 | 7,337 / 7,825 / 9,350 | 5,57 → 5,25 |
| Front seul | 1,288 / 1,365 / 1,506 | 1,242 / 1,316 / 1,969 | 2,715 / 2,877 / 3,209 | 5,15 → 5,51 |

1 000 décisions après 50 de chauffe, médiane de 3 exécutions (D10), le 2026-12-14 (UTC), 55 à 58 s par relevé. Voie 4
(charge > 1,5) : sans verdict. Carmin a 41 candidats dont 1 raid (40 sans). Le candidat raid (22 Ponts, le côté isolé de
chacun recherché sur 5 000 cellules) coûte environ 4,7 ms par décision de Carmin, quatre fois le reste de sa décision.

### 5.3 Mutations : `nice -n 19 node tools/sondes/mutations-r9.mjs <copie> --json`

Copie jetable (`git worktree add --detach /home/user/r9-essais …`), une mutation à la fois, chacune jugée par les essais
qu'elle nomme (`tests/raid.test.mjs`, et `tests/lieux-acte2.test.mjs` pour C1 et C2).

Premier passage à e8fa05e, arbre de 7f04bdc (le checkout vers 30c1fe1 avait échoué, la copie le gardait ; 11 min 19 s) : 10 sur 14
prises ; D3, D5, D7, D10 survivaient. Les deux essais de 95fb9a6 (deux ponts ; pont sauvé et le cœur perdu) ont été vus
échouer sous D5 (1 sur 8) et sous D10 (1 sur 8) (`--seules=D3,D5,D7,D10`, 4 min 47 s).

Second passage, toutes les mutations, copie à **dcb52f4**, arbre de 95fb9a6 (12 min 30 s murales, processeur 12 min 24 s ; code de sortie
1, à cause des deux survivantes) :

| Mutation | Prise | Échecs | Essai qui la prend |
|---|---|---|---|
| D1 coupe 2 ôtée (nommée par la partie 2 § 6.1) | oui | 1 sur 8 | J3-34 (a) 1, le calendrier au tic près |
| D2 Poussée de 40 au lieu de min(120 ; trésor S) | oui | 1 sur 8 | J3-34 (a) 1 |
| D3 Morsure non ôtée à t_A + 360 | **non** | 0 sur 8 | — |
| D4 raidFini à t_A + 360 | oui | 3 sur 8 | J3-34 (a) 1, 5, 6 |
| D5 plus d'un raid par ronde | oui | 1 sur 8 | deux ponts, un seul raid dans la ronde 1 (95fb9a6) |
| D6 sans les 3 jetons | oui | 1 sur 8 | J3-34 (a) 2 |
| D7 premier pont au lieu du pont de plus de matière | **non** | 0 sur 8 | — |
| D8 raid avant desRonde | oui | 1 sur 8 | J3-34 (a) 2 |
| D9 autres actions pendant le raid | oui | 2 sur 8 | J3-34 (a) 1, 4 |
| D10 pontSauve sans les cœurs | oui | 1 sur 8 | pont sauvé et le cœur perdu (95fb9a6) |
| T1 champ 24 jusqu'à t_A + 359 | oui | 1 sur 8 | J3-34 (a) 5 |
| T2 colonne 13 du champ 39 à 0 | oui | 1 sur 8 | J3-34 (a) 5 |
| C1 chargeur sans raids | oui | 1 sur 15 | chargerLieu pose raids |
| C2 Lichen pas à Récolter | oui | 1 sur 15 | décision 130 (d) |

**12 sur 14 prises.** Les deux survivantes sont équivalentes sur sceneRaid, sondé à la main (non un essai) :

- **D3** : la Morsure de Carmin finit d'elle-même à t_A + 297 ou t_A + 357 (sondé sous D3 sur 4 parades × graines 1
  à 5) ; à t_A + 360 il n'y a plus rien à ôter.
- **D7** : les ponts de sceneRaid sont emboîtés ; le côté isolé du premier pont contient le second gisement, donc le
  premier pont est aussi celui de plus de matière.

Essais proposés à la contre-épreuve : une Morsure tenue au-delà de t_A + 360 (cible large) ; deux ponts disjoints de
matières différentes, le moins riche rencontré d'abord.

### 5.4 116 (a) : `nice -n 19 node tools/sondes/front-commun-r5.mjs --raids --json`, puis `--raids --inerte`

Scène à trois souches (pas L'étau), graines 1 à 10, 6 000 tics, avec et sans Front commun :

- joueur joué (2 min 1 s) : Front commun entré dans 10 graines sur 10, actif à 7 227 décisions sur 11 002 ; part du
  joueur au plus 0,944 ; actions sur une autre rivale 5 avec, 68 sans (Morsures 1 et 47) ; aucun raid (aucun pont du
  joueur ne sert de gisement à portée de Carmin) ;
- joueur inerte, la scène où sa part reste sous le seuil (1 min 19 s) : Front commun entré dans 3 graines sur 10 (2, 6,
  9), actif à 844 décisions sur 10 805 ; dans les 7 autres, part entre 0,189 et 0,68 sous un seuil de 0,533 ou 0,7 ;
  actions sur une autre rivale 42 avec, 44 sans (Morsures 34 et 36) : le combat entre rivales s'éprouve.

### 5.5 130 (b) : `nice -n 19 node tools/sondes/retenue-azur-r6.mjs --json`, puis `--colonie 2,5 --json`

Lieu de retenue-azur-r6 (pas L'étau), graines 1 à 10, 3 000 tics. Colonie de l'essai : 0 bascule, Azur vit (1 à 6
cellules). **Colonie pauvre** : bascules 3, 6, 1, 1, 1, 6, 3, 1, 1, 1 ; **Azur meurt aux graines 2 et 6** (6 bascules
chacune) : 2 graines sur 10 à 4 bascules ou plus, le seuil de 130 (b) est atteint.

Hystérésis mesurée dans une copie jetable de 30c1fe1 (arbre de 2d2d641) (`/home/user/r9-hyst`, supprimée ; Piller sous 0,5, Récolter
au-dessus de 0,6, rien entre les deux ; la sonde compte le cran voulu de même), non codée : colonie de l'essai, 0 bascule,
mais Azur meurt aux graines 7 et 10 ; colonie pauvre, bascules 5, 6, 1, 1, 1, 3, 1, 1, 1, 1 et Azur meurt aux graines 1, 2
et 6. **L'hystérésis ne corrige pas** : 2 graines à 4 bascules ou plus, 3 morts au lieu de 2.

### 5.6 Suites

- Suite complète avant les refontes (après 7f04bdc, outils non commis) : `nice -n 19 npm test -- --test-concurrency=2`,
  2 291 essais, 2 279 passent, 12 échouent : les six de la dette (450, 451, 570, 572, 573, 2124) et six nés du lot
  (972 et les fumées de mutations-e1 et mutations-r5 : motifs perdus ; trame-format et trame-j2 : codes neufs), corrigés
  par 8e19753 et 2d2d641 (écart 6). 26 min 59 s murales, processeur 55 min 1 s.
- Suite complète finale, à 95fb9a6 avec les registres de ce rapport : `nice -n 19 npm test -- --test-concurrency=2`,
  **2 293 essais, 2 287 passent, 6 échouent : les six de la dette seuls** (450, 451, 570, 572, 573, 2126 : coupe de tronc
  contournée, vraie boucle, exploration clairsemée, les deux famines du tiers lointain, trésor à deux nutriments). 25 min
  26 s murales, processeur 59 min 56 s. Rejoués seuls (`node --test --test-name-pattern=… tests/coupe.test.mjs
  tests/emergence.test.mjs tests/tresor.test.mjs`) : 6 sur 6 échouent, 42 s. `npm run verifier` : code 0 (227 fichiers,
  syntaxe correcte). `node tools/verif-j3.mjs --registre --cahier <cahier>` : ok, 114 critères ; `--taches` : ok, aucune
  violation (attente : la contre-épreuve de R9-1).

## 6. Au directeur

1. **J3-34 (b) non tenu** : la parade écrite sans soin sauve le pont sur 0 des 10 graines (parade-raid.md). La coupe
   étrangère 2 coupe toujours le pont, et « Pont sauvé » demande que chaque gisement servi reste relié à t_A + 420.
   *Propositions* : (a) relire « Pont sauvé » (par exemple, le joueur regagne le lien avant t_A + 420, ou la coupe 2 ne
   coupe que si Carmin tient le territoire du segment) ; (b) une scène où le joueur ne s'affame pas (le second chemin s'y
   résorbe avant t_A) ; (c) garder la règle et ouvrir `soin` à Carmin (décision 14 : la condition « moins de 8 sur 10 »
   est remplie). Le raid ne passe pas aux batteries.
2. **J3-23 (b)** : Carmin à 5,9 à 6,0 ms par décision avec le candidat raid (1,24 sans). *Choix à faire* : réécrire le
   calcul du candidat raid (le calculer une fois par passe des structures, ou une fois par pouls, au lieu de chaque
   décision ; ne chercher le côté isolé que des Ponts à portée) ou dater la dette au J4. Mesures du § 5.2.
3. **130 (b)** : Azur bascule 6 fois et meurt sur 2 graines sur 10 (colonie pauvre) ; l'hystérésis proposée (0,5 / 0,6),
   mesurée, ne corrige pas (§ 5.5). *Proposition* : garder la règle d'Azur, ou chercher la cause de la mort ailleurs que
   dans les bascules.
4. **J3-38 (c)** : déclarer `travail.contactTenue` et `travail.contactPression` (travailGarde, comme sK, décision 91 a),
   pour qu'un instantané pris au tic de décision restaure les mêmes octets du champ 34.
5. **J3-38, Troc proposé** : 6 graines sur 10 seulement en donnent un en 1 800 tics ; « 10 sur 10 » demande une scène
   qui en donne un à chaque graine, ou une règle de 6 sur 6 des graines qui en donnent.
6. **Valeur du raid** : la somme des estimateurs de ses parts perd contre les Appels d'étendue quand la Rancune est nulle
   (−9,8 contre 34,0) ; sans prise, Carmin ne raide pas.
7. **131 (c)** et **L'étau** : à mesurer au lot L7 (§ 3).
8. **Mutations survivantes** D3 et D7 (§ 5.3), équivalentes sur sceneRaid ; essais proposés à la contre-épreuve.

## 7. Registres

taches.md (ligne R9-1), criteres.json et criteres.md (J3-23, J3-34, J3-38, J3-39), budget.md (ligne R9 mesurée).
