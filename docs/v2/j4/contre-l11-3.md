# Contre-épreuve de la tâche L11-3 (lot L11, étape 3 : relevé, Scripté et parade écrite du Noir)

Agent des contre-épreuves, qui n'a écrit aucun commit de la tâche L11-3 (cahier du J4, § 8 règle 3). Copie propre :
`git worktree add --detach /tmp/contre-l11-3 ce2cea2` (tête de `j4` à l'ouverture, vérifiée par `git ls-remote origin
j4` : `ce2cea27…  refs/heads/j4`). L'essai d'abord rejoué dans cette copie, ramenée à 9f255c5 puis à 6800d60 et rendue à
ce2cea2 ; les mutations et le levier 1 dans une seconde copie jetable (même commit, rendue à son texte après chaque
mutation, noir.json remis après le levier) ; toutes deux retirées à la fin. Tous les temps sont pris **sous charge**
(4 cœurs partagés avec la file de `j3` ; charge d'une minute relevée de 3,6 à 6,2 par `uptime`), sous `nice -n 19`, au
plus deux processus lourds à la fois. Cadence de la décision 53 : au conteneur, les essais touchés et nommés ; la suite
complète lue dans la CI de la poussée (§ 6).

**Verdict : renvoyé.** Ce que l'auteur mesure se reproduit, et au bit près : l'essai précède le code (9 essais, 0 passe à
9f255c5 et à 6800d60), les 9 essais de J4-47 passent, les essais touchés aussi (62 sur 62) ; les relevés `releve`,
`complet`, `sansOeil` et le levier 1 se rejouent **ligne pour ligne, hors temps** ; les trois variantes sont bien la même
partie ; le verdict (`ok: false`, 0 sur 10), le levier suivant et le relevé du dessin se rejouent ; la cause (l'Œil absent
de la logique : VOCATIONS n'a que les codes 1 à 6) est vraie ; la CI des deux poussées n'a que les six de la dette. Six
mutations nommées sur sept et mes mutations (signe, ordre, deux oublis d'état, une borne) sont prises. Restent : **un
majeur**, D1 (la conclusion portée au directeur, « aucun cône d'Œil ne peut atteindre la calcite 9 », est fausse sous les
règles écrites : une calcite touchée porte un delta, et de la calcite 10 le cône porte à 52) ; **un critère porté non
reproduit au sens littéral** (§ 4.1.2 : un seul levier, arrêt avant le troisième, donné « atteint ») ; et six mineurs (m1
à m6), dont une mutation nommée survivante et une seconde survivante à moi.

## 1. Ordre essai puis code (git log -p)

| Commit | Fichiers | Constat |
|---|---|---|
| 9f255c5 | tests/j4-scripte-noir.test.mjs seul (+225) | essai d'abord. Rejoué à ce commit : `nice -n 19 node --test tests/j4-scripte-noir.test.mjs` donne 9 essais, 0 passe, 9 échouent : (1) à (7) sur `ERR_MODULE_NOT_FOUND` (politique-noir.js absent), (8) sur `ERR_ASSERTION` (VARIANTES sans `releve`), (9) sur `porteeCone is not a function`. Le message du commit (« vus échouer : 9 sur 9 ») est exact |
| 6800d60 | le même essai (+3 −1) | refonte avant le code : la fabrique reçoit `W, H` ; forme d'avant citée en commentaire (commit et texte), rien d'affaibli. Rejoué : 9 essais, 0 passe, mêmes causes |
| 85d97eb | politique-noir.js, scripte-noir.mjs (neufs), arene-actes34.mjs (+15 −4), verif-lieux-j4.mjs (+211 −28) | le code ; aucun essai touché |
| c96612d, ce2cea2 | docs/ seul | relevés, rapport, registre ; relecture de la CI |

Le rapport dit que les essais (1) à (7) passaient avant 85d97eb « politique écrite » : c'était un état local non commis,
que l'historique ne montre pas ; rien ne l'infirme, rien ne le prouve. Aucun des 11 fichiers touchés de 2a5ddfe à ce2cea2
n'existe sur `origin/j3` (`git ls-tree -r --name-only origin/j3 -- <les 11 chemins>` : vide) ; aucun fichier chaud de l'acte
II n'est touché (règle 8 sans objet ici).

## 2. Essais et mutations

Essais, à ce2cea2, sous `nice -n 19` :

- `node --test tests/j4-scripte-noir.test.mjs` : 9 sur 9.
- essais touchés nommés par l'auteur (`frontiere`, `j4-pilotage`, `automates`, `formes-etat`, `j4-scripte-noir`, `j4-noir`,
  `j4-porte-type`) : **62 sur 62**, 23 s (l'auteur : 61 sur 62 avant la ligne du registre, J4-72 (a) seul ; la ligne est
  là à ce2cea2).
- arène des actes III et IV (`j4-lieu-seul`, `j4-lieux`, `j4-objectifs`, `outils-diagnostic`, touchés par
  arene-actes34.mjs et verif-lieux-j4.mjs) : **111 sur 111**, 334 s sous charge.

Mutations, une à la fois dans la copie jetable, l'essai J4-47 rejoué (script de la contre-épreuve, hors dépôt) :

| Mutation | Fichier | Résultat |
|---|---|---|
| N1 (nommée) Appel à moins de 4 cellules du corps : condition `d >= DISTANCE_MIN_APPEL` ôtée de `cibleValable` | politique-noir.js | **survit** (9 sur 9 passent) : m1 |
| N2 (nommée) vœu sous sansOeil : `!memoire.sansOeil &&` ôté | politique-noir.js | prise, J4-47 (3) |
| N3 (nommée) flocon sous sansCalibre : `memoire.sansCalibre ||` ôté | politique-noir.js | prise, J4-47 (5) |
| N4 (nommée) parade sous parade false : `if (memoire.parade)` devient `if (true)` | politique-noir.js | prise, J4-47 (7) |
| N5 (nommée) verdict sur 9 graines : `g <= g1` devient `g < g1` | verif-lieux-j4.mjs | prise, J4-47 (8) |
| N6 (nommée) levier sauté : `max + 1` devient `max + 2` | verif-lieux-j4.mjs | prise, J4-47 (8) |
| N7 (nommée) coin de mur ouvert : `mur[y * L + u] || mur[w * L + x]` ôtés de porteeCone | verif-lieux-j4.mjs | prise, J4-47 (9) |
| C1 (signe, à moi) parade du même côté que l'intention : `> 0` devient `< 0` | politique-noir.js | prise, J4-47 (7) |
| C2 (ordre, à moi) dans prochainLevier, `dernier.ok` lu avant `sansOeilGagne` | verif-lieux-j4.mjs | prise, J4-47 (8) |
| C3 (oubli d'état, à moi) site voué non retenu (`memoire.voues.add(r)` ôté) | politique-noir.js | prise, J4-47 (3) |
| C4 (oubli d'état, à moi) soin non retenu (`memoire.soins.add(r)` ôté) | politique-noir.js | prise, J4-47 (4) |
| C5 (borne, à moi) victoire au tic 7 200 comptée (`<` devient `<=`) | verif-lieux-j4.mjs | prise, J4-47 (8) |
| C6 (à moi) D du chemin le plus large pris au max (`Math.min(b, D)` devient `Math.max(…)`) | verif-lieux-j4.mjs | **survit** : m2 |
| C7 (à moi) couronne r + 3 au lieu de r + 4,5 | verif-lieux-j4.mjs | prise, J4-47 (9) |
| C8 (à moi) étape 6 sans son `return` | politique-noir.js | survit, **équivalente** : après la boucle `while (libres > 0)`, `libres` vaut 0 et chaque étape suivante le teste |

Lecture de la vue (enveloppe comme J3-90, script hors dépôt) : la politique jouée sur la graine 4 (calcite vue, pioche
ouverte) jusqu'au tic 7 210, 26 commandes (25 Appels, 1 pioche, comme le relevé de l'auteur) ; clés lues : `tic, N, W, H`
(champ 1), `proprio` (3), `gisements` (7), `epingles` (9), `jetons` (10), `coeurs` (11), `pioche` (30), `sitesOrgane` (41),
`marquesJ4` (61), `gisementsJ4` (64). Aucune clé hors LU. Champ 24 jamais lu (la parade ne s'est pas déclenchée, lecture
attendue) ; **champ 15 jamais lu, et aucune ligne de politique-noir.js ne le lit** (`grep structures` : la seule
occurrence est dans LU) : m3. La politique n'importe que `lecteur-trame.js`, `vue-ecran.js` et `scripte.js` (frontière :
62 sur 62 ci-dessus) ; l'automate (tools/) lit `etatPartie` pour le tic et la pioche, comme `creerScripteLieu`.

## 3. Critères portés, rejoués

| Critère porté | Commande (à ce2cea2, sous `nice -n 19`) | Constat |
|---|---|---|
| J4-47 : Scripté du Noir écrit avec sa parade, essayé | essais du § 2 | **tenu** : 9 sur 9, ordre essai puis code relu |
| Relevé sans parade, 10 graines | `node tools/verif-lieux-j4.mjs --lieu noir --variante releve --graines 1-10 --essai contre-releve` (120 s) | **tenu, au bit près** : les 10 lignes égales à `verif-noir-l11-3-releve.jsonl` hors `temps` (comparaison champ à champ, script hors dépôt) |
| Scripté complet ; verdict | `--variante complet … --essai contre-complet` (120 s) ; `--verdict docs/v2/j4/verif-noir-contre-complet.jsonl` | **tenu** : 10 lignes égales à celles de l'auteur hors temps ; verdict `{"ok":false,"gagnees":[],"perdues":[1,…,10],"manquantes":[],"mediane":null}`, code 1 |
| complet = releve = sansOeil | `--variante sansOeil … --essai contre-sans-oeil` (123 s) ; comparaison des trois | **tenu** : les trois relevés égaux ligne pour ligne hors `temps` et `variante` (pas seulement l'empreinte finale) ; `voeuxOeil` vide partout, `eventail0` sans Éventail ni site de delta sur les 10 graines |
| Chiffres du § 3 du rapport | lecture de mes relevés | **tenu** : 6e vu aux tics 1863, 2062, 2091, 2223, 2238, 2337, 2647, 2660, 2795, 3401 (médiane 2 287,5) ; front final 46,1 à 54,9 ; graine 4 : calcite 9 révélée au tic 5355, 4 cellules, D 7,595 ; trésor M 0 partout, M du corps 16,331 à 22,051 |
| Cause : l'Œil absent | `grep` de VOCATIONS (sites-organe.js l. 34 : codes 1 à 6), `revelerCone` absent de src/ | **tenu** |
| Levier suivant | `--prochain` sur mes relevés complet et sansOeil | **tenu** : `{"levier":1}` ; avec mon relevé du levier 1 en troisième : `{"levier":2}` |
| Levier 1 (copie jetable) | noir.json de la copie : calcite 9 en (26, 33), calcite 10 en (33, 18) (5 cellules vers le départ, arrondies) ; `--variante complet … --essai contre-levier1 --levier 1` (120 s) ; noir.json remis | **tenu, au bit près** : 10 lignes égales à `verif-noir-l11-3-levier1.jsonl` hors temps ; 0 sur 10 ; graine 4 : calcite 9 révélée au tic 4969, 8 cellules, D 25,907 ; `--dessin` sur la copie : C9 couronne 121, C10 couronne 96 |
| Dessin | `node tools/verif-lieux-j4.mjs --lieu noir --dessin` | **chiffres tenus** (C9 : gisement 3, disque 159, couronne 135 ; C10 : gisement 3, 143 et 119 ; borne euclidienne indépendante couronne 3 → disque 9 : 132,8), **conclusion non tenue** : D1 |
| § 4.1.2 : un levier à la fois, inscrit ; après trois sans succès, au directeur | registre, relevés | **non reproduit au sens littéral** : un seul levier, arrêt avant le troisième (voir m4) |
| Rapport, registre, poussée, CI | `node tools/verif-j4.mjs --taches` ; `--codes` ; `npm run verifier` ; § 6 | **tenu** : `--taches` ok, une attente (cette contre-épreuve) ; `--codes` ok ; 242 fichiers, syntaxe correcte |
| Arène des actes III et IV | `node --test tests/j4-lieu-seul.test.mjs tests/j4-lieux.test.mjs tests/j4-objectifs.test.mjs tests/outils-diagnostic.test.mjs` | **tenu** : 111 sur 111, 334 s sous charge (l'auteur : 111 sur 111, 254 s) |
| J2-43 b, rejoué seul (échec du run pull_request) | `node --test --test-name-pattern="J2-43 b" tests/perf-j2.test.mjs` | 4 essais, 4 passent, 111 s sous charge : l'échec du run de fusion ne se reproduit pas seul ; le run de la poussée (celui de la décision 53) ne l'a pas |

## 4. Diff ligne à ligne

- **politique-noir.js** : lit la trame seule ; les étapes suivent la fiche, avec trois écarts non dits au rapport (m5) :
  l'étape 3 de la fiche (« Appels vers les odeurs les plus fortes jusqu'à 4 gisements vus ») est codée « tant que moins
  de 6 » (`nVus < VUS_CALCITE`, l. 219) ; l'étape 6 (« vers la calcite la plus maigre ») est codée « la première non
  tenue » (`calcites.find(g => !g.tenu) ?? calcites[0]`, l. 179) ; « les odeurs les plus fortes » se lit « les plus
  proches » (Choix écrit en tête du fichier, pas au rapport). L'étape 1 nourrit tout site de delta pas mûr, pas seulement
  l'Éventail (le champ 15, qui distingue la classe, n'est pas lu). E1 (Troc réduit à épargner) et E4 (code 7) sont dits.
  `paradeNoir` est un objet figé, non une fonction (le § 4.7 dit `parade<Nom>`, politique-dedale.js en fait une
  fonction) : sans effet, noté.
- **scripte-noir.mjs** : passe par `prendreTrame`, `soumettreJoueur`, `choisirCarte` seulement ; `relever` reçoit la vue
  avant la décision ; aucune lecture de l'état logique par la politique.
- **arene-actes34.mjs** : automate `scripte`, refus nommé pour un lieu sans Scripté ; `garder` écrase la clé `automate`
  (le nom) de la ligne par l'objet (m6).
- **verif-lieux-j4.mjs** : forme d'avant de VARIANTES citée ; `--levier n` n'écrit que l'en-tête, il n'applique pas le
  levier (m6) ; `porteeCone` n'admet comme origine que les gisements qui ne sont pas des calcites (D1) ; le relevé
  (`cheminLePlusLarge`, `front`, `parRonde`, `calcites`, `revenus`) n'a aucun essai (m2).
- **Données d'un lieu** : noir.json inchangé dans le dépôt (le levier 1 n'est appliqué que hors dépôt) ; aucune règle de
  `src/logique/` touchée ; aucun relevé inventé ni recopié (les quatre relevés se rejouent au bit près).

## 5. Défauts

- **D1 (majeur) : la conclusion du dessin portée au directeur est fausse sous les règles écrites.** lot-l11-3.md § 4 :
  « Aucune origine possible ne porte le cône jusqu'à la calcite 9 » ; § 9 point 2 : « aucun Œil ne voit la calcite 9 ».
  `porteeCone` saute les calcites comme origines (`if (g.nature === CALCITE) continue;`), mais un delta naît sur la
  couronne de tout gisement vivant et touché (deltas.js l. 17 à 19 ; etatSites, sites.js l. 83 à 101, sans filtre de
  nature) : une calcite touchée porte un delta. Reproduction : `porteeCone` sur les murs du Noir avec la calcite 10
  prise comme origine (nature ôtée, script hors dépôt) donne `{"calcite":9,"gisement":10,"disque":76,"couronne":52,
  "porte":true}`. Une chaîne est donc possible sous § 3.12.2 : un Œil sur un delta du gisement 3 voit la calcite 10
  (couronne 119, au meilleur cas), puis un Œil sur un delta de la calcite 10 voit la calcite 9. Ce qui tient : **un seul
  Œil** ne voit pas les deux calcites, et la phrase de la fiche (« un Œil vers (42, 32) … les voit toutes deux ») suppose
  un delta où il n'y a aucun gisement. Attendu : la phrase réduite à ce qui est mesuré, porteeCone (ou une seconde table)
  avec les calcites comme origines, et les trois voies du § 9 point 2 récrites en conséquence (la voie « deux Œils en
  chaîne, données inchangées » s'ajoute ; elle demande un Éventail sur une calcite, ce que personne n'a mesuré).
- **m1 (mineur) : la mutation nommée « l'Appel à moins de 4 cellules du corps » survit.** L'essai (2) ne juge la distance
  que sur les Appels de la graine 1 au tic 0, où aucun pic n'est sous la borne, et lit la borne dans le module essayé.
  Attendu : une trame fabriquée avec un pic d'odeur à moins de 4 cellules du corps.
- **m2 (mineur) : le relevé n'a pas d'essai.** C6 (`Math.max` au lieu de `Math.min` dans `cheminLePlusLarge`) survit ;
  les D du rapport (7,6 ; 25,9) reposent sur ce code. Attendu : un essai de `cheminLePlusLarge` (et du front) sur une
  trame fabriquée.
- **m3 (mineur) : LU dit plus que le Scripté ne lit.** Le champ 15 est dans LU, jamais lu (§ 2) ; la règle de J3-90
  (« LU n'en dit pas plus que le jeu n'en lit ») n'est pas éprouvée pour le Noir. E3 (champs 61 et 64 hors des grandeurs
  affichées, contre le § 4.7) est dit au rapport et porté au directeur : je ne le compte pas.
- **m4 (mineur) : le critère « § 4.1.2 … après trois sans succès, au directeur » est donné atteint après un levier.** Le
  motif de l'arrêt (« aucun ordre des leviers ne peut tenir J4-47 sans l'Œil ») va au-delà du texte : J4-47 ne demande
  que la victoire du Scripté complet sur les graines 1 à 10 ; la défaite de `sansOeil` est J4-54 (≥ 18 sur 20), et le
  levier 5 ne vient que si `sansOeil` gagne. L'arrêt peut être sage (un levier de données ne remplace pas une règle
  absente), mais c'est au directeur de le dire ; le critère devait se dire « non atteint, arrêté au premier levier, au
  directeur ». De même, « l'Œil nécessaire » est rangé sous J4-47 au lieu de J4-54.
- **m5 (mineur) : trois écarts du Scripté à la fiche non dits** (§ 4 : « jusqu'à 4 vus » codé 6 ; « la plus maigre »
  codée « la première non tenue » ; « les plus fortes » lues « les plus proches »). Sans effet sur l'issue mesurée (aucune
  calcite n'est vue sans l'Œil), mais le relevé de J4-47 est celui du Scripté de la fiche.
- **m6 (mineur) : reproductibilité et précision.** `--levier 1` n'applique pas le levier (le relevé `levier1` ne se refait
  qu'en éditant noir.json à la main ; les coordonnées ne sont qu'au rapport) ; « toutes les autres paires vont de 185 à
  464 » mêle le minimum des couronnes (185) et le maximum des disques (464 ; couronnes de 185 à 440, lot-l11-3.md dit
  « 202 à 464 ») ; `garder` écrase le nom de l'automate dans la ligne.

## 6. Suite complète en CI (décision 53)

Relue par `gh api repos/drake-calahan/plasmode/actions/runs?branch=j4`, puis `…/runs/<id>/jobs` et
`…/actions/jobs/<id>/logs` :

- run 50583100874 (« Vérification », push, job 156080390210, `checkout … -B j4 refs/remotes/origin/j4`, sha c96612dc…) :
  `# tests 2619`, `# pass 2613`, `# fail 6` ; échecs 526, 527, 646, 648, 649, 2424 : les six de la dette nommée ; aucun
  R2 ; J4-47 (1) à (9) : 9 « ok » ;
- run 50585957751 (push, job 156089145425, sha ce2cea27…) : mêmes nombres, mêmes six, 9 « ok » pour J4-47 ;
- run 50583105003 (pull_request, job 156080402512, « HEAD is now at 8e6911c6 Merge c96612d… into 61ab479… ») : 2619,
  2611 passent, 8 échecs : les six, J4-72 (a) (1105 ; le registre refuse le commit de fusion fabriqué par la CI, comme au
  run 50580443614) et J2-43 b (1714 ; « alloc duelMiroir : 532600 octets pour un seuil de 45836 ») ; rejoué seul au § 3.

## 7. Au directeur

1. D1 : avant de trancher le dessin du Noir (point 2 du rapport), la voie « deux Œils en chaîne » (gisement 3 → calcite
   10 → calcite 9, couronnes 119 puis 52) existe sous les règles écrites ; elle n'est pas mesurée.
2. Le départ pré-simulé ne donne **aucun Éventail ni site de delta** à la première trame (tic 1 200) sur les dix graines
   (`eventail0`, mes relevés). La chronique (« 0:00 … Éventail maturité 8 sur 10 ») et la Nécessité (carte Œil avant 2:00,
   J4-55) le supposent ; même l'Œil fait (L11-1c), le Scripté n'aurait rien à vouer. Le rapport le dit au § 3 sans le
   porter au § 9.
3. m4 : dire si l'arrêt au premier levier est accepté, ou si les leviers 2 à 4 doivent être joués après l'Œil.
4. Les points 1, 3, 4 et 5 du rapport (l'Œil, le Troc, les champs 61 et 64, l'économie) sont reproduits ou lus tels quels.

## 8. Commandes

Toutes depuis la copie propre (ou la copie jetable pour les mutations et le levier 1), sous `nice -n 19` :
`node --test tests/j4-scripte-noir.test.mjs` (à 9f255c5, 6800d60, ce2cea2) ; les essais touchés (§ 2) ;
`node tools/verif-lieux-j4.mjs --lieu noir --variante {complet,releve,sansOeil} --graines 1-10 --essai contre-…` ;
`--verdict`, `--prochain`, `--dessin` ; `node tools/verif-j4.mjs --taches` et `--codes` ; `npm run verifier` ; `gh api` (§ 6).
Les relevés de la contre-épreuve (`verif-noir-contre-*.jsonl`) ne sont pas commis ; ils se refont par ces commandes.
