# Contre-épreuve du lot P0 du jalon 3

Lot éprouvé : P0 (tâches P0-1, P0-3, P0-4), commits d312164, 09a7fe2, d2b3df4 et 39f4460 sur `j3`, plus 3df3ba0 et 2c1f037
sur `essais/p0-plafond` (décision 6). P0-2 (passe de conception, `essais/lampe-3`) n'est pas éprouvée ici. Agent : l'agent
des contre-épreuves, qui n'a écrit aucun commit du lot. Copie propre : `git worktree add --detach /tmp/contre-p0 39f4460`
(retirée à la fin) ; copies jetables des deux commits de la décision 6 dans le bloc-notes de l'agent. Rien n'a été changé
dans le code de `j3`. Toutes les durées sont **sous charge** (quatre cœurs partagés, d'autres agents sur la machine) ;
aucune ne vaut mesure de coût. Le 11/12/2026, de 08:52 à 09:45 UTC environ.

**Verdict : tenu.** Chaque critère que le lot dit atteint est reproduit ; la décision 6, que le lot dit non atteinte et
renvoie au directeur, est reproduite dans ses mesures (essai vu en échec, mutations, J2-38, empreintes, CI). Aucun défaut
bloquant ni majeur ; six mineurs (§ 4). Réserve : P0 n'est pas clos tant que le directeur n'a pas tranché la décision 6
(§ 5).

## 1. Ce qui est rejoué

| Point | Commande | Résultat de la contre-épreuve | Rapport de l'auteur | Verdict |
|---|---|---|---|---|
| `npm test` sur 39f4460 (J3-112, décision 3) | `cd /tmp/contre-p0 && nice -n 19 npm test` | **1 472 essais, 1 466 passent, 6 échouent**, 0 sauté, 0 todo, 0 annulé ; 775 s sous charge (charge 0,43 au départ). Les six : n° 322, 323, 410, 412, 413 (tests/emergence.test.mjs), 1414 (tests/tresor.test.mjs), les noms de la dette nommée | 1 472 / 1 466 / 6, mêmes numéros | tenu |
| `npm run verifier` | `nice -n 19 npm run verifier ; echo $?` | « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « vérification : 185 fichiers, syntaxe correcte » ; code 0 | idem | tenu |
| `npm run construire` (mesure de J3-112, absente du rapport) | `nice -n 19 npm run construire` | code 0 ; « site : 147 fichiers dans dist/web (… commit 39f4460) » ; « paquet : dist/plasmode-1.5.1 (2880 Ko) » | non lancé | tenu (rejoué ici) |
| CI du commit poussé 39f4460 | `gh api repos/…/actions/runs?head_sha=…`, puis `…/runs/48748580612/jobs` et `…/jobs/149858344405/logs` | run 48748580612 (`j3`) : 1 472 essais, 1 466 passent, 6 échouent, les six de la dette | non lu (limite déclarée) | tenu |
| CI au commit de départ b63cc08 | mêmes lectures sur 48734538977, 48734366717, 48734413082 | 6, 6 et **7** échecs ; le septième au run 48734413082 (tâche 149811216547) : n° 1234 « R2 : … quand aucun compilateur ne compile boucles (décision 60) », « 535 passes sans événement sur 590 allouent encore après la 300e (66688 octets en tout) », première passe non nulle 344 : 16 o | idem | tenu |
| Fréquence de R2 à la CI | les 87 runs « Vérification » créés du 10/12 19:07:48 au 11/12 07:13:20 (`gh api …/actions/runs?created=…`), journal de chaque tâche relu, lignes `not ok` et `# fail` comptées | **84** runs du 10/12 19:07 au 11/12 06:58 (81 à 6 échecs, 3 à 7), plus les 3 de b63cc08 : **4 runs sur 87** à 7 échecs, chaque fois un essai R2 différent (distancesSites à fcdbaab, reconnaitre à 7152843, boucle de l'Empreinte à 3938416, boucles à b63cc08), chacun à 6 au run jumeau du même commit ; tous les autres échecs relevés sont les six de la dette | 83 runs (80 + 3), 4 sur 86 | tenu sur le fond ; un run de moins compté (mineur 1) |
| R2 « (lier) », dix reprises seules | `nice -n 19 node --test --test-concurrency=1 --test-name-pattern='\(lier\)' tests/structures-moteur.test.mjs`, dix fois | **0 échec sur 10** (1 essai par reprise), 6 à 7 s, charge 0,87 à 1,11 au départ | 0 sur 10 | tenu |
| R2 « aucun compilateur », dix reprises seules | `nice -n 19 node --test --test-concurrency=1 --test-name-pattern='aucun compilateur' tests/structures-moteur.test.mjs tests/alloc-rares.test.mjs`, dix fois | **0 échec sur 10** (22 essais par reprise, 220 passés), 122 à 166 s par reprise, charge 1,05 à 1,49 au départ | 0 sur 10 (220 essais) | tenu |
| Reproduction de R2 | `node tools/repro-r2.mjs /tmp/contre-p0 <essai> <délai> <reprises>` | distancesSites à 100 ms : 2 reprises sur 2 allouent (264 passes sur 264 après la 300e, 80 et 208 o par passe dès la 301e) ; reconnaitre à 100 ms : 2 sur 2 (128 et 208 o) ; passe ordinaire (aucun) à 0 ms : 0 sur 2 (0 o) ; à 100 ms : 2 sur 2 (208 o) ; 130 s pour les 8 reprises, sous charge | 12 sur 12 à 100 ms ; passe ordinaire 0 sur 2 à 0 ms, 2 sur 2 à 100 ms | tenu (8 reprises, même sens que celles de l'auteur) |
| Cause probable de R2 (sonde `%GetOptimizationStatus`) | aucune commande donnée | la sonde n'est ni commise ni écrite en commande : non rejouée | liste de fonctions non optimisées | non vérifiable (mineur 4) |
| Décision 6 : essai vu en échec avant le code | copie de 3df3ba0 : `nice -n 19 node --test --test-name-pattern='décision 6 du J3' tests/plafond.test.mjs` | `not ok 1`, « la valeur de la table à l'acte I », actual [60, 0, 0], expected [15, 0, 0] | idem | tenu |
| Décision 6 : l'essai passe sur le code | même commande sur une copie de 2c1f037 | `ok 1` | idem | tenu |
| Décision 6 : essais refondus | copie de 2c1f037 : `nice -n 19 node --test --test-concurrency=1 tests/plafond.test.mjs tests/donnees-lieux.test.mjs tests/etat.test.mjs tests/coeur-repu.test.mjs tests/partie.test.mjs tests/tresor.test.mjs` | 56 essais, 55 passent ; le seul échec est l'essai de la dette « trésor : à deux nutriments … 05807ab » | — | tenu |
| Décision 6 : J2-38 et empreintes avant et après | `nice -n 19 node tools/plafond-empreintes.mjs /tmp/contre-p0 > avant.jsonl` et la même sur la copie de 2c1f037, en parallèle (186 s sous charge) ; `node tools/plafond-empreintes.mjs --comparer avant.jsonl apres.jsonl` | `{"parties":40,"gagneesDesDeuxCotes":40,"ticsEgaux":40,"empreintesSansPEgales":40,"points":2626,"pointsEmpreinteCompleteEgale":0}` ; tics de victoire relus dans mes deux relevés : Éveil 1450 1530 1380 1790 1790 1590 1550 1530 1530 1490, Détour 6290 × 10, Premier contact 4020 3240 2940 3060 3420 3120 3240 2940 4620 2940, La lampe 4520 4820 4500 4600 4580 5060 4530 4470 4870 4590 (ceux de controle-final-3.md) | idem, au chiffre près | tenu (relevé mesuré, pas recopié) |
| Décision 6 : la seule cause du changement d'empreinte est la clé | script à moi (bloc-notes, `emp.mjs`) : chaque lieu de l'acte I chargé à la graine 3, empreinte au tic 0 et au tic 1 200 sans commande, sur 39f4460 avec et sans la clé `plafondActeI` ôtée de `org.P`, et sur 2c1f037 | 39f4460 tel quel : 8 empreintes toutes différentes de 2c1f037 ; 39f4460 clé ôtée : les 8 empreintes **égales** à celles de 2c1f037 (eveil 1666666106/2058252012, detour 3710001310/3028345280, contact 2388787185/2556586528, lampe 2754628861/2716219997) | « org.P est haché clé par clé » | tenu |
| Décision 6 : `npm test` de la branche, à la CI | run 48742648751 (`essais/p0-plafond`, 2c1f037), journal relu | 1 473 essais, 1 453 passent, 20 échouent : la dette (dont 1415 pour le trésor) plus 70, 77, 675 à 678, 813, 814, 815, 817 (empreintes enregistrées), 685, 1115, 1122 (sauvegardes de version 1 et 2), 780 (modele.md) | 20 échecs, mêmes trois groupes | tenu |
| Décision 24 : présences et absences dans `TERMES` | la commande du § 5 de lexique-propose.md, étendue à Choisir, Refaire, Exprimer, Prendre | présents tous les termes du § 1 du fichier ; absents germe, maturité, les sept greffes, Acte II, Acte I, U, sel, vocation, site, Choisir, Refaire, Prendre ; tailles des familles 17, 14, 39, 10, 24 comme écrit ; la décision 49 du J2 dit bien « « U » et « Acte I » entrent au lexique » (cahier du J2, l. 346) | idem | tenu |
| `lexique.js` non touché ; aucun fichier de `src/` ni de `tests/` changé sur `j3` | `git diff --stat b63cc08 39f4460 -- src tests` | vide | idem | tenu |
| dette.md fidèle à ses sources | lecture du § 0.1 du cahier du J3 et de la décision 93 du cahier du J2 (l. 830 à 843) | chaque point de 91 (c), 92 (a, b, e), 89 (d, g, h), 90 (h), 91 (d), 93 (a, c, d), J2-02 a et les six essais est au registre avec décision, lot et date ; « 2 fois sur 12 runs » est bien le texte de 93 (d) | — | tenu |

## 2. Mutations

Appliquées une à une dans une copie jetable de 2c1f037 (script `muter.sh` du bloc-notes : remplacement d'une chaîne unique,
essais lancés, copie remise à l'état du commit). Les trois de l'auteur, puis trois à moi (un signe, un ordre, un oubli
d'état) et une quatrième (un oubli de refus).

| Mutation | Changement | Essais lancés | Essai qui échoue |
|---|---|---|---|
| témoin | aucun | tests/plafond.test.mjs | aucun (2 sur 2) |
| M1 (auteur) | `PLAFONDS[1]` = [60, 0, 0] | tests/plafond.test.mjs | « décision 6 du J3 : le plafond du trésor à l'acte I est PLAFONDS[1] = [15, 0, 0] … » |
| M2 (auteur) | `plafondCoeur` lit `PLAFONDS[2]` à l'acte I | idem | idem |
| M3 (auteur) | `plafondCoeur` rend 15 de sucre en dur à l'acte I | idem | idem |
| M4 (signe) | `PLAFONDS[acte < 3 ? acte : 3]` → `PLAFONDS[acte > 3 ? acte : 3]` | idem | idem |
| M5 (ordre) | à l'acte I, la table passe avant le plafond du cœur provisoire (`acte === 1 ? PLAFONDS[1][k] : <provisoire> ? …`) | tests/plafond.test.mjs seul : **passe** (2 sur 2) ; puis tests/lignes.test.mjs, coeurs.test.mjs, minimum.test.mjs, branchements.test.mjs (66 s) | « cœurs : un corps délié de 30 cellules sur un gisement reçoit un cœur provisoire au 180e tic, qui fond dans le corps qu'il rejoint » (tests/coeurs.test.mjs) |
| M6 (oubli d'état) | la ligne `plafondActeI: [15, …]` reste dans la table des paramètres (`org.P` la porte encore) | tests/plafond.test.mjs, tests/etat.test.mjs | « état déclaré : l'instantané garde coeurs[] … » (etat.test.mjs) et l'essai de la décision 6 |
| M7 (oubli de refus) | `chargerLieu` accepte en silence un lieu qui porte encore `plafondActeI` | tests/donnees-lieux.test.mjs | « lieux : le plafond de l'acte I est la règle de l'acte (PLAFONDS[1], 15 S) … un lieu qui porte encore plafondActeI est refusé (décision 6 du J3) » |

Chaque mutation fait échouer au moins un essai. M5 n'est pas vue par l'essai neuf de tests/plafond.test.mjs (il ne pose
aucun cœur provisoire), mais par l'essai des cœurs : la décision 6 ne demande la preuve que sur le plafond de la table,
qui est tenue.

Aucune mutation n'est possible sur le code de `j3` au sens du cahier : le lot n'y ajoute que des documents et deux outils
de diagnostic qu'aucun essai ne couvre (mineur 2).

## 3. Historique et diff

- **Essai avant code (`git log -p`)** : sur `essais/p0-plafond`, 3df3ba0 (parent b63cc08) n'ajoute que l'essai à
  tests/plafond.test.mjs, vu en échec ci-dessus ; 2c1f037 (parent 3df3ba0) ajoute le code. Sur `j3`, aucun essai ni
  aucun code de `src/` : d312164, d2b3df4 et 39f4460 sont des documents ; 09a7fe2 ajoute les deux outils.
- **Titres et lignes de fin** : les six commits ont un titre « v2 : … » et finissent par les deux lignes exigées ; aucun
  autre identifiant de modèle, aucun nom de personne ni d'appareil dans le diff (`git log -p … | grep`).
- **Diff lu ligne à ligne** (docs/v2/j3/taches.md, dette.md, lot-p0.md, lexique-propose.md, tools/repro-r2.mjs,
  tools/plafond-empreintes.mjs ; et les 16 fichiers de 3df3ba0 et 2c1f037) :
  - aucun essai affaibli, sauté ni retiré sur `j3` ; aucune donnée de lieu ni règle changée sur `j3` ;
  - sur la branche d'essai, les données des quatre lieux de l'acte I perdent `plafondActeI` et la règle de la notion
    `poussee` de notions.json passe de `plafondActeI` à `acte` : c'est la décision 6 elle-même, non portée sur `j3` ; le
    repli « puits éteint » (120) et les valeurs 60 et 120 du paramètre disparaissent avec lui, ce que l'auteur porte au
    directeur ;
  - les essais refondus citent chacun leur ancienne forme (tresor, donnees-lieux, etat, coeur-repu, lignes, partie) ; le
    seuil de J1-27 à 60 S reste jugé à 60, en posant la ligne de la table le temps de la partie ;
  - aucune lecture de l'état logique par l'écran : rien de `src/interface/` n'est touché ;
  - les relevés du rapport sont mesurés, pas recopiés : les tics de J2-38 et les comptes d'empreintes sortent à
    l'identique de mes propres passages des outils, les 14 échecs de la branche sortent du journal de la CI.

## 4. Défauts (aucun bloquant, aucun majeur)

1. **Mineur, relevé de la CI.** dette.md et lot-p0.md comptent 83 runs « Vérification » du 10/12 19:07 au 11/12 06:58
   (80 à 6 échecs) ; la liste de l'API en donne 84 (81 à 6 échecs, les mêmes 3 à 7), soit 4 runs sur **87** et non 86. La
   conclusion (R2 environ une fois sur vingt, jamais deux fois au même commit, un essai différent chaque fois) ne change
   pas. *Attendu* : le registre porte le compte de l'API, ou la liste des runs relevés.
2. **Mineur, deux outils sans essai.** tools/repro-r2.mjs et tools/plafond-empreintes.mjs (09a7fe2) sont du code sur `j3`
   qu'aucun essai ne couvre ; `npm run verifier` n'en vérifie que la syntaxe. Le lot l'écrit dans ses écarts. *Attendu* :
   K1 dit, quand il écrit `tools/verif-j3.mjs --taches`, si un outil de diagnostic hors du jeu tombe sous la règle « le
   commit qui ajoute ses tests précède celui qui ajoute son code » ; sinon un essai de fumée par outil.
3. **Mineur, registre.** La ligne de P0 dans taches.md porte « le commit du rapport lot-p0.md » au lieu du hash 39f4460 en
   « Dernier commit ». *Attendu* : le hash, que `verif-j3 --taches` lira.
4. **Mineur, cause de R2 non rejouable en partie.** La sonde `%GetOptimizationStatus` (fonctions non optimisées à la
   passe 600 sous délai) n'est ni commise ni écrite en commande. La reproduction par délai du compilateur se rejoue ; la
   liste des fonctions, non. *Attendu* : la commande de la sonde dans lot-p0.md § 2 (ou un mode de tools/repro-r2.mjs).
5. **Mineur, `npm run construire` non lancé.** La mesure de J3-112 nomme `npm test`, `npm run verifier` **et**
   `npm run construire` ; le rapport ne cite pas le troisième. Rejoué ici : code 0.
6. **Mineur, branche d'essai de la décision 6 (pour le jour où elle sera portée).** Les six fichiers d'essais refondus
   sont commis avec le code (2c1f037) et non avant lui ; un commentaire périmé reste dans tests/coeurs.test.mjs (l. 124,
   « plafondActeI, 15 S au jeu ») ; la règle de la notion `poussee` pointe désormais sur `acte`, ce qui change la donnée
   de notions.json lue par `verifierNotions`. *Attendu* : au portage sur `j3`, les essais refondus commis seuls et vus en
   échec avant le code, le commentaire corrigé, et la règle de la notion citée dans la décision du directeur.

## 5. Au directeur (rien de neuf, la contre-épreuve confirme)

- **Décision 6.** Ce que l'auteur mesure est vrai : `PLAFONDS[1]` = [15, 0, 0] ne change aucune partie (J2-38 40 sur 40,
  mêmes tics), et ôter la seule clé `plafondActeI` de `org.P` suffit à changer toutes les empreintes (mon script : clé
  ôtée sur 39f4460, empreintes égales à celles de 2c1f037 au tic 0 et au tic 1 200 des quatre lieux). Retirer le
  paramètre casse 10 essais d'empreintes enregistrées et la relecture des sauvegardes de version 1 et 2 (3 essais). Les
  trois voies (a), (b), (c) de lot-p0.md sont exactes ; le choix revient au directeur. P0 reste ouvert sur ce point.
- **Décision 24, R2, les six échecs de la dette** : les questions de lot-p0.md (« Au directeur », 2 à 4) tiennent telles
  qu'écrites ; rien à y ajouter.
