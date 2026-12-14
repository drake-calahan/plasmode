# Seconde contre-épreuve de la tâche R6 du J3 (R6-1)

**Tâche éprouvée.** Les corrections de R6 après sa première contre-épreuve (contre-r6.md, commit 429489e, « non tenu » :
majeurs D1, D2, D3 ; mineurs m1, m2). Rapport de l'auteur : lot-r6.md § 8. Commits, dans l'ordre
(`git log --oneline 429489e..9c1f06c`) :
- 95548fe, essais seuls (`tests/troc.test.mjs`, `tests/troc-propose.test.mjs`, `tests/trame-rivales.test.mjs`, la fumée
  de mutations-r6 dans `tests/outils-diagnostic.test.mjs`) ; `git show --stat 95548fe` ne touche aucun fichier de `src/` ;
- 11797ff, code (`src/logique/troc.js` : la ligne du refus 32 ôtée d'`accepterTroc` ; `commandes.js` et
  `docs/v2/modele.md` suivent) ;
- 39354d7, outil (`tools/sondes/mutations-r6.mjs` : T15, T16, P8, P9) ;
- d148c05, fumée de `tools/sondes/satisfaction-s-r6.mjs` (le script est absent à d148c05 : `git ls-tree` ne le liste pas),
  puis cda9f49, la sonde ;
- 9c1f06c, rapport et registres (`lot-r6.md` § 8, `taches.md`, `criteres.json`, `criteres.md`).

Les ajouts d'essais sont des essais neufs (« … suite »), chacun avec un commentaire qui cite le défaut de contre-r6.md.
Un seul essai est refondu : la fumée de mutations-r6, dont l'assertion passe de T1–T14, P1–P7 à T1–T16, P1–P9. Son titre
est gardé, et la forme d'avant est citée dans le commentaire. Aucun essai n'est sauté, renommé ni retiré. Les six messages
de commit finissent par les deux lignes demandées.

**Cadre.** Décision 70 (f) du § 0.10 : une tâche corrigée est contre-éprouvée de nouveau avant la tâche suivante.
Décision 121 : R6, puis R7. Pour le point refusé (m1), j'ai cherché aux § 0.10 à 0.25 du cahier (décisions 66 à 128) une
décision qui trancherait la satisfaction_k pour k = S. `grep -i satisfaction` sur ces sections ne rend que deux décisions :
102 (d), qui demande à R6 de proposer une définition « au directeur avec mesures avant de coder valeurNutriment, et
[de s'arrêter] sur ce point », et 116 (b), « La satisfaction en P d'un organisme y est définie comme la moyenne sur ses
cellules ». Rien ne tranche S.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de R6.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-r6-b, à 9c1f06c : la copie propre (npm test, verifier, registres, sondes de l'auteur) ;
- /tmp/contre-r6-b-avant, à 95548fe : les essais neufs sur le code d'avant la correction ;
- /tmp/contre-r6-b-mut, à 9c1f06c : la copie jetable des mutations, une à la fois. `git status --short` est vide après
  chaque série.

Mes sondes restent au bloc-notes de la session, dossier `contre-r6-b/outils/` : `muter2.mjs` (M1 à M3 et N1a à N3 de la
première contre-épreuve, X1 à X10 à moi), `cas.mjs` (les cas A à D de la première), `casE.mjs` et `casF.mjs` (à moi).
Les relevés `npmtest.log` et `muter2.log` sont dans le même dossier. Toute durée est prise au conteneur, **sous charge**
(4 cœurs partagés), sous `nice -n 19`.

## 1. Les défauts de la première contre-épreuve

| Défaut | Reproduction rejouée | Essai avant le code | Mutation de la correction | Verdict |
|---|---|---|---|---|
| D1 (majeur), Humeur nette à v(k2) = 0 seulement | cas A sur 9c1f06c : v(P) 2, v(S) 1, y 10, Humeur +1 | code déjà juste : les essais neufs passent à 95548fe | M1 (signe) : 2 échecs sur 29, J3-27 (6) suite et J3-28 (6) suite ; X2 (valeurs de la rivale permutées dans l'échange d'accepter) : 3 sur 29 | tenu |
| D2 (majeur), fermeture non gardée | cas C sur 9c1f06c : premier accepter, Troc ; second, « pas de proposition » ; Échanges [40, −30] | code déjà juste | M3 (`fermer(P)` ôté) : 2 sur 29, J3-28 (2) suite et J3-28 (5) suite | tenu |
| D3 (majeur), accepter refusait 32 | cas D : « y changé » (21) sur 9c1f06c ; « trésor insuffisant » (32) sur 95548fe | à 95548fe : 1 échec sur 22, J3-28 (3) suite, `actual: 'trésor insuffisant'`, `expected: 'y changé'` | X1 (la ligne 32 remise avant yDe) : 1 sur 29, J3-28 (3) suite ; P9 de l'auteur, de même | tenu |
| m2 (mineur), ordre des refus éprouvé en tête | cas B : « y changé » (21) | code déjà juste | M2 (« Troc refusé » avant « y changé ») : 1 sur 29 ; X3 (paire 4), X4 (paire 2), X7 (paire 3) : 1, 2 et 1 sur 29 ; chaque fois J3-27 (5) suite | tenu |
| m1 (mineur), satisfaction_k de S | refus de l'auteur, mesure versée | — | — | refus justifié (§ 1.2) |

`git merge-base --is-ancestor 95548fe 11797ff` : vrai. La fumée de mutations-r6 échoue à 95548fe (1 sur 1, la sonde ne
porte pas encore T15) et passe à 9c1f06c.

### 1.1 D3 : la correction à la racine

Le cahier (partie 2 § 3.3, commande `accepter`) dit : « *(Reprise, M2 : `accepter` n'a pas besoin de la raison 32. y est
borné par la part du trésor du cœur qui traite […] au-dessus de 50 % de son plafond, et recalculé à l'exécution : un
trésor qui a baissé change y, d'où « y changé ».)* ». La correction ôte la ligne, sans rien ajouter. J'ai vérifié
l'argument de l'auteur sur `yDe` (troc.js l. 63 à 69) : y = min(floor(v1·x / max(1, v2)), floor(t2 − 0,5·p2)), et vaut 0
sans cœur. Un y recalculé égal au y proposé (au moins 1) est donc au plus t2 − 0,5·p2 ≤ t2. Le trésor couvre toujours
l'échange, et un trésor tombé sous y change y. La matière reste exacte (J3-28 (6), « matière exacte », passe dans la suite
complète). `commandes.js` l. 353 et `modele.md` (§ 3.26 et la table des commandes) ne listent plus 32 pour accepter.
La raison 32 reste au Troc du joueur (troc.js l. 139) et à J3-27 (8).

### 1.2 m1 : refus justifié

Trancher la satisfaction en S fixe une règle. Le § 8 du cahier dit : « Ce que le cahier ne tranche pas s'arrête au
directeur par le rapport du lot, avec une proposition. Rien ne s'invente. » Aucune décision de 66 à 128 ne tranche S
(cadre ci-dessus). L'auteur a fait ce que la décision 102 (d) demande : une proposition avec mesures. J'ai rejoué sa
sonde sur 9c1f06c, et ses chiffres reviennent à l'identique (lot-r6.md § 8.3) :
- `satisfaction-s-r6.mjs --graines 1-10 --tics 3000` (9,7 s) : joueur, 500 pouls, (a) 0,768, (b) 0,183, v_S sous (a)
  358/142/0, sous (b) 358/70/72 ; Azur, (a) = (b) = 0,25, 0/139/361 ;
- `--colonie 2,5` (12,2 s) : Azur, 473 pouls, (a) 0,674, (b) 0,365, sous (a) 2/471/0, sous (b) 2/216/255.
Au registre, J3-27 et J3-28 se lisent « passe sous réserve de 102 (d) pour k = S » (criteres.json, champ `valeur`).
Il reste un point au directeur, mais ce n'est plus un défaut de la tâche.

## 2. Mutations

**Celles de l'auteur.** `tools/sondes/mutations-r6.mjs` sur la copie jetable de 9c1f06c : 35 sur 37 prises, en
3 min 39 s. T15 (2 sur 18), T16 (1 sur 10), P8 (2 sur 12) et P9 (1 sur 8) sont prises. T3 et J1 survivent, comme
l'auteur et la première contre-épreuve l'ont dit : elles sont équivalentes.

**Celles que le cahier nomme**, rejouées par `muter2.mjs` sur troc, troc-propose, trame-rivales et carmin (29 essais) :
- N1a, y non recalculé au Troc : 2 échecs, J3-27 (4) et J3-27 (5) suite ;
- N1b, y non recalculé à accepter : 2, J3-28 (3) et J3-28 (3) suite ;
- N2, plafond de +3 ôté : 1, J3-27 (6) ;
- N3, plafond fini pour Carmin : 4, J3-20 (1), (2), (4) et (5).

**Les miennes** (même liste d'essais) :

| Mutation | Échecs | Lecture |
|---|---|---|
| X1 le refus 32 d'accepter remis avant yDe | 1, J3-28 (3) suite | prise |
| X2 accepter passe vr1, vr2 à l'échange au lieu de vr2, vr1 | 3, trame (42/43), J3-28 (6), J3-28 (6) suite | prise |
| X3 « y changé » avant « trésor insuffisant » (Troc) | 1, J3-27 (5) suite | prise |
| X4 « Humeur insuffisante » avant « pas de contact » | 2, J3-27 (5) et sa suite | prise |
| X5 accepter ne remet que `P.fin = −1` au lieu de `fermer(P)` | 0 | équivalente : `propositionOuverte`, `ecrireRelations` (troc.js l. 238), la trame d'intention (trame.js l. 562) et le fantôme (fantome.js l. 216) lisent tous `fin` d'abord |
| X6 accepter ne refuse « y changé » que si y a baissé (`y < P.y`) | 0 sur 29 ; 0 sur 117 avec les douze fichiers d'essais qui nomment le Troc ou accepter | **survit** : n1 |
| X7 « trésor insuffisant » avant « Humeur insuffisante » | 1, J3-27 (5) suite | prise |
| X8 le Troc du joueur ne refuse que si y a baissé (`y < c.y`) | 0 sur 29 ; 0 sur 117 | **survit** : n1 |
| X9 le Troc du joueur ne refuse que si y a monté | 2, J3-27 (4) et J3-27 (5) suite | prise |
| X10 accepter ne refuse que si y a monté | 2, J3-28 (3) et J3-28 (3) suite | prise |

## 3. Défaut neuf

**n1 (mineur) : « y changé » n'est éprouvé que dans un sens.** La règle est symétrique. Pour le Troc (partie 2 § 3.2) :
« s'il diffère du y envoyé, la commande est refusée « y changé » […] le joueur ne doit jamais recevoir autre chose que ce
qu'il a vu ». Pour accepter (§ 3.3) : « s'il diffère, refus « y changé » ». Or tous les essais font baisser y entre le
fantôme (ou la proposition) et l'exécution : J3-27 (4), J3-27 (5) suite (y envoyé + 1, ou 5 pour 0), J3-28 (3) et sa
suite. Les mutations X6 et X8, qui laissent passer un y qui a monté, survivent à tous les essais. Le code est juste :
- **cas F** (`casF.mjs`, sceneTroc, rivale [100, 0], joueur [20, 30], y de l'exécution 40, y envoyé 39) : « y changé »
  (21), aucun Troc. Sous X8, le Troc passe et le joueur reçoit 40 S au lieu des 39 vus.
- **cas E** (`casE.mjs`, la partie épinglée de troc-propose, joueur à [50, 45,5] jusqu'à la proposition) : la proposition
  du tic 472 demande y = 15 P. Le P du joueur monte à 60,5 avant accepter, et le code rend « y changé » (21), aucun Troc.
  Sous X6, le Troc passe et le joueur donne 30 P au lieu des 15 proposés (Échanges [40, −30]).

C'est un mineur, pour trois raisons. Le code est juste. La lettre de J3-27 (4) et de J3-28 (3) est éprouvée (« un trésor
changé »). La mutation que le cahier nomme (N1a, N1b : y non recalculé) est prise. Le défaut ne vient pas des
corrections : il est là depuis 38b4505. Ce qui est attendu : deux essais, l'un au Troc du joueur (y envoyé sous le y de
l'exécution), l'autre à accepter (trésor du joueur monté après la proposition), vus échouer sous X6 et X8. Les deux
mutations seraient versées à mutations-r6. Je propose que ce soit fait en tête de R7, qui reprend troc.js pour le Tribut,
comme les mineurs de contre-r2 l'ont été en tête de R3 (décision 102 i).

## 4. Suite, vérificateur, registres

- `nice -n 19 npm test -- --test-concurrency=2` sur 9c1f06c : **2 228 essais, 2 222 passent, 6 échouent**, en 16 min 50 s
  sous charge. Les six sont la dette : 450 coupe de tronc contournée, 451 vraie boucle, 568 exploration clairsemée, 570 et
  571 famines du tiers lointain, 2078 « trésor : à deux nutriments … base de non-régression prise à 05807ab ». Aucun échec
  d'allocation R2.
- `nice -n 19 npm run verifier` : « vérification : 224 fichiers, syntaxe correcte », code 0.
- `node tools/verif-j3.mjs --registre --cahier <cahier du J3>` : `ok: true`, 114 critères.
- `node tools/verif-j3.mjs --taches` sur 9c1f06c : `ok: false`. La seule violation est f68eda0 (L2-5, « essais avant le
  code »), antérieure à R6 ; la décision 123 (c) l'excuse à P1, qui n'est pas encore fusionné dans j3. Deux attentes : P0-2
  et la seconde contre-épreuve de R6-1, que la ligne de ce rapport lève.
- Aucun run de CI.

**Écart de méthode, déclaré.** `muter2.mjs` et le rejeu à 95548fe lancent `node --test` à sa concurrence par défaut
(3 sur ces 4 cœurs). Après la suite complète, ils ont tourné en même temps que les sondes de l'auteur. Pendant quelques
minutes, plus de 2 processus lourds ont donc tourné ensemble. Aucune mesure de temps n'en dépend : les durées citées sont
« sous charge » et ne servent à rien comparer. La suite complète a tourné seule, à 2 processus.

## 5. Verdict

**Tenu.** Les quatre corrections (D1, D2, D3, m2) sont reproduites. Chaque essai neuf est commis avant le code (ou
devant un code déjà juste) et tombe sous la mutation de sa correction. D3 est corrigé à la racine, comme le cahier le dit.
Le refus de m1 est justifié : c'est une règle, portée au directeur avec mesures, et aucune décision ne la tranche. Il ne
reste aucun défaut bloquant ni majeur. Le mineur neuf n1 est proposé en tête de R7.

**Au directeur :**
1. m1, la satisfaction_k pour k = S (102 d) : la proposition (a) de lot-r6.md § 8.4, chiffres rejoués à l'identique.
2. n1 : deux essais « y a monté » (Troc et accepter), vus échouer sous X6 et X8, en tête de R7.
3. Les points 1 à 5 du § 6 de lot-r6.md, et la lecture d'Azur à peu de cellules (§ 8.4, point 2), restent ouverts.

Environ 0,8 heure-cœur au conteneur : la suite 0,55, les mutations 0,2, le reste en sondes.
