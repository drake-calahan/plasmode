# Contre-épreuve du lot L2 du J3, tâche 3 (Le dédale, vérification)

**Tâche éprouvée.** Lot L2, tâche 3 (cahier du J3, § 0.20, décisions 109 D9 et 111 ; § 0.21, décisions 112 et 114 ;
partie 4, § 3.5 et § 8.1) : vérification du Dédale sur le lieu adopté par L2D (J3-70, J3-73 a, b et c sur 1 à 20, J3-74
sur 1 à 20, nécessité), suivi des culs-de-sac et publication dans `tools/verif-dedale.mjs`, sonde
`tools/sondes/mutations-l23.mjs`. Rapport de l'auteur : `docs/v2/j3/lot-l2-3.md`. Commits, dans l'ordre
(`git log --oneline 64fc1e9..ffa99bc`) : f654707 (essais), 01e9f05 (code), 4f2fe7e (essai), 0be5773 (code), ffa99bc
(rapport, relevés, registres). Les cinq titres commencent par « v2 : » ; les deux dernières lignes non vides de chaque
message ont la même empreinte md5 (cf2c2497) que les deux lignes demandées, 5 sur 5. Auteur des cinq : l'adresse
générique du dépôt ; `git diff 64fc1e9 ffa99bc` ne contient aucun autre identifiant de modèle.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de cette tâche.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-l23, à ffa99bc : la copie propre (suite complète, vérificateur, relevés rejoués, registres) ;
- /tmp/contre-l23-av : f654707, puis 4f2fe7e et 01e9f05 (ordre essai/code), puis ffa99bc (copie jetable des mutations
  de l'auteur et des miennes ; `git status --short` vide après chaque passe).

Mes scripts et sorties restent au bloc-notes de la session (comparaison des relevés, application des mutations). Toute
durée est prise au conteneur, **sous charge** (4 cœurs partagés, `nice -n 19`, au plus deux processus lourds à la fois).
Aucun verdict de temps.

**Verdict : tenu.** Chaque critère porté est reproduit, à l'identique, par mes relevés. Il ne reste aucun défaut bloquant
ni majeur. Deux mineurs sont notés (§ 6).

## 1. Ordre essai puis code

| Commit | Fichiers (`git show --stat`) | Résultat (rejoué) |
|---|---|---|
| f654707 (essais seuls) | `tests/verif-dedale.test.mjs` seul | `node --test --test-name-pattern='\(8\) bis\|\(4\) quater' tests/verif-dedale.test.mjs` : 2 essais, 0 passe, 2 échecs. (8) bis échoue sur `+ undefined` (`suiviCulsDeSac`), (4) quater sur « publicationDedale exportée », `actual: 'undefined'` |
| 01e9f05 (code) | `tools/verif-dedale.mjs` et `tests/verif-dedale.test.mjs` (deux valeurs attendues, E2 de l'auteur) | `node --test tests/verif-dedale.test.mjs` : 18 sur 18 |
| 4f2fe7e (essai seul) | `tests/outils-diagnostic.test.mjs` seul | `--test-name-pattern='mutations-l23'` : 0 sur 1, « Cannot find module '…/tools/sondes/mutations-l23.mjs' » |
| 0be5773 (code) | `tools/sondes/mutations-l23.mjs` seul | la même fumée passe dans la suite complète (§ 2) |

Ce sont les comptes du rapport (§ 1.3). L'ordre est tenu. `node tools/verif-j3.mjs --taches` à ffa99bc : `ok`,
0 violation ; une attente, « L2, tâche 3 : aucune contre-épreuve inscrite », que cette contre-épreuve lève.

**Essais lus ligne à ligne.** `git diff 64fc1e9 ffa99bc -- tests` n'a aucune ligne retirée : deux essais neufs dans
`tests/verif-dedale.test.mjs` ((8) bis, (4) quater) et une fumée dans `tests/outils-diagnostic.test.mjs`. Aucun essai
n'est sauté, affaibli, renommé ni retiré. L'essai (4) quater est retouché au commit du code (E2 de l'auteur) : les
médianes attendues passent de 6 000 à 6 100 et de 5 550 à 5 500, et l'essai cite son ancienne forme. J'ai refait le
calcul : les 19 tics 5 100 à 7 000 sans 5 700 ont pour 10e valeur 6 100 ; les 9 tics de 1 à 10 sans la graine 7 ont pour
5e valeur 5 500. Les valeurs neuves sont justes, et l'essai attend toujours une valeur exacte (mineur m-1, § 6).

## 2. Suite complète et vérificateur (copie propre, ffa99bc)

- `nice -n 19 npm test` (14 min 30 s réelles, sous charge) : `# tests 2112`, `# pass 2106`, `# fail 6`. Les six échecs
  sont ceux de la dette, seuls : 427, 428 (coupe de tronc contournée, vraie boucle), 541 (exploration clairsemée), 543,
  544 (les deux famines du tiers lointain), 1985 (« trésor : à deux nutriments … base de non-régression prise à
  05807ab »). Aucun échec intermittent R2.
- `nice -n 19 npm run verifier` : code 0 (« recalages : 0 lieu livré, 0 clé changée, toutes inscrites » ;
  « vérification : 222 fichiers, syntaxe correcte »).
- Relu par `gh api` : le run « Vérification » de ffa99bc (push, run 49209479011, tâche 151385550463) finit en échec,
  avec `# tests 2112`, `# pass 2106`, `# fail 6`, et les seuls `not ok` 427, 428, 541, 543, 544 et 1985. Aucun run sur
  `essais/**` ni `batteries/**` depuis 64fc1e9 (0 dans les 40 derniers runs).
- `node tools/verif-j3.mjs --criteres-md` réécrit `criteres.md` à l'identique (`git status` vide) : le registre rendu
  est conforme à `criteres.json`.

## 3. Les critères, rejoués

Mes relevés, dans la copie propre, avec les commandes du rapport (sortie au bloc-notes, essai `c23`) :
- `nice -n 19 node tools/verif-dedale.mjs --variante complet --graines 1-30` (30 parties) ;
- `… --variante sansDeplacer,autoCoupe --graines 1-20` (40) ;
- `… --variante naif,aleatoire,inerte --graines 11-30` (60) ;
- `nice -n 19 node tools/arene.mjs --lieu dedale --automate novice --fermer deplacerCoeur --critere 73c --graines 1-20`
  (40 parties et l'en-tête ; résumé : privé 0 victoire sur 20, muni 0 sur 20).

**Reproduction.** Comparées par (variante, graine) et (bras, graine), hors `secondes`, `essai` et `temps` : mes 130
lignes et celles de `docs/v2/j3/verif-dedale-l2-3.jsonl`, **0 différence** ; mes 40 lignes d'arène et celles de
`docs/v2/j3/arene-dedale-73c-l2-3.jsonl`, **0 différence**. Les 30 lignes de `verif-dedale-l2d.jsonl` (complet,
`sansDeplacer`, `autoCoupe`, 1 à 10) et les miennes : 0 différence hors le champ neuf `suiviCulsDeSac` (E3 de l'auteur
vérifié). `--verdict` sur mes relevés : code 0 ; `passe`, `tient`, `detail`, `seuil112`, `absents` et `publication`
identiques à ceux du relevé commis.

Recomptés par mon script, sur mes lignes (et non par l'outil) :

| Critère | Mesure (mes relevés) | Seuil | Verdict |
|---|---|---|---|
| J3-68 (1 à 10) | 10 victoires sur 10 ; tics 5 760 à 7 100, médiane 6 190 | victoire avant 7 200 sur chaque graine | tenu |
| J3-70 (11 à 30) | victoires : complet 20, naïf 0, aléatoire 0, inerte 0 ; l'aléatoire perd 20 | complet ≥ 18 ; ordre à une graine près ; inerte 0 ; aléatoire perd ≥ 14 | tenu (ligne du Dédale ; l'acte reste « en cours ») |
| J3-73 (a) `sansDeplacer` (1 à 20) | 0 sortie, 0 victoire ; rayon du cœur de départ au plus 37,2 (graine 15), puis 32,2 ; 20 `finDatee` | dans le disque de rayon 42 | tenu |
| J3-73 (b) `autoCoupe` (1 à 20) | 0 sortie ; rayon au plus 31,0 (graine 12) ; 19 `plusDeCoeur`, 1 `finDatee` | idem | tenu |
| J3-73 (c) novice privé (1 à 20) | bras privé 0 victoire, avancement au plus 0,841 ; bras muni 0 victoire, au plus 0,947 | aucune sortie du bras privé | tenu |
| J3-74 (1 à 20) | r moyen 0,6835 (0,556 à 0,764) ; r = `preleve` / `secondes` sur les 20 lignes ; 6 parties inexactes (graines 2, 5, 6, 12, 18, 19), 0,687 sur les 14 exactes | moyenne ≥ 0,4 S/s | tenu |
| Seuil 112 (e) (1 à 10) | 10 victoires ; médiane 0,860 de la fin ; r 0,679 ; 0 sortie sous les trois bras ; b2 tenu dans 8 parties | celui de L2D | tenu |
| Nécessité (J3-71 → J3-73) | partie 4, § 2.5, J3-71 : « Le dédale a ses lignes en J3-73 » ; les trois bras tiennent ; le levier 4 n'est pas codé (109 D9) | — | tenu |

**Publication** (recomptée) : b1 atteint 0 sur 30. b2 atteint / tenu / rendu / tenu à la fin : 8/8/0/4 (1 à 10),
15/15/0/7 (1 à 20), 13/11/0/5 (11 à 30) ; atteint sans être tenu aux graines 21 et 25 ; tic d'atteinte médian 4 949
(1 à 30), premier tic tenu médian 4 920. Sorties : médiane 6 190 (5 760, 7 100), 6 115 (5 610, 7 100), 6 070 (5 610,
6 540) ; une seule après 6 600 : graine 9, tic 7 100. Commandes du Scripté sur 30 parties : 559 `deplacerCoeur`,
320 `appeler`, 30 `regler`, 30 `pioche`, 17 `rendre` (dans 15 parties ; 2 aux graines 27 et 29). Pas du cœur sur 11 à
30 : médiane 148, au moins 112 (graine 12). Naïf : avance au plus 151, médiane 139, rayon du cœur au plus 32,7 ;
aléatoire : avance au plus 142, rayon au plus 31,9 ; inerte : avance au plus 16. Tout cela est ce que publie le rapport.

`node tools/verif-dedale.mjs --prochain` sur mes relevés : levier 1 (`brecheC` 68), « sortie après 11:00 ». Il n'est pas
appliqué (D2 de l'auteur, D5 de lot-l2d.md, au directeur).

## 4. Mutations (copie jetable /tmp/contre-l23-av, une à la fois, fichier rendu)

**De l'auteur.** `nice -n 19 node tools/sondes/mutations-l23.mjs /tmp/contre-l23-av --json` (lancé depuis la copie
propre) : **7 sur 7 prises**, code 0 ; S1 à S4 par verif-dedale (8) bis, P1 à P3 par verif-dedale (4) quater. Lancée sur
la copie propre elle-même, la sonde refuse (code 2). `node tools/sondes/mutations-l2d.mjs . --verifier` : 14 motifs,
chacun trouvé une fois, code 0 ; `mutations-l2r.mjs . --verifier` : code 0. Le cahier ne nomme aucune mutation propre à
la tâche 3 ; celle que nommait 113 m2 (B1c) est la Y2 de mutations-l2d, dont le motif est toujours là.

**À moi** (tout `tests/verif-dedale.test.mjs` rejoué, et non les seuls essais nommés ; 8 à 9 s chacune, sous charge) :

| Mutation | Genre | Changement dans `tools/verif-dedale.mjs` | Résultat |
|---|---|---|---|
| M1 | signe | `surGisement` : la première rangée lue est `f.y + f.rayon` au lieu de `f.y - f.rayon` (le disque réduit à une rangée) | prise : 1 échec sur 18, (8) bis |
| M2 | ordre | `publicationDedale` : `min` et `max` des tics de sortie permutés | prise : 1 échec sur 18, (4) quater |
| M3 | oubli d'état | le « rendu » n'est plus figé à sa première fin de pouls (garde `…Rendu === null` ôtée : il est réécrit à chaque pouls) | prise : 1 échec sur 18, (8) bis |
| M4 | oubli d'état | l'« atteint » n'est plus figé au premier événement (garde `…Atteint === null` ôtée) | survit, **équivalente** : `src/logique/sol.js` (l. 159 à 176) n'annonce `gisementAtteint` qu'une fois par gisement (`atteint = (qui !== 0) & !fiche.atteint`) ; la garde ne change rien |

`git status --short` vide après chaque passe.

## 5. Le diff, lu ligne à ligne

- **Aucune donnée de lieu ni règle changée.** `git diff --name-only 64fc1e9 ffa99bc` : rien sous `src/`. Les fichiers
  touchés sont `tools/verif-dedale.mjs`, `tools/sondes/mutations-l23.mjs`, deux fichiers d'essais et sept documents
  (rapport, deux relevés, `criteres.json`, `criteres.md`, `taches.md`, `batteries/budget.md`).
- **`tools/verif-dedale.mjs`** : trois lignes retirées seulement (un commentaire prolongé, la ligne rendue qui reçoit
  `suiviCulsDeSac`, la sortie de `--verdict` qui reçoit `publication`). `culsDeSac` et `seuilL2d` ne changent pas ; le
  verdict ne lit pas le champ neuf. L'outil lit le monde logique (`monde.gisement`, `monde.proprio`,
  `monde.etat.gisements`) et les événements, pas l'écran ; c'est la règle de l'outil depuis la tâche 1.
- **Numérotation.** `gisementAtteint` porte le numéro du lieu (b1 = 1, b2 = 2, `CULS_DE_SAC`), la grille `gisement` le
  numéro du monde (+ 1) : `surGisement(monde, org, g + 1)` et `e.numero === g` sont cohérents. L'essai (8) bis le tient
  (mutation S1 de l'auteur, M1 à moi).
- **Rendu (E1 de l'auteur).** C'est un Choix de mesure, et non une règle de jeu : il ne sert qu'à la publication, sans
  verdict. Il est dit au rapport.
- **Relevés.** Rejoués à l'identique (§ 3) : rien d'inventé ni de recopié.
- **Registres.** J3-73 et J3-74 passent à « passe », J3-70 reste « en cours » (cinq lieux restent), J3-68 est complété ;
  `budget.md` : 0 heure-cœur au plafond, ce que confirme l'absence de run sur `essais/**` et `batteries/**`.

## 6. Défauts

Aucun bloquant, aucun majeur.

- **m-1 (mineur, méthode).** Le commit du code 01e9f05 retouche aussi l'essai (4) quater (deux valeurs attendues
  fausses dans l'essai d'abord). C'est dit (E2), l'ancienne forme est citée et les valeurs neuves sont justes (§ 1), mais
  l'essai n'est plus « commis seul » sous sa forme finale. Attendu : corriger un essai d'abord par un commit d'essai
  seul, avant le code.
- **m-2 (mineur, rapport).** `lot-l2-3.md` § 3 : « Peu de `rendre` : 17 sur 30 parties, au plus 2 par partie ». Mes
  lignes donnent 17 commandes `rendre` dans 15 parties sur 30. Attendu : « 17 `rendre` en 15 parties sur 30 ». Le
  tableau du même paragraphe (4, 9 et 13 par plage) et la ligne du § 2 (« 17 `rendre` ») sont justes.

## 7. Au directeur (je reprends, sans rien ajouter)

Les points D1 à D7 de l'auteur sont reproduits par mes relevés : b1 jamais atteint ; b2 atteint tard (médiane au tic
4 949), tenu dans 19 parties sur 30, jamais rendu, si bien que la condition 112 (e) tient par « tenu » seul ; la graine 9
sort au tic 7 100 et `--prochain` propose encore le levier 1 alors que J3-68, J3-74 et le seuil 112 (e) tiennent ; r
majorant dans 6 parties sur 20 (0,687 sur les 14 exactes) ; marge de J3-73 (a) à 37,2 cellules pour 42. Rien n'est
tranché ici.

## 8. Note de travail

Par une faute de ma commande (une variable du shell non transmise au second processus), un premier relevé
`sansDeplacer,autoCoupe` a tourné depuis /home/user/plasmode-j3 (même commit ffa99bc) et a écrit sa sortie hors du dépôt.
Le dépôt n'a pas changé (`git status --short` vide). J'ai déplacé ces fichiers au bloc-notes ; ils sont identiques à mon
relevé de la copie propre (40 lignes, 0 différence). Le relevé qui compte est celui de la copie propre.
