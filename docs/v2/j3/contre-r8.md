# Contre-épreuve du lot R8 du J3 : Fusionner (J3-30, décision 131 d)

Agent des contre-épreuves, qui n'a écrit aucun commit du lot R8. Méthode du § 7.1 du cahier (partie 5 § 8.1) : les
essais rejoués, l'ordre essai/code relu dans `git log -p` et rejoué dans une copie jetable, les mutations du lot et la
mutation nommée par la partie 2 § 6.1 appliquées une à une, des mutations à moi (un signe, un ordre, des oublis d'état),
le diff lu ligne à ligne, la CI relue par `gh api`. Tout au conteneur (4 cœurs partagés), sous `nice -n 19`, au plus
deux processus lourds ; **tous les temps sont sous charge**.

Copies : `/tmp/contre-r8` (propre, 97585b1, la tête de R8-1), et des copies jetables (`git worktree add --detach`) à
14c594b (essais seuls), 9cddf5b (essai seul de 131 d), 8288c6a (code, sans l'essai f16b487) et 97585b1 (mutations).

**Verdict : tenu.** J3-30 passe, 5 points sur 5, reproduit ; 131 (d) reproduit ; les 20 mutations du lot sont prises,
dont F1 « contactAmi non remis à 0 par une Morsure » (nommée par le cahier) ; aucun défaut bloquant ni majeur. Quatre
mineurs (m1 à m4, § 5) : des mutations à moi survivent sur des chemins que les essais ne visitent pas ; le code y est
juste (ma sonde, § 3.3), mais rien ne le garde.

## 1. Ordre essai/code (J3-111)

`git log --stat 7e9828e..97585b1` : 8d2fbb7 (budget.md seul) ; 9cddf5b (`tests/tribut-pacte.test.mjs` seul) ; 14c594b
(sept fichiers sous `tests/`, rien sous `src/` ni `tools/`) ; 8288c6a (code, `tools/sondes/mutations-r8.mjs`, docs ;
aucun fichier d'essai) ; f16b487 (`tests/fusion.test.mjs` seul, essai après le code, dit comme tel) ; 97585b1 (rapport
et registres).

- **Essais vus échouer sans le code.** Copie à 14c594b (`src/logique/fusion.js` et `tools/sondes/mutations-r8.mjs`
  absents) :

  ```
  nice -n 19 node --test --test-concurrency=2 tests/fusion.test.mjs tests/trame-format.test.mjs tests/trame-j2.test.mjs \
    tests/commandes.test.mjs tests/trame-rivales.test.mjs tests/arene-acte2.test.mjs tests/outils-diagnostic.test.mjs \
    tests/tribut-pacte.test.mjs
  ```

  `# tests 133`, `# pass 126`, `# fail 7` (3 min 2 s murales). Les 7 : `tests/fusion.test.mjs`
  (`ERR_MODULE_NOT_FOUND … src/logique/fusion.js`), A1 (8), « refus : chaque raison porte son code du § 3.6 », la fumée
  de mutations-r8, « trame-format : codes des événements », « trame-j2 : codes neufs », « décision 116 (d) … colonnes
  tenues par R6 ». C'est le relevé du rapport (lot-r8.md § 1.2).
- **131 (d) seul.** Copie à 9cddf5b : `node --test --test-name-pattern="131 d" tests/tribut-pacte.test.mjs` passe
  (1 sur 1) sur le code d'avant ; la mutation E1 de contre-r7.md posée à la main dans `contact.js`
  (`pd[id] |= p; un |= pd[id];`) le fait échouer : « rupture : pertes de la paire après la fin du Pacte 0 (1132 tics de
  contact) ». La règle était juste, l'essai la garde désormais.
- **f16b487.** `mutations-r8.mjs … --seules=F15` sur la copie à 8288c6a : « 0 échec(s) sur 9 — SURVIT » ; sur 97585b1 :
  prise, 1 sur 10. Le rapport le dit ainsi.
- `node tools/verif-j3.mjs --taches` (97585b1) : `"ok": true`, aucune violation ; attentes P0-2 et R8-1 (« aucune
  contre-épreuve inscrite »), que ce registre lève.

## 2. Critères portés

| Point | Reproduit | Preuve (mes commandes) |
|---|---|---|
| J3-30 (1) cinq cas « fusion impossible » (26), « fusion déjà faite » (27), ordre des refus | oui | suite complète et `tests/fusion.test.mjs` ; F5 à F9 prises ; à moi, O2 prise |
| J3-30 (2) contactAmi avance, retombe à 0 sur une Morsure de l'un ou de l'autre | oui | F1 (nommée), F2, F3, F4 prises ; à moi, E3 prise |
| J3-30 (3) cellules, trésor au-delà du plafond, cœur ou tissu à 4 cœurs, greffe offerte, n = 0 sans organismeMort | oui | F9 à F12, F14, F15 prises |
| J3-30 (4) matière exacte, Échanges de somme nulle | oui | F11, F13 prises ; à moi, S1 et O1 prises ; ma sonde (§ 3.3) |
| J3-30 (5) refusée à 299 tics, acceptée à 300, dans les deux sens | oui | F4, F8 prises |
| Décision 131 (d) : essai seul, vu échouer sous E1 | oui | § 1 ; E1 prise aussi dans mutations-r8 (1 sur 13) |
| J3-42 (4) rejoué par la vraie Fusion (97 h) ; J3-42 reste en cours | oui | F12 prise par « J3-30 (3) suite » ; criteres.json : J3-42 « en cours » |
| Notion fusionner à l'arène (90 e) | oui | A1 prise (1 sur 9) |

Seuil 5 sur 5 tenu.

## 3. Mutations

### 3.1 Celles du lot et celle du cahier

`nice -n 19 node /tmp/contre-r8/tools/sondes/mutations-r8.mjs /tmp/r8-mut` (copie jetable de 97585b1 ; le script refuse
d'être lancé depuis la copie qu'il mute, code 2, il est donc lancé depuis la copie propre) : code 0, **20 sur 20
prises**, 1 min 46 s murales. F1 « contactAmi non remis à 0 par une Morsure (partie 2 § 6.1) », la mutation que le cahier
nomme pour R8 : prise, 1 échec sur 10 (J3-30 (2)). Les autres : F2, F3, F5, F6, F7, F10, F13, F14, F15, T1, T3 (1 échec
chacune), F4, F8, F9, F11, F12 (2), T2 (1 sur 14), A1 (1 sur 9), E1 (1 sur 13). `git status` de la copie : propre après
la passe. Les 25 scripts `tools/sondes/mutations-*.mjs . --verifier --json` : code 0 chacun.

### 3.2 Les miennes

Script du scratchpad (`mutations-contre.mjs`), une mutation à la fois sur la copie de 97585b1, `node --test
tests/fusion.test.mjs`, fichier rendu après chaque passe (27 s murales en tout) :

| Id | Genre | Mutation | Résultat |
|---|---|---|---|
| S1 | signe | Échanges inversés (+ à la rivale, − au joueur) | prise, 1 sur 10 (J3-30 (4)) |
| S2 | signe | l'écart des paramètres soustrait de `mtEcart` au lieu d'ajouté | **survit**, 0 sur 10 (m3) |
| O1 | ordre | la matière passée (`passe`) lue après le transfert du trésor | prise, 1 sur 10 (J3-30 (4)) |
| O2 | ordre | les conditions avant le contact (« fusion impossible » avant « pas de contact ») | prise, 1 sur 10 (J3-30 (1) suite) |
| E1 | oubli d'état | `pos` des cellules reçues non tenu | **survit**, 0 sur 10 (m1) |
| E2 | oubli d'état | la liste des cœurs de la rivale gardée (`coeurs.length = 0` ôté) | **survit**, 0 sur 10 (m4) |
| E3 | oubli d'état | `noterMorsure` ôté de `mordre` | prise, 3 sur 10 (J3-30 (1), (2), (5)) |
| E4 | oubli d'état | le reste d'une Poussée de la rivale non versé au joueur | **survit**, 0 sur 10 (m2) |

### 3.3 Les survivantes ne sont pas équivalentes ; le code est juste

Sonde du scratchpad (`sonde-fusion.mjs`, écrite à part du code du lot), sur la scène de J3-30 : A, le témoin ; B, la
rivale avec composition [1,8 ; 0,1], capacités [0,25 ; 0,15] et [0,07 ; 0,03] (le joueur garde [1,5 ; 0], [0,2 ; 0,2],
[0,05 ; 0,05]) ; C, une Poussée de la rivale en cours (reste 10 S, fin à +30 tics). Mesures : écart relatif de la
matière à la fusion et au pire sur 120 tics ; matière du joueur moins (la sienne + celle de la rivale) ; S reçu au
cœur du joueur ; cœurs restés à la rivale ; cohérence `liste`/`pos` du joueur, après la fusion et après le retrait
d'une cellule reçue.

| Code | A | B | C |
|---|---|---|---|
| 97585b1 | écart 0 ; 6e-15 sur 120 tics ; 30 S reçus ; liste juste | écart 8e-16 ; 7e-15 ; liste juste | écart 0 ; **40 S reçus** (30 + 10) ; liste juste |
| sous S2 | identique | **écart 3,2 %**, le joueur porte 19,11 de trop | identique |
| sous E1 | **liste fausse**, retrait **fausse** | idem | idem |
| sous E2 | **1 cœur reste à la rivale** | idem | idem |
| sous E4 | identique | identique | **30 S reçus**, le joueur porte 10 de moins que la matière passée |

Une seconde sonde (`sonde-instantane.mjs`) : après une fusion, l'instantané (JSON) restauré dans un autre monde donne
la même empreinte, `fusionFaite` 1, `fusionnee` true ; les deux mondes gardent la même empreinte sur 120 tics ; une
seconde fusion du monde restauré est refusée « fusion déjà faite ».

## 4. Lecture du diff

- **Code** (`git show 8288c6a`). `fusion.js` suit le § 3.6 point par point ; les lectures qui n'y sont pas écrites sont
  toutes portées au directeur (lot-r8.md § 4, 1 à 14) : « toucher », Morsure du pouls, garde de 300 tics, Σ m, ordre des
  refus, cœur qui traite, cœur non provisoire, cellules révélées, `fusionnee` booléen, ligne du champ 23, encodage de
  l'événement 47, pouls de 60 tics, rivale close. Le versement du reste d'une Poussée de la rivale au joueur est décrit
  (lot-r8.md § 1.5) sans numéro de Choix ; il découle de « son trésor » (poussee.js compte `reste` dans les trésors de
  l'invariant). Les Morsures des rivales passent par `mordre` (commandes.js, `cMordre` de rivales/rivale.js) : `noterMorsure`
  les voit dans les deux sens. `sansMorsure` = 5 × 60 = 300, le nombre du cahier. Aucune règle neuve hors de ces Choix.
- **Données.** Aucun fichier de lieu ni `rivales/donnees.js` touché (`fusion: { contactAmi: 5, cellules: 3 }` y était
  depuis R1).
- **Écran.** Aucun fichier sous `src/interface/` ni `src/jeu/` touché ; la trame écrit le champ 23 bit 4, le champ 39
  colonne 15 et l'événement 47 depuis l'état logique.
- **Essais refondus** (14c594b). Chacun cite sa forme d'avant : commandes (table close sur 28), trame-format (table
  close sur 46 ; `NOMS_EVENEMENTS` avec `null` en 47), trame-j2 (53 événements, 30 raisons), trame-rivales (colonnes
  12 à 15 à 0 ; la colonne 15 est désormais égale à `contactAmi`, 0 sur cette scène : rien n'est affaibli), arene-acte2
  A1 (8) (l'exemple `fusionner` devient `relais`, et deux lignes neuves pour `fusionner`). Aucun essai sauté, retiré ni
  renommé.
- **Relevés.** Les chiffres que j'ai rejoués concordent avec lot-r8.md (133/7, 2 271/6, 20 sur 20, F15 survivante à
  8288c6a). La première suite complète d'avant les commits (2 270 essais) n'est pas vérifiable : elle précède les commits.

## 5. Défauts

Aucun bloquant, aucun majeur. Quatre mineurs, tous des trous d'essai sur un code juste :

- **m1** (`tests/fusion.test.mjs`) : aucun essai ne tient `liste`/`pos` du joueur après la fusion ; E1 (pos des
  cellules reçues non tenu) survit, et ma sonde montre qu'elle corrompt la liste au premier retrait d'une cellule reçue.
  Attendu : un essai qui vérifie `pos[liste[a]] === a` pour tout le joueur après la fusion, puis retire une cellule
  reçue et revérifie.
- **m2** (`tests/fusion.test.mjs`) : aucun essai ne fait fusionner une rivale dont une Poussée est en cours ; E4 survit
  (sous E4, le joueur reçoit 30 S au lieu de 40 et sa matière est en deçà de la ligne Échanges de 10). Les rivales
  poussent (`cPousser`, rivales/rivale.js) : le cas se joue. Attendu : une Poussée fabriquée de la rivale au tic de la
  fusion, le reste au cœur du joueur, la ligne de la Poussée remise à vide, J3-30 (4) tenu.
- **m3** (`tests/fusion.test.mjs`) : la branche `mtEcart` (paramètres différents entre les deux organismes) n'est jamais
  visitée ; sur la scène de J3-30 les deux ont les mêmes composition et capacités ; S2 survit (3,2 % d'écart de matière
  sous S2, dans ma sonde). Attendu : J3-30 (4) rejoué avec une rivale aux paramètres différents.
- **m4** (`tests/fusion.test.mjs`) : aucun essai ne vérifie que la rivale fusionnée n'a plus de cœur ; E2 survit (un
  cœur reste dans `etat.coeurs` de la rivale ; aucun effet sur la matière ni les cellules en 120 tics dans ma sonde).
  Attendu : `lichen.etat.coeurs.length === 0` dans J3-30 (3).

Ces essais viendraient en tête de R9 (qui rejoue R4 à R8), vus échouer sous E1, E4, S2 et E2.

## 6. Suites, vérificateur, CI, registres

- `nice -n 19 npm test -- --test-concurrency=2` (copie propre, 97585b1) : `# tests 2271`, `# pass 2265`, `# fail 6` ;
  21 min 39 s murales, processeur 49 min 41 s + 2 min 9 s système. Les six : 450, 451 (coupe de tronc contournée, vraie
  boucle), 570 (exploration clairsemée), 572, 573 (les deux famines du tiers lointain), 2104 (trésor à deux nutriments,
  base prise à 05807ab). Aucun échec d'allocation de R2.
- Les six rejoués seuls (la commande de lot-r8.md § 5.2) : 6 sur 6 échouent, 45 s.
- `nice -n 19 npm run verifier` : code 0, « vérification : 226 fichiers, syntaxe correcte ».
- CI de 97585b1 : run 49406308243 (événement push, job 152069340126) et run 49406314016 (événement pull_request, job
  152069323088), lus par `gh api …/actions/jobs/<id>/logs` : chacun `# tests 2271`, `# pass 2265`, `# fail 6`, les
  mêmes six (450, 451, 570, 572, 573, 2104) ; conclusion « failure » du fait de la dette seule.
- `node tools/verif-j3.mjs --registre --cahier <cahier du J3>` : `"ok":true`, 114 critères (passe 21, à faire 59, en
  cours 33, échoue 1). `--criteres-md` ne change rien (aucun diff). `--taches` : voir § 1.

## 7. Au directeur (inchangé du rapport, rien de neuf tranché ici)

1. Les Choix de lot-r8.md § 4 (en particulier 3, 5, 7, 9).
2. « Une fusion par acte » d'un lieu de l'acte II à l'autre : le bloc de campagne ne porte pas `fusionFaite`.
3. J3-42 reste « en cours » jusqu'au rejeu par L3.
4. Les mineurs m1 à m4 (§ 5) : proposition, quatre essais en tête de R9, vus échouer sous E1, E4, S2 et E2.
