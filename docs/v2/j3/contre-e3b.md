# Contre-épreuve du lot E3b du J3 (décision 140 c et d)

Agent des contre-épreuves : je n'ai écrit aucun commit du lot E3b. Copie propre : `git worktree add --detach /tmp/contre-e3b
f040a55` (la tête de E3b-1), et des copies jetables détachées à fb02ccb, 6b7ec12, b363f97, bf5b3b2, 4a7bfed, aa99330 et
f040a55 (deux), toutes ôtées à la fin. Toutes les mesures de temps sont prises **sous charge** (conteneur, 4 cœurs
partagés, `nice -n 19`, au plus deux processus lourds). Cahier lu : § 0.29 (décision 140), § 0.21 (120 g), § 2.4 (J3-43,
J3-59), partie 3 § 2.5 et § 2.6, § 3.2, § 3.5, § 7 (mutation nommée E3), § 8.

## 1. Verdict

**Tenu.** Chaque critère que le lot donne atteint est reproduit : J3-43 (1) à (7) avec 120 (g), les Choix tranchés de
140 (c), J3-59 (a), n1 à n4 de contre-e3.md, le Scripté du Dédale 10 sur 10 aux mêmes tics avant et après, la suite
complète (seuls les six essais de la dette échouent) et `verifier`. Chaque essai précède son code, sauf deux essais
commis après un code déjà juste, déclarés (écart 3) et vus échouer sous leur mutation. La mutation nommée E3 est prise.
Aucun défaut bloquant ni majeur. Je relève sept mineurs (n1 à n7, § 5). J3-57 (a) et 106 (g) ne sont pas faits, comme
le lot le dit.

## 2. Ce que j'ai rejoué

### 2.1 Suite complète, verifier, registres, CI

| Commande (copie propre à f040a55) | Résultat |
|---|---|
| `nice -n 19 npm test -- --test-concurrency=2` | 2 402 essais, 2 396 réussis, 6 en échec, 0 sauté, 0 à faire ; 21 min 16 s murales, processeur 66 min 22 s (sous charge). Les six : `not ok 476`, `477` (coupe de tronc contournée, vraie boucle), `596` (exploration clairsemée), `598`, `599` (famines du tiers lointain), `2234` (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun échec d'allocation R2. |
| `nice -n 19 npm run verifier` | « vérification : 227 fichiers, syntaxe correcte », code 0, 5,1 s |
| `node tools/verif-j3.mjs --taches` | `ok: true`, `violations: []` ; attente « E3b-1 : aucune contre-épreuve inscrite » (levée par la ligne de cette contre-épreuve) |
| `node tools/verif-j3.mjs --registre` | `ok: true`, 114 critères |
| CI de f040a55, run 49549108753, job 152558203071 (journal lu par `gh api …/actions/jobs/152558203071/logs`) | `# tests 2402`, `# pass 2396`, `# fail 6`, `# skipped 0`, `# todo 0` ; les mêmes six (476, 477, 596, 598, 599, 2234) ; code 1 à cause d'eux seuls |

`git diff aa99330 f040a55 -- tests` ne contient ni `.skip`, ni `.only`, ni `todo` ; `-- src` ni `Math.random` ni `Date`.

### 2.2 L'ordre essai, puis code (git log -p, 13 commits, rejoué dans des copies jetables)

Les commits d'essais fb02ccb, 6b7ec12, b363f97, bf5b3b2, f5ad5a6, 4a7bfed et 47c8415 ne touchent que `tests/` ; les
commits de code 0c88671 et 558c58d ne touchent aucun essai.

| Commit | Ma commande | Résultat |
|---|---|---|
| fb02ccb | `node --test --test-name-pattern='J3-43\|140 \(c\)\|7 bis\|7 ter' tests/pioche-acte2.test.mjs tests/campagne-acte2.test.mjs tests/politique-dedale.test.mjs` | `# pass 0`, `# fail 11` |
| 6b7ec12 | même chose, motif `codes des événements\|codes neufs\|boucles des outils`, trame-format, trame-j2, pioche-acte2 | `# pass 0`, `# fail 3` (« Cannot find module …/tools/automates/pioche-passable.mjs », les deux tables) |
| b363f97 | `--test-name-pattern='dedale-pioche-e3b' tests/outils-diagnostic.test.mjs` | `# pass 0`, `# fail 1` |
| bf5b3b2 | `node --test tests/marques-acte2.test.mjs` | `# fail 1` par chargement (« does not provide an export named 'noterRaidFini' ») ; avec une souche vide `export function noterRaidFini() {}` ajoutée à marques.js : `# pass 0`, `# fail 8`, sur les assertions de chaque essai |
| f5ad5a6 (n2) | X1 posée à la main (`lireV2` : `g0 > GREFFE_BLOC_MAX \|\| g1 > GREFFE_BLOC_MAX` devient `>=`), `--test-name-pattern='n2 de contre-e3'` | `not ok 1`, `error: 'campagne : cases de greffe 7, 7 dans le bloc (0 à 7)'`, `# fail 1` |
| 4a7bfed | `--test-name-pattern='mutations-e3b' tests/outils-diagnostic.test.mjs` | `# pass 0`, `# fail 1` |
| 47c8415 (fait 18) | F18 par la sonde (§ 3.1) | prise, 1 échec sur 2 |

Les refontes de 6b7ec12 (trame-format « codes des événements », trame-j2 « codes neufs ») citent leur forme d'avant
(« la table close sur raidFini: 41 », « assert.equal(Object.keys(F.EVENEMENTS).length, 56) ») et ajoutent seulement
piochePassee 58, code donné par le § 3.2 du cahier (« 58 piochePassee »).

### 2.3 Le Scripté du Dédale (140 c : 10 sur 10 avant et après)

`nice -n 19 node tools/verif-dedale.mjs --variante complet --graines 1-10 --sortie …`, une fois dans une copie à aa99330
(avant), une fois à f040a55 (après), 42,0 s et 43,8 s murales sous charge :

- avant : 10 victoires sur 10, tics 5770, 6130, 6150, 5760, 6440, 6230, 6240, 5900, 7100, 6230 ; `pioche: 1` dans les
  commandes de chaque partie ;
- après : 10 sur 10, les mêmes tics ; aucune commande pioche ;
- tous les champs des 20 lignes sont égaux un à un (lieu, tics, issue, ticGagne, avancement, score, trésor, prélèvement,
  cellulesFin, matière…), sauf `commandes` et `empreinteFin` : la pioche du J2 ouverte à la victoire (et sa carte) n'existe
  plus, ce que le rapport dit ;
- `node tools/verif-dedale.mjs --verdict` sur la sortie d'après : `"passe":true`, `"tient":{"j368":true}`, médiane 6190,
  max 7100.

`nice -n 19 node tools/sondes/dedale-pioche-e3b.mjs --graines 1-10` (46,7 s sous charge) : 10 victoires sur 10, aux mêmes
tics ; une pioche passable n° 1 (4 cartes) au milieu du lieu dans chaque partie, aux tics 2459, 2579, 2339, 2579, 2399,
2819, 2459, 2399, 2759, 2639, au tic de la première marque (le fait 9) ; la carte 0 prise au tic suivant ; aucune
expression payée ; compte final 3 (2 pour les graines 6 et 9). Égal au § 3 de lot-e3b.md.

## 3. Mutations

### 3.1 La sonde du lot

`nice -n 19 node tools/sondes/mutations-e3b.mjs /tmp/ce3b-mut` (copie jetable de f040a55), 37,3 s sous charge :
**17 prises sur 17**, aux comptes de lot-e3b.md § 5.3. La **mutation nommée E3** du cahier (§ 7, « marquesDepuisPioche
remis à 0 au changement de lieu ») est prise par campagne-acte2 « J3-43 (7) » ; E3b aussi ; P1 par « J3-43 (3) » ; P2,
P3, P5 par « J3-43 (1) » ; P4 par marques-acte2 ; P6 2 sur 3 et O1 1 sur 3 par les essais « 140 (c) » ; F18 1 sur 2 ;
F19 à F23 chacune par l'essai de son fait.

### 3.2 Les miennes (copie jetable de f040a55, une à la fois, fichier rendu ensuite ; 3 min 35 s et 2 min 6 s sous charge)

| Id | Genre | Mutation | Essais lancés | Verdict |
|---|---|---|---|---|
| C3 | ordre | regles.js : `ouvrirPiocheDue` avant `evaluerMarques` à la fin du pouls | pioche-acte2 | prise, « J3-43 (1) » |
| C4 | oubli d'état | pioche.js, Passer : `Pi.etat = FERMEE` ôté (la pioche reste à l'état 3) | pioche-acte2 | prise, « J3-43 (3) » |
| C6 | oubli d'état | pioche.js : `S.ouvertes++` ôté (numéro 0) | pioche-acte2 | prise, 3 essais |
| C8 | oubli | pioche.js : la pioche due ouverte malgré une expression en attente | pioche-acte2 | prise, « J3-43 (2) » et « gardée » |
| C9 | oubli | partie.js : la pause à l'état 3 ôtée | pioche-acte2 | prise, 3 essais |
| C10 | contrôle du Choix E3b-3 | partie.js : la pause aussi à l'état 1 | sauvegarde-j2 | prise : « J2-46 : dans chaque lieu, 10 tics tirés … 600 tics rejoués, même empreinte » échoue, comme le rapport le dit |
| C11 | oubli d'état | marques.js : `F.organesRonde &= actif` ôté | marques-acte2 | prise, 2 essais du fait 18 |
| C1 | signe | troc.js : `noterDon(monde, -net)` au Troc | marques-acte2, troc, tribut-pacte, troc-propose | **survit**, 42 sur 42 (n1) |
| C2 | oubli | troc.js : `noterDon(monde, net)` ôté au Troc | les mêmes | **survit**, 42 sur 42 (n1) |
| C5 | ordre | trame.js : piocheOuverte, a2 et a3 échangés | pioche-acte2, trame-j2, trame-format, trame, arene-j2, pioche | **survit**, 56 sur 56 (n2) |
| C12 | oubli | commandes.js : `pioche` acceptée à l'état 1 seulement | les 11 fichiers d'essais qui soumettent `type: 'pioche'` | **survit**, 157 sur 157 (n3) |
| C7 | comparaison | pioche.js : 5 cartes si perte `>` 0,4 au lieu de `>=` | pioche-acte2, pioche | **survit**, 18 sur 18 (n4) |

Les trois mutations demandées (signe, ordre, oubli d'état) sont prises sous les formes C3, C4, C6, C11 ; les survivantes
C1, C2, C5, C7 et C12 sont des mineurs d'essai (§ 5) : aucune ne touche un critère donné atteint par sa mesure écrite.

## 4. Lecture du diff (aa99330..f040a55, 32 fichiers)

- **Données des lieux** : `git diff aa99330 f040a55 --stat -- src/logique/lieux/` ne montre que regle.js ; aucun JSON de
  lieu ne change. Les six lieux du cahier ont `"pioche": true` (l. 4750, 5734), donc compter les marques des seuls lieux à
  pioche (`compterMarque`) ne retire rien.
- **Règles neuves** : aucune hors de la conception et du cahier. Les lectures non écrites vont au directeur comme Choix
  E3b-1 à E3b-6 (numéro de pioche, état après Passer, pause, valeur nette du fait 22, tic des faits 21 à 23, ronde du
  fait 18). E3b-3 est vérifié par C10.
- **Écran** : politique-dedale ne lit que la trame (`vue.pioche[PI_ETAT]`, `PI_PASSABLE` de lecteur-trame.js) ;
  `prendrePiochePassable` lit le monde, mais c'est un outil (tools/automates), hors de l'interface.
- **Déterminisme** : tirages par `hash32(graine, rang, 8·numero + i)` et `hash32(graine, rang, 100 + numero)` ; état neuf
  déclaré dans `etatMondeJ2` (`pioches`) et `etatOrganismeJ2` (`faitsII`) ; J2-45 et les empreintes passent à la suite.
- **Allocations** : `ouvrirPiocheActeII` crée trois tableaux, mais au tic où elle publie `piocheOuverte` (« hors des
  événements ») ; `finDePoulsII`, `noterDon`, `noterRaidFini`, `noterFusion` n'allouent rien.
- **Relevés** : les chiffres de lot-e3b.md § 3 et § 5 que j'ai rejoués (suite, Dédale avant et après, sonde, mutations)
  sont égaux aux miens ; aucun n'est recopié d'un autre lot.

## 5. Mineurs (aucun bloquant, aucun majeur)

- **n1 (essai manquant, fait 22)** : la moitié Troc du fait 22 n'a pas d'essai. C1 (`noterDon(monde, -net)`) et C2
  (l'appel ôté au Troc) survivent sur marques-acte2, troc, tribut-pacte et troc-propose (42 sur 42). L'essai du fait 22
  ne joue que des Tributs. Le signe du Choix E3b-4 (« un Troc défavorable fait baisser le cumul ») n'est donc vérifié par
  rien. **Attendu** : un essai du fait 22 par Trocs (un Troc net positif qui atteint 60, un Troc défavorable qui fait
  baisser le cumul), vu échouer sous C1 et C2.
- **n2 (essai faible, trame)** : l'essai J3-43 (1) lit `piocheOuverte` dans la trame avec a2 = 1 (passable) et a3 = 1
  (numéro) ; les deux valeurs sont égales, et l'échange de a2 et a3 (C5) survit sur six fichiers (56 sur 56).
  **Attendu** : lire une pioche n° 2 dans la trame (ou une première pioche a2 = 0, a3 = 0 à côté d'une passable).
- **n3 (chemin sans essai)** : le changement de commandes.js (`pioche` acceptée à l'état 3) n'est exercé par aucun essai :
  tous passent par `choisirCarte` / `appliquerChoix`, qui appellent `piocher` sans commandes.js. C12 survit sur les onze
  fichiers d'essais qui soumettent `type: 'pioche'` (157 sur 157). **Attendu** : un essai qui soumet
  `{ type: 'pioche', passer: true }` par `soumettre` à l'état 3, ou la ligne retirée si le chemin est mort.
- **n4 (borne)** : J3-43 (5) pose la perte à 0,4 « par excès » (boucle `pic *= 1 + 1e-15`) ; `>=` devenu `>` (C7)
  survit. La borne « 40 % : 5 cartes » n'est pas jouée à l'égalité. Mineur, la partie 3 § 2.5 dit « atteint 40 % ».
- **n5 (commentaire périmé, déclaré)** : l'en-tête de tests/pioche-acte2.test.mjs dit encore « aucune partie de l'acte II
  n'ouvre encore une pioche passable (état 3 : lot E3) » (lot-e3b.md § 4 et écart 4).
- **n6 (relevé)** : lot-e3b.md (« comme 140 l'autorise ») et le rapport de l'agent donnent l'arrêt après J3-59 (a) comme
  permis par 140 ; le texte de 140 (c) donne un ordre (J3-43, J3-59 a, J3-57 a, 106 g) et ne parle pas d'arrêt. L'arrêt
  propre a un précédent (E3, E4b, I3), mais c'est au directeur de le dire, comme contre-e3.md § 6.
- **n7 (contrat § 3.5)** : le § 3.5 du cahier (l. 4491) met `donNet`, `numeroPioche`, `piocheDue` dans
  `etatJ2.evolution`. La décision 140 (c) déplace le compte des pioches sous `monde.etatJ2` ; le lot met aussi les suivis
  des faits 18 à 23 sous une clé neuve `org.etatJ2.faitsII` (corps.js, même raison J2-45) et n'a ni `numeroPioche` ni
  `piocheDue` (le numéro est `pioches.ouvertes`, « due » se recalcule). C'est raisonnable, mais ce n'est pas écrit comme
  un écart au contrat dans lot-e3b.md § 7. **Attendu** : l'écart déclaré, ou un Choix au directeur.

## 6. Au directeur (rien n'est tranché ici)

- Les Choix E3b-1 à E3b-6 du lot (lot-e3b.md § 6) ; E3b-3 est confirmé par C10 (la pause à l'état 1 rompt J2-46).
- L'arrêt du lot après J3-59 (a) (n6) : J3-57 (a) et 106 (g) restent à faire.
- n1 à n4 et n7 vont au lot qui reprendra J3-57 (a), essai d'abord, chacun vu échouer sous sa mutation (C1, C2, C5, C12,
  C7).

## 7. Copies

Toutes les copies jetables (`/tmp/ce3b-*`) et la copie propre sont ôtées par `git worktree remove --force` à la fin.
