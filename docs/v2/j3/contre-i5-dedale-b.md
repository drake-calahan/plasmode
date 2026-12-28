# Seconde contre-épreuve de la tâche I5-dédale du J3

**Tâche éprouvée.** Les corrections d'I5-dédale après sa première contre-épreuve (contre-i5-dedale.md, commit 9f2c84d,
« non tenu » : majeurs D1 et D2, mineurs m1 et m2). Rapport de l'auteur : lot-i5-dedale.md § 10. Commits, dans l'ordre
(`git log --oneline 9f2c84d..22c0e60`) :
- 2ef0523, essais seuls (D1, D2) : `tests/carnet-acte2.test.mjs` (4) et (5), fumée de `mutations-i5d` à M11
  (`tests/outils-diagnostic.test.mjs`) ;
- 92971a5, code (D1) : le conseil `dedale.siteMur` (`src/interface/textes/acte2.js`), son ancrage
  (`src/interface/carnet.js`), la sonde du carnet, `mutations-i5d` M10 et M11 ;
- 9696ad2, essai seul (m1) : `tests/page-acte2.test.mjs` (5), fumée à M12 ;
- 786f9f7, code (m1) : `sauvegardeLieu` (`src/jeu/page.js`), lue par `src/jeu/principal.js` ; `mutations-i5d` M12 ;
- 22c0e60, rapport et registres (`lot-i5-dedale.md` § 10, `criteres.json`, `criteres.md`, `taches.md`).

`git show --stat` : 2ef0523 et 9696ad2 ne touchent que `tests/` ; 92971a5 et 786f9f7 ne touchent que `src/interface`,
`src/jeu` et `tools/sondes`. `git diff 9f2c84d 22c0e60 --stat -- src/logique` est vide : aucune donnée de lieu, aucune
règle de la logique ne change. Les lignes ôtées des essais sont des assertions refondues ; chacune cite sa forme d'avant
en commentaire (les listes de conseils et de lignes de (4) et (5), la liste des mutations de la fumée, deux fois). Aucun
essai n'est sauté, renommé ni retiré. Les cinq messages commencent par « v2 : » et finissent par les deux lignes demandées
(`git log --format=%b` : 5 occurrences de la ligne Co-Authored-By sur 5 commits).

**Cadre.** Décision 70 (f) du § 0.10 : une tâche corrigée est contre-éprouvée de nouveau avant la tâche suivante.
Décision 117 : « L2 tâche 4 …, puis I5-dédale, puis I3b ». L'auteur refuse un défaut (m2). J'ai cherché aux § 0.9 à 0.22
(décisions 58 à 117) ce qui le trancherait : les seules décisions sur l'aide des gestes sont 82 (k) et 85 (a) (l'écran de
l'aide à I1b, ouvert depuis la carte de titre) ; aucune ne range les gestes de l'acte II à un lot. Le § 1 du cahier
(table de l'acte II) donne Retenue et Citerne à Carmin, Troc et Pacte à Mer de sel, Sphincter à La fièvre, Cœur relais et
soin à Trois cœurs, et dit : « Une notion ou une aide ouverte le reste dans les lieux suivants. » Le Dédale (rang 9) en
hérite ; ces gestes reviennent donc à l'I5 du lieu qui les introduit. Le refus est fondé sur le cahier, et l'attendu de la
première contre-épreuve (« un point au § 7 : où et quand ces gestes sont écrits ») est rempli par le point R2 du § 10.4.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit d'I5-dédale.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-i5d-b, à 22c0e60 : la copie propre (npm test, verifier, registres, sonde du carnet) ;
- /tmp/contre-i5d-b-mut : la copie jetable. Elle est d'abord à 2ef0523 (essais neufs sur le code d'avant), puis à
  9f2c84d (C3 sur les essais d'avant), à 22c0e60 (les mutations, une à la fois), à 9696ad2 et 786f9f7 (m1, la fumée).
  `git status --short` est vide après chaque mutation.

Mes sondes restent au scratchpad de la session, dossier `ci5d2/` : `muter.mjs` (une substitution, refusée si le motif
n'est pas unique, puis les neuf fichiers d'essais de la première contre-épreuve et page-acte2 (5), 92 essais, puis la
restauration), `mur.mjs` (le premier `siteMur` du joueur et le premier cul-de-sac, lus par `evenements` du Scripté), les
relevés `npmtest.log`, `verifier.log`, `sonde.jsonl` et le journal du job de CI. Toute durée est prise au conteneur,
**sous charge** (4 cœurs partagés), sous `nice -n 19`.

**Verdict : tenu.** D1 et D2 sont corrigés comme la première contre-épreuve le demandait. Leurs essais ont été commis seuls,
avant le code, et vus en échec. Les assertions de `page()` passent sur le code d'avant, isolées, et la mutation C3 les fait
échouer. Le conseil du site mûr sort dans 29 parties du Scripté sur 30, au tic de son événement. Il est proposé au
directeur (décision 44). m1 est corrigé pour la règle : C7 est prise sur la nouvelle ligne. m2 est refusé à bon droit, et
il est porté au directeur. Il reste deux mineurs neufs : n1 (deux lectures de la règle dans `principal.js` sans essai) et
n2 (une phrase du § 8 du rapport). Aucun défaut bloquant ni majeur ne reste.

## 1. Les défauts de la première contre-épreuve

| Défaut | Reproduction rejouée | Essai, vu en échec avant la correction | Mutation de la correction | Verdict |
|---|---|---|---|---|
| D1 (majeur) : `siteMur` sans aparté ni conseil au Dédale | `mur.mjs` (Scripté complet, graines 1 à 10) : premier `siteMur` du joueur aux tics 2 459, 3 779, 2 519, 3 659, 2 399, 2 579, 3 539, 2 639, 3 779, 2 519, comme la contre-épreuve ; cartes = 1 dans les 10 parties (code 1 = citerne, `VOCATIONS` de `sites-organe.js`) ; aucun `siteMur` d'un autre organisme. À 22c0e60, la ligne `dedale.siteMur` est dans `LIGNES_ACTE_II` et `ANCRAGES_ACTE_II` | à 2ef0523 : carnet-acte2 `# tests 8`, `# pass 6`, `# fail 2` ((4) et (5)) ; la fumée de mutations-i5d échoue (`'M10'`, `'M11'` manquent) | M11 (ancrage `a3 !== JOUEUR`) : 2 échecs ; à moi, X1 (ancrage sans condition) : (4), 1 sur 92 ; X2 (condition lue sur a1, le site, au lieu de a3) : (4) et (5), 2 sur 92 | corrigé ; texte au directeur (R1) |
| D2 (majeur) : `page()` sans essai, C3 survit | à 9f2c84d, C3 appliquée : carnet-acte2 8 sur 8, C3 survit (comme la contre-épreuve) | à 2ef0523, les assertions de siteMur ôtées dans la copie jetable (le reste de l'essai tel quel) : 8 sur 8 sur le code d'avant (le code était juste) ; la même copie sous C3 : (4) et (5) échouent (`+ null`) | M10 (= C3) : 2 échecs, (4) et (5) ; à moi, X3 (la garde `if (pageOuverte === null)` ôtée) survit, mais elle est équivalente : la boucle intérieure garde `pageOuverte === null` et la page n'est pas redatée | corrigé |
| m1 (mineur) : `principal.js` sans essai, C7 survit | — | à 9696ad2 : page-acte2 `# tests 5`, `# pass 4`, `# fail 1` ((5), AssertionError) ; la fumée échoue (`'M12'` manque) ; tout passe à 786f9f7 (5 sur 5, fumée 1 sur 1) | M12 : (5) ; C7 sur la nouvelle ligne (`sauverLieu = sauverPeriodique;`) : (5), 1 sur 92 ; à moi, X4 (`r <= LIEUX_ACTE_I.length`) : (5), 1 sur 92 ; X5 et X6 survivent (n1, § 3) | corrigé pour la règle ; le chemin de la page reste au banc (R3) |
| m2 (mineur) : l'aide n'écrit que Déplacer le cœur | `dedale.json` : notions appel, cran, poussee, coupe, morsure, traiter, curiosite, retenue, citerne, troc, pacte, sphincter, relais, soin, deplacerCoeur ; `AIDE_GESTES_ACTE_II` n'a toujours que `deplacerCoeur` | — | — | refus justifié par le cahier (cadre ci-dessus) ; porté au directeur (R2) |

**Ordre essai puis code.** Les deux commits d'essais (2ef0523, 9696ad2) précèdent leurs codes (92971a5, 786f9f7), et
chacun échoue seul sur le code d'avant. Pour D2, l'auteur déclare un écart : à 2ef0523, les assertions de `page()` suivent
dans (4) celles de siteMur, qui échouaient déjà. J'ai donc rejoué ces assertions seules sur le code d'avant : elles
passent, et C3 les prend. Elles ne doivent leur échec à rien d'autre que l'oubli de la page.

## 2. Mutations

**De l'auteur** : `nice -n 19 node tools/sondes/mutations-i5d.mjs /tmp/contre-i5d-b-mut` (copie à 22c0e60, lancé depuis la
copie propre ; lancé depuis la copie jetable elle-même, il refuse : « le dépôt lui-même est refusé »), **12 sur 12
prises**, 1 min 3 s sous charge :
- M1 (cul-de-sac ancré sur G3) : 2 échecs ;
- M2 à M9 : 1 échec chacune ;
- M10 et M11 : 2 échecs chacune ;
- M12 : 1 échec.

C'est le tableau du § 10.2 du rapport. `git status --short` de la copie est vide ensuite.

**À moi**, une à la fois, sur les neuf fichiers d'essais de la première contre-épreuve plus page-acte2 (92 essais ; 92 sur
92 sans mutation) :

| Mutation | Genre | Résultat |
|---|---|---|
| X1 `'dedale.siteMur': evenement(E.siteMur),` | oubli de condition (D1) | prise : carnet-acte2 (4), 1 sur 92 |
| X2 `(a1, a2, a3) => a1 === JOUEUR` | mauvais argument (D1) | prise : (4) et (5), 2 sur 92 |
| X3 `if (true) {` à la place de `if (pageOuverte === null) {` | oubli d'état (D2) | survit, équivalente (garde doublée par la boucle intérieure) |
| X4 `r <= LIEUX_ACTE_I.length` | signe (m1) | prise : page-acte2 (5), 1 sur 92 |
| C7 `sauverLieu = sauverPeriodique;` | oubli (m1, la mutation de la contre-épreuve) | prise : page-acte2 (5), 1 sur 92 |
| X5 `if (sauverPeriodique) enreg.apresTic(P);` | lecture de la règle oubliée (sauvegarde périodique) | **survit**, 0 sur 92 (n1) |
| X6 `if (J2 && sauverPeriodique) enreg.sauver(P)` | lecture de la règle oubliée (sauvegarde d'entrée) | **survit**, 0 sur 92 (n1) |

## 3. Défauts neufs (mineurs)

- **n1** (`src/jeu/principal.js`, l. 450 et 491). page-acte2 (5) lit `principal.js` comme un texte. Il vérifie la ligne qui
  calcule `sauveLieu` et `sauverLieu` (l. 223) et la garde de `cacher` (l. 638), mais pas les deux endroits où
  `sauverLieu` est lu : la sauvegarde périodique (`if (sauverLieu) enreg.apresTic(P);`) et la sauvegarde d'entrée
  (`if (J2 && sauverLieu) enreg.sauver(P)`). X5 et X6 y remettent `sauverPeriodique` et survivent : au Dédale, la page
  sauverait alors un bloc que le J2 ne relit pas. L'attendu de m1 (le chemin de la page vu au banc, B1) le prendrait. Il
  reste au directeur (R3). En attendant, l'essai texte peut être étendu à ces deux lignes.
- **n2** (`docs/v2/j3/lot-i5-dedale.md`, § 8, l. 252 ; `taches.md`, ligne de la tâche). La reprise dit que le rapport
  retire « pas de navigateur au conteneur ». Le § 6 garde la phrase, avec une note « Corrigé à la reprise ». Le § 8 dit
  encore « aucun navigateur au conteneur dans ce lot (B1, B2) », sans note, et la ligne de la tâche dit « captures (aucun
  navigateur) ». Seul le § 10.3 rectifie.

## 4. Reproductions de la reprise

- **Sonde du carnet** : `nice -n 19 node tools/sondes/carnet-dedale-i5.mjs --graines 1-10` à 22c0e60, 2 min 34 s sous
  charge. 30 parties, 10 gagnées, 20 perdues, **30 conformes**, page13 : 21. Lignes : debut 30, faim 30, marche 10,
  siteMur 29, culDeSac 21, rendu 12, gagne 10, perdu 20. C'est le § 10.3 du rapport au chiffre près. siteMur manque
  seulement à la graine 9 autoCoupe (perdue au tic 4 183). Les ancrages du complet (2 459 … 2 519) et ses page13
  (null, 5 159, 4 889, 4 649, 4 799, null, 5 519, 4 889, 6 179, 4 909) égalent mon `mur.mjs`, qui lit les événements sans
  passer par la sonde.
- **Lexique.** Le conseil dit « site » : `INTERDITS_CARNET` ne vaut que pour la voix du carnet, pages et apartés
  (`lexique.js` l. 17 ; `tests/aides/lexique.mjs` l. 17). Un conseil peut le dire, et le § 4.4 de la partie 5 admet « un
  aparté ou un conseil ».
- **Chemin de la page au conteneur** (35,7 s à 128 s par lecture) : non rejoué. Le script de l'auteur n'est pas versé, et
  le rejouer chargerait la machine pour une mesure qui ne change pas le verdict.

## 5. Suite complète, vérificateur, registres, CI

- `nice -n 19 npm test` à 22c0e60 : **2 165 essais, 2 159 réussis, 6 en échec**, exactement la dette : 440 (coupe de
  tronc contournée), 441 (vraie boucle), 558 (exploration clairsemée), 560 et 561 (famines du tiers lointain), 2036
  (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Durée : 21 min 11 s de temps mural et 54 min
  de calcul, sous charge (mes mutations et la sonde tournaient en même temps, deux processus lourds au plus). Aucun
  intermittent d'allocation.
- `nice -n 19 npm run verifier` : code 0. Il écrit « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à
  jour », « recalages : 1 lieu livré, 0 clé changée, toutes inscrites » et « vérification : 223 fichiers, syntaxe
  correcte ».
- `node tools/verif-j3.mjs --taches` à 22c0e60 : `"ok": true`, `"violations": []`. Il attend la contre-épreuve
  d'I5-dédale (la ligne de celle-ci la suit). `--registre` : ok, 114 critères.
- CI de 22c0e60 : le run « Vérification » 49257059876 (push), job 151541302487, imprime `# tests 2165`, `# pass 2159`,
  `# fail 6`, les mêmes six (440, 441, 558, 560, 561, 2036). Le run 49257069183 (pull_request) était en cours à
  l'écriture.

## 6. Au directeur

Rien de neuf à trancher. Les points R1 (le conseil du site mûr et ses Choix a et b), R2 (les gestes de l'aide de l'acte
II) et R3 (le chemin de la page au banc) de lot-i5-dedale.md § 10.4 sont fondés sur les mesures, que je reproduis. n1 se
range sous R3.
