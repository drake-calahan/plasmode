# Contre-épreuve du lot R9 du J3 : le raid de Carmin (J3-34)

Agent des contre-épreuves, qui n'a écrit aucun commit du lot R9. Méthode du § 7.1 du cahier (partie 5 § 8.1) : les
essais rejoués, l'ordre essai/code relu dans `git log -p` et rejoué dans des copies jetables, les mutations du lot et la
mutation nommée par le cahier (« R9 : coupe 2 ôtée ») appliquées une à une, des mutations à moi (un signe, un ordre, des
oublis d'état, une borne), le diff lu ligne à ligne, la CI relue par `gh api`. Tout au conteneur (4 cœurs partagés,
charge relevée entre 3,5 et 10), sous `nice -n 19`, au plus deux processus lourds ; **tous les temps sont sous charge**.

Copies : `/tmp/contre-r9` (propre, f6d8b18, la tête de R9-1) et des copies jetables (`git worktree add --detach`) :
20adbf2 + essais de 394cd28 (ordre), 7f04bdc (refontes), f6d8b18 (mutations du lot, mutations à moi, hystérésis).

**Verdict : tenu.** Tout ce que le rapport (lot-r9.md, parade-raid.md) affirme est reproduit, y compris ce qu'il donne
pour non atteint : J3-34 (a) passe (8 essais) ; J3-34 (b) 0 sur 10 partout, `soin` ouvert à Carmin par la décision 14 ;
J3-23 (b) non tenu (Carmin en raid près de 6 ms, publié sans verdict, voie 4) ; J3-38 et J3-39 en cours. Les 14
mutations du lot : 12 prises dont D1 « coupe 2 ôtée » (nommée par le cahier) ; D3 et D7 survivent comme le rapport le
dit. Aucun défaut bloquant ni majeur ; huit mineurs (m1 à m8, § 5), dont quatre de mes mutations qui survivent alors
que le code est juste (vérifié à part, § 3.3).

## 1. Ordre essai/code (J3-111)

`git log --name-only 5f7f568..f6d8b18` : 20adbf2 (budget.md seul) ; 394cd28 (essais seuls : raid.test, aides/raid,
aides/trois-souches, lieux-acte2, rivales-instantane, rivales-matiere ; rien sous `src/` ni `tools/`) ; 7f04bdc (code
seul, sous `src/logique/`) ; 8e19753 (refontes trame-format et trame-j2, fumées d'outils-diagnostic) ; 2d2d641 (outils,
poussee.js, rivale.js, aides/raid, docs) ; 95fb9a6 (raid.test seul, contre D5 et D10) ; f6d8b18 (rapport et registres).

- **Essais vus échouer sans le code.** Copie à 20adbf2 avec les essais de 394cd28 :
  `nice -n 19 node --test --test-concurrency=2` sur les six fichiers : 18 essais, 5 échecs (raid.test,
  rivales-instantane, rivales-matiere ne se chargent pas faute de l'export `PLAN_RAID`/`sceneRaid` ; « raids au
  chargeur » et 130 (d) échouent). En y ajoutant le seul `src/logique/scenes.js` de 7f04bdc (pour que les fichiers se
  chargent) : 31 essais, 10 échecs, le relevé de lot-r9.md § 1.
- **Historique réécrit.** Les arbres sont égaux (`git rev-parse X^{tree}`) : e8fa05e = 7f04bdc, dcb52f4 = 95fb9a6,
  e233dd8 = 8e19753, 30c1fe1 = 2d2d641 ; la seule différence de cfbddd6 à 394cd28 est le montage de scenes.js.
- **Fumées.** Les trois fumées ajoutées par 8e19753 à outils-diagnostic échouent à 7f04bdc (3 sur 3).
- **Refontes après le code.** Les refontes de trame-format et trame-j2 (40, 41, genre 10) sont venues après 7f04bdc :
  à 7f04bdc leur ancienne forme échoue (3 sur 20) ; refondues, elles échouent sur 20adbf2 (3 sur 20) et passent à
  7f04bdc. L'auteur le déclare (lot-r9.md, écart 6) ; `verif-j3 --taches` ne le relève pas (m4).
- **95fb9a6** : essais ajoutés après le code contre D5 et D10, dits comme tels ; vus échouer sous elles par ma passe
  (§ 3.1 : D5 prise par l'essai 7, D10 par l'essai 8).

## 2. Critères portés

| Critère | Rejeu | Constat |
|---|---|---|
| J3-34 (a), 8 essais de `tests/raid.test.mjs` | suite complète et passes isolées | passent ; calendrier t_A, +180, +240, +300, +360, +420 tenu |
| J3-34 (b), table de parade | `node tools/parade-raid.mjs --table` (32 s) et `--litterale --table` (34 s) | les deux tables identiques à parade-raid.md, 0 sur 10 dans chaque case |
| J3-34 (b), témoins à moi | `temoin.mjs` (19 s) | sans raid (desRonde 99) le gisement reste relié au tic 1022, 10 sur 10 : la chute vient du raid ; parade écrite complète (second chemin + deux) 0 sur 10, t_A de 602 à 782 ; Cuirasse + deux 0 sur 10 |
| J3-23 (b), voie 4, sans verdict | `perf.mjs --rivales --raid --front`, trois fois (54, 54, 57 s) | voir le tableau ci-dessous ; reproduit |
| J3-38 (a) (b) | essais de rivales-matiere et rivales-instantane | passent |
| J3-38 (c) | `instantane-c.mjs`, sceneTroc, graine 1 | instantané pris à un tic ≡ 1 : 0 tic différent ; ≡ 2 : 9 tics sur 30 (champ 34, octet 142180) ; ≡ 5 : 6 tics (m6, antérieur au lot, déclaré) |
| J3-38 (d) | `tests/aides/trois-souches.mjs 6000 1 87 68 - raids` | raidsAnnonces 0 : la scène « raids ouverts » ne joue aucun raid (m7) |
| J3-39, contrats | essais du lot et `npm run verifier` | passent, code 0 |
| 116 (a), Front commun | `front-commun-r5.mjs --raids --json` (1 min 58 s) ; `--raids --inerte` (1 min 15 s) | entré 10 sur 10, actif 7227 décisions sur 11002, part max 0,944, actions sur l'autre 5 contre 68, Morsures 1 contre 47, 0 raid ; inerte : entré 3 sur 10 (graines 2, 6, 9), 844 sur 10805, 42 contre 44, 34 contre 36. Reproduit |
| 130 (b), Retenue d'Azur | `retenue-azur-r6.mjs --json` ; `--colonie 2,5` | 0 bascule, Azur vit (1 à 6 cellules) ; pauvre : bascules 3, 6, 1, 1, 1, 6, 3, 1, 1, 1, mort aux graines 2 et 6. Reproduit |
| 130 (b), hystérésis | réimplémentée à part dans une copie jetable (`voulu = sH<0.5?2:sH>0.6?1:0; if (voulu===0) return;`, la sonde suit) | par défaut : Azur meurt aux graines 7 et 10 ; pauvre : bascules 5, 6, 1, 1, 1, 3, 1, 1, 1, 1, morts aux graines 1, 2 et 6 : les chiffres du rapport |
| 130 (d) | essai de lieux-acte2 | passe ; C2 prise (§ 3.1) |

J3-23 (b), sous charge (charge 3,5 à 5,35), en ms :

| Relevé | Azur moy. / p99 / pire | Carmin moy. / p99 / pire | Deux au même tic, moy. / p99 |
|---|---|---|---|
| 1 | 1,277 / 1,363 / 1,470 | 5,856 / 6,038 / 6,317 | 7,293 / 7,584 |
| 2 | 1,293 / 1,373 / 1,441 | 5,815 / 6,099 / 6,435 | 7,264 / 7,569 |
| 3 | 1,310 / 1,632 / 1,980 | 5,970 / 6,935 / 9,259 | 7,435 / 8,494 |

`--front` seul : Carmin 1,232 / 1,313 / 1,429 ; deux au même tic 2,674. Le seuil (1 ms, p99 2 ms, 2 ms à deux) n'est
pas tenu ; le rapport le dit et ne porte pas de verdict.

## 3. Mutations

### 3.1 Celles du lot

`node tools/sondes/mutations-r9.mjs /tmp/contre-r9-mut --json` (12 min 1 s) : 12 sur 14 prises, code 1 (attendu, deux
survivantes déclarées). **D1 « coupe 2 ôtée », nommée par le cahier : prise** (1 échec sur 8). D5 prise par l'essai 7
(deux ponts), D10 par l'essai 8 (pont sauvé), D8, D9, T1, T2, C1, C2 prises. D3 (Morsure non retirée à t_A + 360) et D7
(le premier pont au lieu du plus riche) survivent, comme le rapport le dit.

### 3.2 Les miennes

`mutations-contre.mjs` sur une copie jetable de f6d8b18, une à la fois, contre `tests/raid.test.mjs` (5 min 41 s) :

| Id | Mutation | Résultat |
|---|---|---|
| S1 | signe : les pertes comptées sur les cellules restées au joueur | **survit** (0 sur 8) |
| O1 | ordre : `viderRaid` avant `pontSauve` et la publication de raidFini | **survit** |
| E1 | oubli d'état : les cœurs du joueur à t_A non notés (`R.coeurs` reste 0) | **survit** |
| E2 | oubli d'état : les gisements servis non notés (`R.nGisements` 0) | **survit** |
| B1 | borne : `enRaid` en `<` au lieu de `<=` | prise (essai 4) |

S1, O1, E1, E2 survivent aussi contre `tests/outils-diagnostic.test.mjs` (75 essais, 14 min 33 s) ; O1 et E2 contre
rivales-matiere, trame-format et trame-j2 (27 essais).

### 3.3 Sondes : le code est juste là où rien ne le garde

- `verdict.mjs` recalcule sauve et pertes à part (gisements servis à t_A, relation à un cœur non provisoire, cœurs
  perdus) : 30 sur 30 concordent avec raidFini (parades aucune, deux, secondChemin ; graines 1 à 10). Pertes : 7 sans
  parade, 10 à 11 avec deux. Les survivantes S1, O1, E1, E2 ne sont donc pas des fautes du code, mais rien ne lit le
  contenu de raidFini au-delà de « sauve » faux (m1).
- D3 (`sonde-d3-d7.mjs`) : sur 20 parties (sans parade et deux, graines 1 à 10), la dernière Morsure de Carmin vivante
  est à t_A + 296 ou + 356 ; aucune n'atteint t_A + 360, si bien que la levée n'est jamais exercée. Une Morsure reposée à
  la main à t_A + 350 vit au tic 961 (t_A + 359) et a disparu au tic 962 (t_A + 360) : le code est juste (m2).
- D7 : deux ponts, graines 1 à 3, le pont 1 (28 cellules) est à la fois le premier et le plus riche ; D7 est équivalente
  sur cette scène (m3).

## 4. Lecture du diff (5f7f568..f6d8b18)

- `carmin.js` (candidatRaid, lancerRaid, avancerRaid, pontSauve, enRaid, viderRaid, masquer et pertesDuMasque),
  `rivale.js` (raid dans calculerCandidats, enRaid dans decider, avancerRaid avant la décision, G.raid dans agir),
  `poussee.js` (quantiteRaid), `estimateurs.js` (estimerPousseeRaid), `trame.js`, `trame-format.js`, `troc.js`
  (colonnes 12 à 14), `corps.js` (etatJ2.raid, dernierRaidRonde) : conformes à la partie 2 § 2.8.
- `lieux/charger.js` : `raids` sort des champs en attente ; le Lichen à Récolter par défaut
  (`else if (r.souche === DONNEES_RIVALES.lichen.souche) org.retenue.fill(1);`) est la décision 130 (d).
- **Données d'un lieu** : aucune changée ; `DONNEES_RIVALES.raid` existait déjà à 5f7f568.
- **Règle neuve** : aucune hors décisions (101 a, 116 a, 130 b et d, 131 b et c, 14).
- **Écran** : rien sous `src/interface/` ; l'écran ne lit pas l'état logique.
- **Essais** : aucun sauté, affaibli, renommé ni retiré ; les refontes de trame-format et trame-j2 citent leur ancienne
  forme.
- **Relevés** : tous rejoués (§ 2) ; aucun inventé ni recopié. Deux libellés sont faux (m5) : l'en-tête de `sceneRaid`
  (scenes.js, l. 828 à 838) annonce un gisement de S du joueur « rayon 2, 2 000 S par case » et Carmin « 400 S par
  case », le code pose rayon 3 à 100 par case et 100 pour Carmin ; le « 504 → 241 » de l'écart 2 de lot-r9.md est celui
  de la variante secondChemin (`cellules.mjs` : base 359 / 359 / 186 aux tics 0, 200, 600 ; secondChemin
  504 / 504 / 241, couloir nord à 36 cellules au tic 600), non de la scène de base.

## 5. Défauts

Aucun bloquant, aucun majeur.

- **m1** (`tests/raid.test.mjs`) : le contenu de raidFini (sauve vrai, pertes) n'est gardé par aucun essai ; S1, O1,
  E1, E2 survivent, code juste (30 sur 30). Attendu : un essai qui compare sauve et pertes à un recalcul fait à part, et
  un cas où le joueur perd un cœur pendant le raid avec un pont encore relié.
- **m2** (`tests/raid.test.mjs`) : D3, la levée de la Morsure à t_A + 360 n'est jamais exercée. Attendu : un essai qui
  pose une Morsure de Carmin après t_A + 300 et la voit levée au tic t_A + 360.
- **m3** (`tests/raid.test.mjs`) : D7, l'essai 3 ne distingue pas le premier pont du plus riche. Attendu : une scène où
  le plus riche n'est pas le premier.
- **m4** (`tests/trame-format.test.mjs`, `tests/trame-j2.test.mjs`) : refontes venues après le code 7f04bdc, qui a
  laissé la suite rouge (trois essais de trame, plus deux fumées). Déclaré (écart 6). Attendu : l'exception du
  directeur, comme pour les précédents.
- **m5** (`src/logique/scenes.js`, `docs/v2/j3/lot-r9.md`) : en-tête de sceneRaid faux ; « 504 → 241 » attribué à la
  scène de base. Attendu : libellés conformes au code et à la variante mesurée.
- **m6** (`tests/rivales-instantane.test.mjs`, antérieur au lot, déclaré) : l'instantané pris à un tic ≢ 1 donne un
  champ 34 différent pendant 6 à 9 tics ; le commentaire de l'essai le sous-estime. Attendu : J3-38 (c) borné à un tic
  ≡ 1, ou le champ 34 rendu par l'instantané.
- **m7** (`tests/aides/trois-souches.mjs`) : J3-38 (d) « raids ouverts » ne joue aucun raid (raidsAnnonces 0). Attendu :
  une scène où un raid est annoncé, ou le libellé corrigé.
- **m8** (`docs/v2/j3/parade-raid.md`) : la table n'a pas de ligne « parade écrite complète » (§ 2.9, trois temps).
  Mesurée par moi : second chemin + deux, et Cuirasse + deux, 0 sur 10 chacune ; la conclusion de l'auteur tient.
  Attendu : la ligne ajoutée à la table.

## 6. Suites, vérificateur, CI, registres

- `nice -n 19 npm test -- --test-concurrency=2` : `# tests 2293`, `# pass 2287`, `# fail 6` ; les six de la dette
  seuls (450, 451, 570, 572, 573, 2126) ; aucun intermittent R2. 26 min 26 s murales, sous charge.
- `npm run verifier` : code 0, 227 fichiers.
- `node tools/verif-j3.mjs --registre --cahier` : ok, 114 critères (passe 21, a faire 57, en cours 34, echoue 2).
  `--taches` : ok, aucune violation ; attente R9-1 « aucune contre-épreuve inscrite », que ce document lève.
- CI, relue par `gh api repos/drake-calahan/plasmode/actions/runs/49432521028/jobs` puis
  `actions/jobs/152161011381/logs` (f6d8b18) : 2293 / 2287 / 6, les mêmes six ; run de 5f7f568 (job 152091540162) :
  2271 / 2265 / 6, la dette seule. Aucune poussée vers essais/** ni batteries/** pour ce lot.

## 7. Au directeur

- J3-34 (b) : 0 sur 10 partout, même la parade écrite complète ; par la décision 14, `soin` s'ouvre à Carmin.
- J3-23 (b) : Carmin en raid près de 6 ms par décision (sous charge) contre 1,2 ms sans raid ; à décider : budget du
  raid ou allègement de l'estimation.
- 130 (b) : l'hystérésis ne sauve pas Azur (morts aux graines 7 et 10 par défaut ; 1, 2, 6 en colonie pauvre).
- m4 : l'exception pour les refontes venues après 7f04bdc.
- Quatre essais proposés en tête du lot suivant : m1, m2, m3, et la ligne de m8.
