# Lot E3b du J3 : les pioches de l'acte II et les faits 18 à 23 (décision 140 c et d)

Tâche E3b-1, agent du lot E3b. Cahier du J3, § 0.29 (décision 140, points c et d). Sur `j3`, à partir de `aa99330`.
Premier commit du lot : `e90e187` (budget, projection écrite avant toute mesure). Aucune poussée vers `essais/**` ni
`batteries/**`, aucun run de CI (budget.md, ligne E3b). Toutes les mesures de temps sont prises **sous charge**
(conteneur, 4 cœurs partagés, `nice -n 19`, au plus deux processus lourds).

En bref :

- **J3-43 avec 120 (g)** est fait, avec les Choix tranchés en 140 (c). Le compte vit sous `monde.etatJ2.pioches`. La
  pioche due s'ouvre à la fin du pouls, en pause et passable. [Passer] est accepté à la pioche passable et refusé à la
  première pioche. L'événement `piochePassee` a le code 58.
- **J3-59 (a)** est fait : les faits 18 à 23 de l'acte II, dans marques.js.
- **n1 à n4 de contre-e3.md** sont faits (140 d).
- **J3-57 (a) (ambitions) et 106 (g) (versos des dos d'allèles) ne sont pas faits.** Le lot s'arrête proprement après
  J3-59 (a), comme 140 l'autorise. Les mineurs n1 à n4 sont faits avant l'arrêt parce qu'ils sont petits et
  indépendants (§ 4).
- Le Scripté du Dédale, graines 1 à 10, reste à **10 victoires sur 10**, avec les mêmes tics de victoire avant J3-43,
  après J3-43 et après J3-59 (a).
- La sonde `tools/sondes/mutations-e3b.mjs` prend **17 mutations sur 17**, dont la mutation nommée E3. F18 survivait à
  la première lecture, et un essai neuf la prend (47c8415).

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`)

| Commit | Genre | Objet |
|---|---|---|
| e90e187 | registre | ligne E3b de budget.md, projection écrite avant toute mesure |
| fb02ccb | essais | J3-43 (1) à (7), 120 (g), 140 (c) ; politique-dedale (7 bis) et (7 ter) ; vus en échec |
| 6b7ec12 | essais | refontes : « codes des événements » (trame-format) et « codes neufs » (trame-j2), formes d'avant citées ; boucles des outils à la pioche passable ; vus en échec |
| b363f97 | essai | fumée de tools/sondes/dedale-pioche-e3b.mjs ; vue en échec (sonde absente) |
| 0c88671 | code | J3-43 : pioche.js, corps.js, marques.js, regles.js, lieux/regle.js, commandes.js, partie.js, campagne.js, trame, politique-dedale.js, tools/automates/pioche-passable.mjs, la sonde |
| bf5b3b2 | essais | J3-59 (a), tests/marques-acte2.test.mjs (8 essais) ; vus en échec |
| 558c58d | code | J3-59 (a) : marques.js, corps.js (org.etatJ2.faitsII), carmin.js, troc.js, fusion.js |
| f5ad5a6 | essai | n2 : aller-retour du bloc avec les greffes [7, 7] et une greffe 7 en attente ; passe au code, vu échouer sous X1 |
| 6a25b0b | docs | n1 (relevé de fcc838c), n3 (ordre de 120 f), n4 (commentaire de SO_VIVANT) |
| 4a7bfed | essai | fumée de tools/sondes/mutations-e3b.mjs ; vue en échec (sonde absente) |
| 0da94b6 | outil | tools/sondes/mutations-e3b.mjs |
| 47c8415 | essai | fait 18 : la ronde se remet à neuf ; passe au code, vu échouer sous F18 |

S'y ajoute le commit de ce rapport et des registres.

### 1.2 Vus échouer avant le code (ou sous la mutation qu'ils nomment)

- **fb02ccb** (`node --test --test-name-pattern='J3-43|140 \(c\)|7 bis|7 ter' tests/pioche-acte2.test.mjs
  tests/campagne-acte2.test.mjs tests/politique-dedale.test.mjs`) : `# pass 0`, `# fail 11`. Parmi les erreurs :
  « undefined !== 6 » (MARQUES_PAR_PIOCHE absent), « Cannot set properties of undefined (setting
  'marquesDepuisPioche') », « PIOCHE.ouvrirPiocheActeII is not a function », et pour (7 ter) « 0 !== 1 ».
- **6b7ec12** : dans une copie détachée à fb02ccb, avec les essais copiés (`--test-name-pattern='codes des
  événements|codes neufs|boucles des outils'`), `# pass 0`, `# fail 3`. Les erreurs : « Cannot find module
  '…/tools/automates/pioche-passable.mjs' », la table sans piochePassee, et « 56 !== 57 ».
- **b363f97** : dans une copie détachée, `# pass 0`, `# fail 1` (la sonde n'existe pas).
- **bf5b3b2** (`node --test tests/marques-acte2.test.mjs`) : `# pass 0`, `# fail 1`. L'erreur : « SyntaxError: The
  requested module '../src/logique/evolution/marques.js' does not provide an export named 'noterRaidFini' ».
- **f5ad5a6** passe au code (1 sur 1). Sous X1, appliquée dans une copie détachée (lireV2 : `g0 > GREFFE_BLOC_MAX ||
  g1 > GREFFE_BLOC_MAX` devient `>=`), il donne `not ok 1` avec `error: 'campagne : cases de greffe 7, 7 dans le bloc
  (0 à 7)'`, puis `# pass 0`, `# fail 1`.
- **4a7bfed** : dans une copie détachée sans la sonde, `not ok 1 - fumée : tools/sondes/mutations-e3b.mjs (lot E3b) …`,
  puis `# pass 0`, `# fail 1`.
- **47c8415** passe au code (1 sur 1). Sous F18 : `1 échec(s) sur 2 — prise ; not ok 2 - J3-59 (a), fait 18 : la ronde
  se remet à neuf …`.

### 1.3 J3-43 et 120 (g) : les pioches de l'acte II

- **Le compte.** Le compte est `monde.etatJ2.pioches = { marquesDepuisPioche, ouvertes, passees }`, avec des clés
  neuves au niveau du monde. Les clés neutres à 0 laissent les empreintes du J2 inchangées (J2-45). `compterMarque`
  (marques.js, dans `attribuer`) ajoute 1 à chaque marque du joueur à l'acte II.
- **L'ouverture.** `ouvrirPiocheDue` est appelée par regles.js à la fin du pouls, après evaluerMarques. Elle n'ouvre la
  pioche que si quatre conditions tiennent : on est à l'acte II, le lieu a une pioche, le compte vaut au moins 6, aucune
  expression n'attend et aucune pioche n'est ouverte. Le compte perd alors 6. `ouvrirPiocheActeII` fait 4 cartes, et 5
  si la perte de biomasse atteint 0,4. La 4e carte est la greffe d'une souche touchée, si elle n'est pas acquise, tirée
  par hash32(graine, rang, 100 + numéro). Les autres cartes sont tirées sans remise par hash32(graine, rang, 8·numéro +
  i) parmi les allèles du lot non acquis et non portés, puis parmi les acquis non portés. La pioche passe à l'état 3
  (PI_PASSABLE) et publie `piocheOuverte { cartes, passable: 1, numero }`.
- **Passer.** `pioche { passer }` est accepté à l'état 3. Il publie `piochePassee { numero }` (code 58), ajoute 1 à
  passees et remet la pioche à l'état 0. Il ne donne aucune marque. Passer est refusé « invalide » à la première pioche
  (état 1, La lampe).
- **À la victoire d'un lieu de l'acte II.** lieux/regle.js appelle `ouvrirPiocheDue` et non plus `ouvrirPioche`. Une
  pioche due pendant qu'une expression attend est gardée : le compte passe au lieu suivant. campagne.js (porterActeII)
  porte le compte de `monde.etatJ2.pioches`, et partie.js (appliquerPorte) le relit.
- **La pause.** avancerPartie s'arrête après le tic qui ouvre une pioche à l'état 3. L'état 1 garde sa forme d'avant
  (Choix E3b-3).
- **140 (c), les outils.** politique-dedale prend la carte 0 à l'état 3 comme à l'état 1.
  `tools/automates/pioche-passable.mjs` (`prendrePiochePassable`) tourne après l'automate dans tools/arene.mjs,
  arene-acte2.mjs et verif-dedale.mjs.
- **La trame.** piocheOuverte : a2 vaut passable, a3 le numéro. piochePassee : a1 vaut le numéro. docs/v2/trame.md est
  mis à jour.

### 1.4 J3-59 (a) : les faits 18 à 23

- FAITS vaut 24. Les catégories des faits 18 à 23 sont 6, 6, 5, 1, 2, 2 (Organes, Organes, Habitude, Vaillance,
  Alliance, Alliance), et l'essai vérifie que CATEGORIE_FAIT[f] + 1 égale le code CATEGORIES_MARQUE.
- Les faits 18 à 20 se lisent à la fin du pouls (finDePoulsII) :
  - 18 : un site d'organe est actif à chaque fin de pouls d'une ronde entière de 1 800 tics ;
  - 19 : trois vocations différentes ont été actives dans le lieu ;
  - 20 : hab ≥ 0,8 sur au moins 20 cellules.
- Les faits 21 à 23 sont notés au tic de l'événement par un drapeau d'organisme. Les drapeaux sont dans
  `org.etatJ2.faitsII`, une clé neuve, et l'acte du joueur est levé :
  - 21 : `noterRaidFini`, juste après `raidFini` dans carmin.js, quand le raid est sauvé avec moins de 5 pertes ;
  - 22 : `noterDon`, dans troc.js, après `troc` (valeur vr1·x − vr2·y) et après `tribut` (valeur v·x). Le cumul du lieu
    doit atteindre au moins 60 ;
  - 23 : `noterFusion`, dans fusion.js.
- Les règles d'attribuer s'appliquent comme avant : le fait doit être offert par le lieu, il ne compte qu'une fois par
  lieu, une catégorie compte au plus 3 faits, et rien ne compte en ronde 1. Le profil ne compte pas Organes, qui n'y a
  pas de place. Les marques de l'acte II comptent pour la pioche.

### 1.5 n1 à n4 de contre-e3.md (140 d)

- **n1.** lot-e3.md (§ 1.1, § 1.2 et § 5.1) et la ligne E3-1 de taches.md disent maintenant « vu en échec avec
  campagne.js de la version 2 seul ». L'essai n'est pas touché.
- **n2.** L'essai f5ad5a6 couvre les greffes [7, 7] et [0, 7], et une greffe 7 en attente en case 0 et en case 1. Il
  est vu échouer sous X1.
- **n3.** La ligne E3-1 dit maintenant que le contrôle de 120 (f) vient « après « site pas mûr » et après « invalide » »
  (vouer.js l. 36 et 41).
- **n4.** SO_GREFFES et son commentaire passent au-dessus du commentaire de l'état du champ 23. Ce commentaire revient
  ainsi à SO_VIVANT. Aucune valeur ne change.

## 2. État des critères

| Critère | État | Preuve |
|---|---|---|
| J3-43 (1) à (7) | tenu | pioche-acte2 13 sur 13 et campagne-acte2 « J3-43 (7) » à 0c88671 ; suite complète (§ 5.4) |
| 120 (g) Passer | tenu | J3-43 (3) ; mutation P1 prise |
| 140 (c) | tenu | trois essais « 140 (c) » de pioche-acte2, politique-dedale (7 bis) et (7 ter) ; P6 et O1 prises |
| J3-59 (a) | tenu | marques-acte2 9 sur 9 ; F18 à F23 prises |
| n1 à n4 | faits | f5ad5a6, 6a25b0b |
| J3-57 (a) | **non fait** | § 4 |
| 106 (g) | **non fait** | § 4 |
| Scripté du Dédale | 10 sur 10, mêmes tics | § 5.1 |

## 3. La pioche passable dans le Dédale (sonde)

`nice -n 19 node tools/sondes/dedale-pioche-e3b.mjs --graines 1-10` (compte porté 5, 48,8 s murales sous charge) donne
**10 victoires sur 10, aux mêmes tics que sans pioche** : 5770, 6130, 6150, 5760, 6440, 6230, 6240, 5900, 7100, 6230.
Dans chacune des 10 parties, une pioche passable n° 1 s'ouvre au milieu du lieu, à la première marque (le fait 9). Elle
s'ouvre aux tics 2459, 2579, 2339, 2579, 2399, 2819, 2459, 2399, 2759 et 2639. La carte 0 est prise au tic suivant, et
la partie reprend dans les 10 parties. Aucune expression n'est payée avant la victoire (colonne « expressions — ») : la
carte attend. Le compte final vaut 3, et 2 pour les graines 6 et 9.

## 4. Non fait

- **J3-57 (a), les ambitions.** Rien n'est fait. Il faudrait la commande `ambition` (ajoutée à NOTION_DE_COMMANDE, avec
  un cas dans A1 (8), décision 90 e), le champ 42, les événements 56 et 57, le tirage et la tenue. Ce lot n'a écrit
  aucun essai pour elles.
- **106 (g), les versos des dos d'allèles.** Rien n'est fait.
- L'en-tête de tests/pioche-acte2.test.mjs dit encore « aucune partie de l'acte II n'ouvre encore une pioche passable
  (état 3 : lot E3) ». Ce n'est plus vrai depuis 0c88671. Je n'ai pas touché ce commentaire d'essai ; il est à
  corriger avec J3-57 (a).

## 5. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, sous charge)

### 5.1 Scripté du Dédale, `nice -n 19 node tools/verif-dedale.mjs --variante complet --graines 1-10`

| Lecture | Résultat | Temps (murales, sous charge) |
|---|---|---|
| avant J3-43 (aa99330 et les essais) | 10 sur 10 ; tics 5770, 6130, 6150, 5760, 6440, 6230, 6240, 5900, 7100, 6230 ; commande pioche 1 par partie | 44,5 s |
| après J3-43 (0c88671) ; `--verdict` | 10 sur 10, mêmes tics ; J3-68 tient ; commande pioche 0 par partie | 42,75 s |
| après J3-59 (a), code de 558c58d ; `--verdict` | 10 sur 10, mêmes tics ; `"passe":true`, `"tient":{"j368":true}`, médiane 6190, max 7100 | 48,9 s |

Après J3-43, il n'y a plus de commande pioche à la victoire : le compte porté neutre (0) ne fait aucune pioche due.

### 5.2 Essais ciblés

| Commande | Résultat |
|---|---|
| `node --test tests/pioche-acte2.test.mjs` (à 0c88671) | 13 réussis, 0 en échec |
| 16 fichiers voisins de J3-43 (à 0c88671 ; liste dans le message du commit) | 187 réussis, 0 en échec |
| `node --test tests/sauvegarde-j2.test.mjs` (J2-46, à 0c88671) | 11 réussis, 0 en échec |
| `nice -n 19 node --test --test-concurrency=2` sur campagne-acte2, carmin, frontiere, fusion, journaux-j2, marques, organes-e4b, organes, raid, sauvegarde-j2, sauvegarde, sel-habituation, tribut-pacte, troc-propose, troc, pioche-acte2 (code de 558c58d) | 206 réussis, 0 en échec, 221,7 s |
| `node --test tests/marques-acte2.test.mjs` (à 47c8415) | 9 réussis, 0 en échec |

### 5.3 Mutations : `nice -n 19 node tools/sondes/mutations-e3b.mjs /home/user/e3b-mut`

Les mutations tournent une à une dans une copie jetable (`git worktree add --detach`), puis la copie est ôtée.

- À 0da94b6 : 16 prises sur 17, en 40,3 s. **F18 survit** (0 échec sur 1) : l'essai du fait 18 ne jouait jamais une
  ronde entière après une ronde manquée.
- Après l'essai 47c8415, à 47c8415 : **17 prises sur 17**, en 43,7 s (code 0).

| Mutation | Essais qui la prennent |
|---|---|
| E3 (nommée : marquesDepuisPioche remis à 0 au changement de lieu), E3b (le compte porté non relu) | campagne-acte2 « J3-43 (7) » |
| P1 (Passer accepté à la première pioche) | pioche-acte2 « J3-43 (3) » |
| P2 (le compte non diminué), P3 (5 marques), P5 (pas d'ouverture à la fin du pouls) | pioche-acte2 « J3-43 (1) » |
| P4 (compterMarque non appelée) | marques-acte2 « les marques de l'acte II comptent pour la pioche » |
| P6 (la pioche du J2 sans condition à la victoire) | pioche-acte2 « 140 (c) », 2 sur 3 |
| O1 (la boucle des outils ne prend pas la pioche passable) | pioche-acte2 « 140 (c) … boucles des outils » |
| F18 à F23 (ronde jamais remise à neuf, 2 vocations, 19 cellules, noterRaidFini ôtée, 5 pertes admises, Tribut non compté, seuil 40, noterFusion ôtée) | marques-acte2, l'essai de chaque fait |

`node tools/sondes/mutations-e3b.mjs . --verifier` trouve les 17 motifs une fois chacun. La fumée (outils-diagnostic)
passe : 1 sur 1.

### 5.4 Suites

- `nice -n 19 npm test -- --test-concurrency=2`, à 47c8415, avec ce rapport et les registres écrits : **2 402 essais,
  2 396 réussis, 6 en échec**, en 21 min 24 s murales (processeur 66 min 22 s, système 2 min 48 s), sous charge. Les six
  échecs sont ceux de la dette, et seulement eux : `not ok 476` et `477` (coupe de tronc contournée, vraie boucle), `596`
  (exploration clairsemée), `598` et `599` (les deux famines du tiers lointain), `2234` (« trésor : à deux nutriments …
  base de non-régression prise à 05807ab »). Aucune allocation R2 n'a échoué.
- `nice -n 19 npm run verifier` : code 0, en 5,8 s ; « vérification : 227 fichiers, syntaxe correcte ».

## 6. Au directeur

Rien n'est tranché ici.

- **Choix E3b-1 (numéro de la pioche).** Le numéro d'une pioche de l'acte II est le nombre de pioches ouvertes dans le
  lieu (`pioches.ouvertes`), compté à partir de 1. Il entre dans le tirage : hash32(graine, rang, 8·numéro + i) pour les
  cartes, et 100 + numéro pour la greffe. Une autre lecture serait un numéro sur toute la campagne. Celle-ci est
  proposée parce que le rang sépare déjà les lieux.
- **Choix E3b-2 (Passer).** Une pioche passée revient à l'état 0 (fermée), avec le focus à −1. Les 6 marques sont
  dépensées à l'ouverture, qu'on prenne ou qu'on passe.
- **Choix E3b-3 (la pause).** Seul l'état 3 arrête avancerPartie dans la boucle. Arrêter aussi l'état 1 rompait les
  reprises de J2-46 (« dans chaque lieu … 600 tics rejoués » échouait à La lampe, au tic 3981). L'état 1 garde donc sa
  forme d'avant.
- **Choix E3b-4 (fait 22, la valeur nette donnée).** C'est la valeur que l'Humeur lit : vr1·x − vr2·y pour un Troc,
  v·x pour un Tribut, cumulée dans le lieu. Un Troc où le joueur reçoit plus qu'il ne donne fait donc baisser le
  cumul. Je le propose pour que le fait 22 et l'Humeur disent la même chose.
- **Choix E3b-5 (faits 21 à 23 au tic de l'événement).** Un drapeau d'organisme est posé et l'acte du joueur est levé.
  La marque tombe au tic de raidFini, du don ou de la fusion, pas à la fin du pouls suivant. C'est la forme des faits
  de l'acte du joueur au J2 (Dévorer, Épargner).
- **Choix E3b-6 (fait 18, la ronde).** La ronde se compte comme pour les faits 10 et 12 : elle repart à 1 au tic ≡ 59
  (mod 1 800), et le fait se lit au tic ≡ 1 799. Une fin de pouls sans organe actif fait manquer la ronde.
- **Limite de l'essai du fait 21.** Il appelle `noterRaidFini` directement. Il vérifie dans la source de carmin.js, par
  une expression régulière, que l'appel suit `publier(monde, 'raidFini', …)`. Aucun raid n'est joué jusqu'au bout dans
  l'essai. La mutation F21 (l'appel ôté) est quand même prise.
- **Le Dédale.** Avec un compte porté de 5, la pioche passable du Dédale s'ouvre à la première marque, et le Scripté
  prend la carte 0. Aucune expression n'est payée avant la victoire, et les tics de victoire ne changent pas (§ 3).
- **À reprendre :** J3-57 (a) et 106 (g), dans un lot suivant.

## 7. Écarts

1. Le lot s'arrête après J3-59 (a), comme 140 le permet. Les mineurs n1 à n4 sont faits avant J3-57 (a) et 106 (g),
   alors que 140 (d) les met après.
2. 6b7ec12 refond deux essais de codes d'événements, trame-format « codes des événements » et trame-j2 « codes
   neufs ». Les formes d'avant sont citées en commentaire. Les essais refondus sont vus en échec avant le code et commis
   seuls.
3. Deux essais sont commis après leur code : f5ad5a6 (n2) et 47c8415 (fait 18). Ils couvrent du code déjà écrit et
   sont vus échouer sous la mutation qu'ils nomment, X1 et F18. C'est la forme d'ad74076 au lot R9c.
4. Le commentaire d'en-tête de tests/pioche-acte2.test.mjs est périmé (§ 4).

## 8. Registres

- taches.md : la ligne E3b-1. `node tools/verif-j3.mjs --taches` donne `ok: true`, `violations: []`, et l'attente
  « E3b-1 : aucune contre-épreuve inscrite ».
- budget.md : la ligne E3b, avec sa partie mesurée.
