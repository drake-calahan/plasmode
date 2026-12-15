# Contre-épreuve du lot C3 (tâche C3-1)

Agent des contre-épreuves, qui n'a écrit aucun commit du lot C3. Tête éprouvée : 9ca9fb2 (branche j3), dans une copie
propre (`git worktree add --detach /tmp/contre-c3 9ca9fb2`) ; mutations et rejeux de l'ordre essai/code dans des copies
jetables (`git archive`, hors du dépôt). Toute durée est prise au conteneur, sous charge (4 cœurs partagés), sous
`nice -n 19`. Pièces lues : cahier du J3 § 0.12 à § 0.15 (décision 88 c), critères J3-08, J3-10, J3-11, J3-15, J3-18,
§ 3.5 (contrats des fichiers de la partie 1), La fièvre (partie 4, JSON et contrat du départ) ; lot-c3.md ; le diff
34ecc43..9ca9fb2, ligne à ligne.

**Verdict : tenu.** Les deux critères que l'auteur porte comme atteints (décision 88 c, J3-11) se reproduisent ; les
essais et les mesures de J3-08 et de J3-18 (3, 4) aussi ; aucun défaut bloquant ni majeur. Quatre mineurs (m1 à m4). Le
lot est partiel, comme il le déclare : J3-10 (a), J3-15 et J3-18 (2) ne sont pas faits, J3-08 attend le directeur.

## 1. Ce qui est reproduit

| Point | Commande | Constat |
|---|---|---|
| npm test | `nice -n 19 npm test` à 9ca9fb2 (783 s) | 1 861 essais, 1 855 passent, 6 échouent : n° 405, 406 (coupe de tronc contournée, vraie boucle), 519 (exploration clairsemée), 521, 522 (famines du tiers lointain), 1764 (« trésor : à deux nutriments … base de non-régression prise à 05807ab ») ; les six de la dette nommée, aucun intermittent R2. En CI, même tête, runs 49031600907 et 49031596988 (jobs 150816674783 et 150816662938, journaux lus par `gh api`) : chacun `# tests 1861`, `# pass 1855`, `# fail 6`, les mêmes six numéros |
| vérificateur | `nice -n 19 npm run verifier` | code 0, « vérification : 202 fichiers, syntaxe correcte » (de même en CI) |
| registres | `node tools/verif-j3.mjs --taches` ; `--registre --cahier <cahier du J3>` ; `--criteres-md` dans une copie | 0 violation, C3-1 attend sa contre-épreuve ; registre ok (114 critères : 8 passe, 14 en cours, 92 a faire) ; criteres.md se régénère à l'identique de criteres.json |
| Décision 88 (c) | essai « décision 88 (c) » de tests/battement-j3.test.mjs | passe : Tachycarde [29, 59], Bradycarde [119] sur 120, Fidèle [59], 2 % à 1e-12 ; `brulerTresorsGonfles` lit `org.P.periodePouls` et brûle aux tics ≡ periodePouls − 1 (coeur.js) |
| J3-08 (1, 2, 3 a, 4) | tests/battement-j3.test.mjs | passent ; (4) battements sous Arythmie en 600 tics, graines 1 à 5 : 11, 11, 10, 10, 12 (journal de npm test), comme au rapport |
| J3-08 (3 b, 3 c) | idem | passent sur le disque de **400** cellules (titres « écart au directeur ») ; (3 a) est sur 200 cellules, comme le cahier |
| Mesure (3 b), K = 2 | `nice -n 19 node tools/sondes/deux-coeurs-c3.mjs --coeurs=1 --nutriments=2 --cellules=200,400` | 200 cellules : écarts 198, 198, 196, 196, 197 tics (au-delà de 180) ; 400 cellules : 96, 96, 96, 96, 95 |
| Témoin K = 1 | `… --coeurs=1 --cellules=200,400` | 200 cellules : 146, 103, 145, 145, 145 ; 400 cellules : 54, 54, 54, 54, 53 |
| Mesure (3 c), deux cœurs | `… --cellules=200 --decalages=4,5,6,7` puis `--cellules=400` | 200 cellules, cœur 0 : 223 à 263 (décalage 4), 336 à 340 (5), 284 à 285 (6), 270 à 274 (7) ; 400 cellules, décalage 4 : 137 à 139 et 73 à 81 ; décalage 7 : jusqu'à 174 (graine 1, cœur 1) |
| J3-11 (1 à 5) | tests/depart-simule.test.mjs | 4 essais sur 4 |
| J3-11, ma propre vérification | script hors dépôt (lieu d'essai de tests/aides/lieu-depart.mjs, départ de 1 200 tics, journal de 5 commandes dont une Retenue et un Rappel, génome Bradycarde porté, graines 11 à 13) | empreinte et instantané JSON du chargement égaux à la partie jouée en direct au tic 1 200, puis au tic 1 800 ; `periodePouls` 120 (génome porté exprimé avant le départ) ; la jumelle d'une partie à départ ne rejoue pas le départ (`departsJoues` inchangé) et rend, 60 tics plus loin, l'empreinte de la partie |
| J3-11, coût | `nice -n 19 node tools/cout-depart.mjs --json` (charge 0,92 sur 4 cœurs à 22:13 UTC, après npm test) | chargement : médiane 0,159 s (0,150 à 0,184) ; direct : 0,394 s ; ratio 0,403 ; voie 2 : passe (≤ 0,5 s) ; garde-fou de la voie 3 (≤ 1,1) : passe ; même état. Graine 7 (charge 1,00) : 0,149 s, ratio 0,407, passe. Le rapport donne 0,147 s et 0,407 : reproduit à 8 % près, sous charge |
| J3-18 (3, 4) | essai « J3-18 (3, 4) » de tests/sauvegarde.test.mjs | passe (graines 1 à 3) |
| Mutation T4 de mutations-e1 | `node tools/sondes/mutations-e1.mjs <copie> --seules=T4` ; `--verifier` | prise : 1 échec sur 33 (« J3-40 (3) Trésor gonflé … ») ; motif trouvé une fois, code 0 |

## 2. Ordre essai puis code, rejoué

Chaque commit d'essai seul, extrait dans une copie jetable, son essai joué seul :

- 97430a7 : « décision 88 (c) » échoue (« Tachycarde : deux brûlures en 60 tics ») ; code à 9026994.
- 7939aa4 : (3 b) échoue (« K = 2 ») ; fumée de deux-coeurs-c3 en échec (script absent) ; code à 7600540.
- db8540e : depart-simule, 3 échecs sur 4 (« lieu : departSimule n'est pas joué avant le lot C3 (partie 1, J3-11) : le
  lieu ne se charge pas sans sa règle » deux fois ; « Missing expected exception: une commande au tic 120 d'un départ de
  120 tics … ») ;
  sauvegarde.test.mjs en échec (module depart.js absent) ; code à 9479479.
- 298480b : fumée de cout-depart en échec ; outil à 7aec91b.
- 67344dd (tri par `trier`) suit l'échec de l'essai existant « tri déterministe » de tests/etat.test.mjs, vu au npm test
  de 0754ecf selon le rapport ; l'essai passe à 9ca9fb2 (n° 549 du journal).

Les points 1, 2, 3 (a) et 4 de J3-08 passaient avant tout code du lot (gardes de C1, C2, E1) : l'auteur le dit (lot-c3.md
§ 4, point 2). L'essai L1 de tests/lieux-acte2.test.mjs est refondu avec l'ancienne forme citée en commentaire ; son
assertion (refus de tics 1 201) est la même : pas d'affaiblissement.

## 3. Mutations (copie jetable de 9ca9fb2, une à la fois, essais nommés)

| Mutation | Genre | Essais | Résultat |
|---|---|---|---|
| X1 : un journal au tic `tics` accepté (`e.tic >= s.tics` devient `>`) | signe | depart-simule, lieux-acte2 | prise, 1 sur 11 (J3-11 (4)) |
| X7 : la brûlure rend 2 % au trésor (`-=` devient `+=`) | signe | battement-j3 | prise, 1 sur 7 (88 c) |
| X2 : le tic du départ joué avant les commandes de ce tic | ordre | depart-simule | prise, 1 sur 4 (J3-11 (1, 2, 3)) |
| X3 : l'état porté posé après le départ (forme d'avant C3 dans creerPartie) | ordre | depart-simule | prise, 1 sur 4 |
| X11 : le départ joué avant `installerLieu` | ordre | depart-simule | prise (le fichier échoue) |
| X12 : la période d'Arythmie tirée avant l'incrément du rang (pouls.js) | ordre | battement-j3 | prise, 1 sur 7 (J3-08 (1)) |
| X6 : la brûlure ignore le pouls de l'organisme (période 60 fixe) | oubli d'état | battement-j3 | prise, 1 sur 7 (88 c) |
| X4 : la restauration rejoue le départ | oubli | sauvegarde | prise, 1 sur 29 (J3-18 (3, 4)) |
| X9 : les commandes du départ données à l'organisme 2 | oubli | depart-simule | prise, 1 sur 4 |
| X10 : le départ ne pose pas les héritages | oubli d'état | depart-simule | prise, 1 sur 4 |
| X5 : la jumelle rejoue le départ | oubli | jumelle, fantome, apercus-cartes | **survit**, 0 sur 34 (m2) |
| X8 : la scène à deux nutriments ne pose pas le gisement de P | oubli | battement-j3 | **survit**, 0 sur 7 (m1) |

Le cahier ne nomme aucune mutation pour J3-08, J3-11 et J3-18 ; celles de J3-10 (a) attendent son essai, non écrit.

## 4. Défauts

Aucun bloquant, aucun majeur.

- **m1 (mineur, tests/battement-j3.test.mjs)** : la variante (b) « à K = 2 avec P » ne juge rien du P. Sans le gisement
  de P de la scène (X8), les 7 essais passent. Attendu : un essai qui lie le P, par exemple la matière de P exacte et un
  P du corps qui ne s'épuise pas sur la partie, ou le gisement de P vérifié dans la scène.
- **m2 (mineur, src/jeu/partie.js, creerJumelle)** : « la jumelle ne rejoue pas le départ » est écrit (lot-c3.md § 1.3,
  modele.md § 3.19, commit 9479479) sans essai : X5 survit. Ma vérification montre que le code le tient (graines 11 à 13).
  Attendu : un essai qui crée la jumelle d'une partie à départ, `departsJoues` inchangé et l'empreinte de la partie
  rendue après copierDans et quelques tics.
- **m3 (mineur, src/logique/depart.js)** : `verifierDepartSimule` dit « commande { type, ... } attendue » mais accepte
  `{}` ; un lieu dont le journal porte `{ tic: 10, commande: {} }` passe verifierLieu et se charge sans erreur. Le jeu en
  direct n'est pas plus strict (verifierJournal ne lit pas le type), le point 3 tient donc ; seul le message ment.
  Attendu : `type` exigé (chaîne), ou le message ramené à ce qui est vérifié.
- **m4 (mineur, relevé)** : à K = 2 sur 200 cellules, le commit 7939aa4, le commentaire de l'essai et criteres.json
  (J3-08) disent « 195 à 198 tics » ; lot-c3.md dit « 196 à 198 », et la sonde rend 196 à 198 (graines 1 à 5). Le 195
  ne se reproduit pas. Attendu : un seul chiffre, celui de la sonde.

## 5. Au directeur (rien de neuf, les points de l'auteur, mesurés de nouveau)

1. **J3-08 (3 b, 3 c), scène du test du § 4** : sur le disque de 200 cellules du cahier, la borne de 180 tics ne tient
   ni à K = 2 (196 à 198) ni à deux cœurs (cœur 0, 223 à 340 selon le décalage) ; sur 400 cellules, elle tient (95 à
   96 ; 137 à 139 et 73 à 81 au décalage 4, et jusqu'à 174 au décalage 7, soit 6 tics de marge). Les essais jouent 400
   cellules et le disent dans leur titre ; le registre garde J3-08 « en cours ». La proposition de l'auteur (400
   cellules, borne gardée) se reproduit ; la marge étroite au décalage 7 plaide pour fixer aussi le décalage (4) dans la
   lettre du critère.
2. **J3-11, contrat avec L4** : après chargement, `monde.tic` vaut `departSimule.tics` et la règle du lieu joue pendant
   le départ. La partie 4 écrit pour La fièvre « victoire au tic 7 200 … depuis le tic 0 de la partie » et « les rondes
   se comptent depuis la fin du départ » : l'objectif et la fin du lieu (7 200, 7 210) devront se lire en tics de partie
   (monde.tic − departSimule.tics), ou le directeur dit que la fin compte depuis le tic 0 du monde. À trancher avant L4.
3. **Distance de la colonie** : le lieu d'essai a dû rapprocher la colonie de 22 à 12 cellules du départ pour qu'un
   départ de 300 tics plus 1 200 tics de partie l'entame (db8540e). La fièvre la pose à 22 cellules avec un départ de
   1 200 tics (partie 4, Choix, repli 1 : 18 ou 26) ; ce n'est pas la même géométrie, mais L4 devra le mesurer tôt.
4. J3-10 (a), J3-15 et J3-18 (2) restent à confier, comme l'auteur le demande.

## 6. Heures-cœur

Aucune poussée vers essais/** ni batteries/** : 0 heure-cœur au plafond. Travail local au conteneur, sous charge, non
compté : une suite complète (783 s réel, 3 processus de `node --test`), environ 0,2 heure-cœur de mutations et de rejeux,
sondes et coût (environ 0,1), soit environ 0,95 heure-cœur estimée des durées × processus.
