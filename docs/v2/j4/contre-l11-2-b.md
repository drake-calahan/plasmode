# Seconde contre-épreuve de la tâche L11-2 (lot L11, étape 2 : Le noir en données et lancé seul)

Agent des contre-épreuves, qui n'a écrit aucun commit de la tâche L11-2 (cahier du J4, § 8 règle 3), après les
corrections de la tâche à la suite de la première contre-épreuve (docs/v2/j4/contre-l11-2.md, commit a56e869, **non
tenu**) ; une tâche corrigée est contre-éprouvée de nouveau avant la tâche suivante (décision 70 f du J3). Copie propre :
`git worktree add --detach /tmp/contre-l11-2-b b6fcfa3` (tête de `j4` à l'ouverture, vérifiée par `git ls-remote origin
j4` : `b6fcfa39…  refs/heads/j4`). L'essai d'abord, les mutations et les fusions d'essai dans une deuxième copie
(`/tmp/contre-l11-2-b-fusion`, à 2760ba1 puis à b6fcfa3, rendue propre après chaque mutation par `git checkout`, `git
status --short` vide) ; la forme d'avant de l'adresse dans une troisième (`/tmp/contre-l11-2-b-avant`, à aa4c9c0) ;
toutes retirées à la fin. Tous les temps sont pris **sous charge** (4 cœurs partagés avec la file de `j3` ; charge d'une
minute relevée de 8,8 à 13,6 par `uptime`), sous `nice -n 19`, au plus deux processus lourds à la fois. Cadence de la
décision 53 : au conteneur, les seuls essais touchés et nommés ; la suite complète lue dans la CI de la poussée (§ 5).

**Verdict : tenu.** Chaque correction faite est reproduite : D1 par la voie 1 de la première contre-épreuve (page.js
passe de `10 4` à `5 2` lignes depuis d2dfbb4, cinq renvois d'une ligne vers campagne-actes34.js, et la fusion d'essai de
`j3` n'y montre plus de conflit), m1 à m4 par quatre essais neufs que leurs mutations (X5, X7, X8, X13) font échouer.
L'essai précède le code (à 2760ba1 : 14 essais, 13 passent, 1 échoue, `adresseActes34 is not a function`) ; huit
mutations de la correction de D1 (Y1 à Y8) sont toutes prises. Les trois refus (D2, m5, m6) sont justifiés : chacun
attend une décision du directeur (E6, E5, E1 et E2) qu'aucune section du cahier venue après le § 0.5 ne prend (le § 0.6
porte 52 et 53, le § 0.7 porte 54) ; leurs constats se reproduisent tels quels. Il ne reste aucun défaut bloquant ni
majeur. Restent au directeur, sans être des défauts de la tâche : E7 (inscrire les cinq renvois de page.js au § 3.5.4),
E6, E5, E1 et E2 ; et un mineur neuf (n1 : le message de refus de l'adresse ne nomme plus le Noir).

## 1. Ordre essai puis code (git log -p)

| Commit | Fichiers | Constat |
|---|---|---|
| 2760ba1 | tests/j4-lieu-seul.test.mjs (+66), tests/j4-objectifs.test.mjs (+34), seuls | essai d'abord. Rejoué à ce commit : `nice -n 19 node --test tests/j4-lieu-seul.test.mjs tests/j4-objectifs.test.mjs` donne `# tests 14`, `# pass 13`, `# fail 1` : `not ok 6 - J4-17 : les renvois de page.js vers campagne-actes34.js (adresseActes34, nomDuRang, partieDeSeance)`, `error: 'adresseActes34 is not a function'` (30 s sous charge). Les quatre essais de m1 à m4 passent à ce commit : ce sont des essais de non-régression sur un code déjà juste, qui mordent sous leur mutation (§ 2). Aucun essai existant n'est changé (le diff n'a que des lignes ajoutées, en fin de fichier) |
| 9c46c12 | src/jeu/page.js (+5 −2 depuis d2dfbb4 ; +7 −10 sur ce commit), src/jeu/campagne-actes34.js (+29 −1) | le code ; aucun fichier de tests/ |
| ac8818c, b6fcfa3 | docs/v2/j4/ seuls | rapport (§ 8 de lot-l11-2.md) et ligne du registre |

Les quatre messages finissent par les deux lignes d'attribution demandées (comptées : 2 sur 2 dans chacun). La suite est
linéaire (`git log --format='%h %P' a56e869..b6fcfa3` : chaque commit a un seul parent, le précédent). `git diff
--name-only aa4c9c0 b6fcfa3` ne nomme que ces sept fichiers : aucun autre fichier chaud n'est touché par les corrections.

## 2. Défaut par défaut

| Défaut (première contre-épreuve) | Reproduction rejouée | Correction | Mutation de la correction | Verdict |
|---|---|---|---|---|
| **D1** (majeur, règle 8) : page.js retouché en cinq endroits (10 +, 4 −), non déclaré ; conflit neuf à la fusion d'essai de `j3` | `git merge-tree --write-tree --name-only aa4c9c0 863690f` : `src/jeu/page.js`, sites-organe.js, outils-diagnostic ; `git merge --no-commit --no-ff 863690f` dans une copie à aa4c9c0 : `CONFLICT (content): Merge conflict in src/jeu/page.js` (le constat de la première contre-épreuve). À b6fcfa3, `git diff --numstat d2dfbb4 b6fcfa3 -- src/jeu/page.js` : `5 2` | voie 1 de la première contre-épreuve : l'import ; dans lireAdresse, `adresseActes34(q, lireAdresse)` ; dans creerSeance, après `creerCampagne`, `c.rang = seul = rangActes34(lieu); lieu = null;` ; dans nouvellePartie, `nomDuRang(c.rang)` (forme d'avant citée en bout de ligne) et `partieDeSeance(d, options, c.rang === seul, c.contres ?? null)`. `LIEUX_ECRAN` et la ligne `const r = …` reviennent à leur forme de d2dfbb4. Fusion d'essai à b6fcfa3 (`git merge --no-commit --no-ff` de 863690f, puis de 5f53242, tête de `j3` à `git ls-remote` ; `git merge-tree` de même) : conflits dans sites-organe.js et tests/outils-diagnostic.test.mjs **seuls**, les deux mêmes qu'à d2dfbb4 ; le page.js fusionné avec 5f53242 passe `node --check` et garde les quatre appels. Le résidu est déclaré au rapport (§ 8.4, E7) | à moi, à b6fcfa3, une à une sur tests/j4-lieu-seul.test.mjs : **Y1** ligne de lireAdresse ôtée : 2 échecs sur 6 (volet 2, renvois) ; **Y2** ligne de creerSeance ôtée : 1 (volet 2) ; **Y3** `partieDeSeance` remplacé par `creerPartie(d, options)` : 1 (volet 2) ; **Y4** `nomDuRang` rendu à `LIEUX_CAMPAGNE[c.rang]` : 1 (volet 2) ; **Y5** `seul &&` ôté de partieDeSeance : 1 (renvois) ; **Y6** le lieu gardé dans l'adresse passée à lireAdresse : 2 ; **Y7** `r < RANG_ACTE_III` devenu `<=` dans nomDuRang : 2 ; **Y8** `seul` non posé dans creerSeance : 1 (volet 2). **8 prises sur 8** | **correction tenue** (l'attendu de la voie 1, « page.js réduit à un import et à des renvois d'une ligne vers campagne-actes34.js », est fait ; le § 3.5.1 borne les retouches des fichiers chauds « à des appels d'une ligne ») |
| **D2** (mineur) : J4-44 point 5, le premier `chargerLieu(noir)` d'un processus neuf dépasse 2 s | `nice -n 19 node scratchpad/contre-l11-2/charge.mjs /tmp/contre-l11-2-b <g>` (le script de la première contre-épreuve), processus neufs, graines 1 à 3, charge 13,1 à 13,6 : premier chargement, chauffe comprise, **7,82 / 7,29 / 8,61 s** ; chauffe à part : chauffe 4,12 / 3,98 / 3,62 s, puis chargement **2,54 / 3,56 / 4,18 s** ; chargements suivants 1,27 à 1,93 s. Le constat tient (les temps doublent avec la charge) | refus : la correction demande que le directeur tranche E6 (la chauffe compte-t-elle ?), ce que l'attendu de la première contre-épreuve disait déjà (« E6 tranchée par le directeur ; jusque-là, J4-44 n'est pas dit atteint sans réserve ») ; le rapport le dit (§ 8.2 et § 8.4) ; aucune décision après le § 0.5 ne tranche E6 | sans objet (aucun code) | **refus justifié** ; J4-44 point 5 reste non reproduit au sens littéral, et sous cette charge même hors chauffe ; une mesure sous tools/verrou-mesure.mjs (règle 16) départagera |
| **m1** : Provision à chaque lieu de l'acte, X5 survivait | X5 appliquée à aa4c9c0 : 0 échec (première contre-épreuve) | essai neuf « J4-17 : Provision au premier lieu de l'acte seulement … (Le noir aux rangs 11 et 13) » | X5 (`&& PREMIERS_RANGS.includes(L.rang)` ôté) à b6fcfa3 : `not ok 4 - J4-17 : Provision au premier lieu …`, 1 échec sur 6 | **tenu** |
| **m2** : plafond 6 des jetons, X7 survivait | idem | essai neuf « J4-17 : Jeton plafonné à 6 jetons » (5 → 6, 6 → 6) | X7 (`<` devient `<=`) : `not ok 5 - J4-17 : Jeton plafonné à 6 jetons …`, 1 sur 6 | **tenu** |
| **m3** : borne des 8 cellules d'une calcite, X8 survivait | idem | essai neuf « J4-45 revele : une calcite est tenue à 8 cellules du corps (vrai), non à 7 (faux) » | X8 (`>=` devient `>`) : `not ok 7 - J4-45 revele : une calcite est tenue à 8 cellules …`, 1 sur 8 | **tenu** |
| **m4** : avancement sans le terme des calcites reliées, X13 survivait | idem | essai neuf « J4-45 revele : estimerAvancement croît quand une calcite devient reliée » | X13 (`0.45 * m.reliees / m.nc` remplacé par `0`) : `not ok 8 - J4-45 revele : estimerAvancement croît …`, 1 sur 8 | **tenu** |
| **m5** : la table des notions ne porte que `vue` ; le § 4.5 donne `vue`, `gisements.nature` | script hors dépôt à b6fcfa3 : la table telle quelle passe `verifierNotions` ; `regles.oeil` en liste `["vue", "gisements.nature"]` : `RangeError notions, noir : « oeil » sans règle du lieu` ; dans noir.json, le chemin `vue` rend 6, `gisements.nature` rend `undefined` (gisements est une liste) | refus, porté en E5 avec une proposition (liste lue par une vérification neuve de charger-actes34.js, sans toucher verifierNotions) | sans objet | **refus justifié** : J4-44 (2) veut une règle « présente dans le JSON du lieu », que `gisements.nature` n'est pas au sens du format actuel ; un format neuf passe par une décision (§ 8 règle 5), et la première contre-épreuve acceptait « la lecture à une seule règle portée au directeur en E5 » ; aucune décision ne tranche E5 |
| **m6** : E1 et E2, noir.json s'écarte de la fiche du § 4.9.1 ; J4-44 (4) ne garde pas ces clés | même script : `marquesOffertes` vaut `[1,2,3,4,8,9,10,11,12,13,18]`, `ambitions` `[1,5,6,7,8]` ; fait 24 ajouté : `RangeError lieu : marquesOffertes, des numéros de faits (1 à 23)` ; ambition 9 : `RangeError lieu : ambition 9 hors de la réserve (1 à 8)` ; colonie sans `richesse10` : `RangeError poserGisement : quantité 9.23076923076923, richesse NaN, odorat 6 …` | refus : l'attendu est « décision du directeur sur E1 et E2, puis la table recopiée étendue » | sans objet | **refus justifié** : l'attendu lui-même met la décision avant l'essai ; aucune décision ne tranche E1 ni E2 |

## 3. Comportement de la page, avant et après

- Adresse : script hors dépôt qui appelle `lireAdresse` de page.js sur 17 adresses (vide, `?banc`, `?lieu=noir`,
  `?banc&lieu=noir&graine=3`, `automate=zzz`, `graine=0`, `lieu=leviathan`, `lieu=eveil`, `lieu=dedale`, `lieu=zzz`,
  `?mesure&lieu=noir`, `fantome=local`, `automate=eveil`, `campagne`, …), à aa4c9c0 et à b6fcfa3, sorties comparées par
  `diff` : **15 identiques**, mêmes résultats et mêmes refus ; seules diffèrent les deux lignes de refus d'un lieu
  inconnu (`?banc&lieu=leviathan`, `?banc&lieu=zzz`), dont la liste des lieux connus ne nomme plus `noir` (n1, § 4).
- Séance : le volet 2 de J4-17 (`?lieu=noir` par lireAdresse et creerSeance, tools/arene.mjs `--lieu noir --graines 3-3`
  et partieDuLieu au rang 10 : même empreinte aux tics 0 et 600) passe à 2760ba1 (avant le code) et à b6fcfa3 ; Y2, Y3,
  Y4 et Y8 le font échouer (§ 2).
- Essais touchés, à b6fcfa3 : les 24 fichiers de tests/ qui importent page.js, campagne-actes34.js ou principal.js, plus
  tests/j4-objectifs.test.mjs et tests/j4-lieux.test.mjs : `nice -n 19 node --test --test-concurrency=1 <les 26>` :
  **213 essais, 213 passent** (11 min 15 s sous charge).
- `npm run verifier` : 241 fichiers, syntaxe correcte. `node tools/verif-j4.mjs --codes` : `"ok": true`, aucun refus.
  `--taches` (avant ma ligne) : `"ok": true`, aucune violation, une attente (L11-2, la contre-épreuve).

## 4. Défauts

| Id | Gravité | Fichier | Constat | Reproduction | Attendu |
|---|---|---|---|---|---|
| D2 | mineur (critère non reproduit, question posée) | src/logique/lieux/charger.js, noir.json | J4-44 point 5 : premier `chargerLieu(noir)` d'un processus neuf de 7,3 à 8,6 s chauffe comprise, 2,5 à 4,2 s hors chauffe, sous une charge de 13 | § 2 | E6 tranchée ; puis une mesure sous tools/verrou-mesure.mjs |
| m5 | mineur (au directeur) | src/logique/lieux/notions-actes34.json | une seule règle (`vue`) pour l'Œil, le § 4.5 en donne deux | § 2 | décision sur E5 |
| m6 | mineur (au directeur) | src/logique/lieux/noir.json | E1, E2 : fait 24, ambition 9 ôtés, `richesse10` ajouté à la colonie | § 2 | décision sur E1 et E2, puis J4-44 (4) étendu |
| n1 | mineur (neuf) | src/jeu/page.js, src/jeu/campagne-actes34.js | le refus d'un lieu inconnu dit `lieu « zzz » inconnu (eveil, detour, contact, lampe, dedale)` : le Noir, admis par l'adresse depuis L11-2, n'y est plus nommé (il l'était à aa4c9c0, par `LIEUX_ECRAN` étendu) ; aucun essai ne lit cette liste | `lireAdresse('?banc&lieu=zzz')` à aa4c9c0 et à b6fcfa3 (§ 3) | sans toucher page.js : laisser tel quel (message du banc, que le joueur ne voit pas), ou faire nommer les lieux des actes III et IV par le refus de `adresseActes34` quand le lieu est inconnu ; au choix de l'auteur de la tâche suivante |

D1, m1, m2, m3 et m4 sont corrigés et ne figurent plus ici.

## 5. Suite complète en CI

- Run 50574963416 (« Vérification », push de ac8818c, job 156055169395), journal relu par `gh api
  repos/drake-calahan/plasmode/actions/jobs/156055169395/logs` : `# tests 2610`, `# pass 2604`, `# fail 6`,
  `# cancelled 0`. Les six `not ok` : 526 (coupe de tronc contournée), 527 (vraie boucle), 646 (exploration clairsemée),
  648 et 649 (famine du tiers lointain), 2415 (trésor à deux nutriments contre 05807ab) : la dette nommée ; aucun R2
  (aucun `not ok` qui nomme « aucun compilateur » ou « lier »). Les cinq essais neufs passent (ok 1060, 1061, 1062, 1100,
  1101), et les quatorze de la tâche (ok 1057 à 1059, 1063 à 1067, 1094 à 1099). Ce que le rapport de l'auteur dit
  (§ 8.3) est exact.
- Run 50577890396 (« Vérification », push de b6fcfa3, la tête éprouvée, job 156064271520), attendu puis relu de même :
  `# tests 2610`, `# pass 2604`, `# fail 6`, `# cancelled 0` ; les mêmes six `not ok` (526, 527, 646, 648, 649, 2415),
  aucun R2 ; les dix-neuf essais de la tâche et des corrections passent (19 lignes `ok` parmi 1057 à 1067 et 1094 à
  1101) ; `npm run verifier` y dit « 241 fichiers, syntaxe correcte ».

## 6. Au directeur

1. **E7** : les cinq renvois d'une ligne de page.js (§ 2, D1) tiennent la lettre du § 3.5.1 (« appels d'une ligne ») et
   la fusion d'essai de `j3` n'y montre aucun conflit ; la proposition de l'auteur (les inscrire au § 3.5.4, comme
   52 (a) et 54 (a)) ne demande plus de code.
2. **E6** (D2) : la mesure de cette contre-épreuve, sous une charge de 13, dépasse 2 s même hors chauffe pour les trois
   graines ; la question n'est donc pas seulement celle de la chauffe : une mesure sous tools/verrou-mesure.mjs, hors
   de la file de `j3`, est nécessaire pour trancher.
3. **E5** (m5), **E1** et **E2** (m6) : inchangés ; leurs constats se reproduisent tels quels.
4. n1 : à laisser à la tâche suivante.
