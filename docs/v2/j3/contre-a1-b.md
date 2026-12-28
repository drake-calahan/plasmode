# Seconde contre-épreuve de la tâche A1 du J3 (A1-1)

**Tâche éprouvée.** Les corrections de A1 après sa première contre-épreuve (contre-a1.md, commit 4006fe4, « non tenu » :
majeurs D1 et D2, mineurs m1 et m2). Rapport de l'auteur : lot-a1.md § 8. Commits, dans l'ordre
(`git log --oneline 4006fe4..78ab379`) :
- 923cc9d : essai seul de D1 (A1 (6), tests/arene-acte2.test.mjs) ; c13f088 : code de D1 (tools/arene.mjs, `placesJ2`) ;
- fe15cd3 : essais seuls de D2 (A1 (7) et A1 (8), scène neuve tests/aides/contact-rivale.mjs) ; 0546fd7 : code de D2
  (tools/arene-acte2.mjs, `NOTION_DE_COMMANDE`, `NOTIONS_FERMABLES_AU_JOUEUR`, refus dans `fermerNotion`) ;
- e1b9387 : essai seul de m1 (A1 (3, sain), tests/expert-acte2.test.mjs) ; a02dde2 : essai seul de m2 (A1 (5, dédale)) ;
- 387f0b7 : fumée refondue de la sonde des mutations ; 5f8e9b9 : la sonde (21 mutations) ;
- 78ab379 : rapport (lot-a1.md § 8) et registre des tâches.

**Cadre.** Décision 70 (f) du § 0.10 et décision 87 du § 0.14 : « E1b → L1 → A1, puis I2 et la suite du § 7.1. Chaque
tâche corrigée reçoit sa seconde contre-épreuve avant la suivante. » Aucune décision des § 0.10 à § 0.14 (66 à 87) ne
tranche le Choix A1-6 ni l'arène des notions fermées : les défauts D1 et D2 restaient des défauts de la tâche. L'auteur
n'a refusé aucun défaut : il n'y a pas de refus à juger.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de A1.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-a1-b, à 78ab379 : la copie propre (npm test, verifier, registres, rejeu des commandes) ;
- /tmp/ca1b-avant : copie jetable, posée à 923cc9d puis à fe15cd3 (ordre essai/code), puis à 78ab379 (mutations, une à
  la fois, le fichier rendu après chaque passage ; `git status --short` vide à la fin).

Les sondes de cette contre-épreuve restent au scratchpad de la session (décision 81 b), dossier `ca1b/` : `mut.sh` (mes
mutations), `places.mjs` (les places des tables du jalon 2), `cycle.mjs` (ordre des imports), `ecran.mjs` (le parseur
de tools/arene-ecran.mjs sur les lieux du J2).

**Pièces lues** : le cahier du J3, § 0.14 à § 0.10 (décisions 66 à 87), § 7.1 (rang 7 bis et le paragraphe « A1 et
A2 ») ; contre-a1.md ; lot-a1.md § 8 ; taches.md ; src/logique/commandes.js (l'exécuteur de chaque commande et la notion
qu'il vérifie) ; les diffs de 4006fe4..78ab379, ligne à ligne.

Toutes les durées sont prises **sous charge** : 4 cœurs partagés, `nice -n 19`, au plus 2 processus lourds à la fois.

**Verdict : tenu.** Chaque correction est reproduite. Chaque essai neuf a été commis avant son code, et je l'ai vu
échouer avant le code ou sous la mutation qu'il vise. Les trois mutations de contre-a1.md qui survivaient (C5, C6, C8)
sont désormais prises, et cinq de mes six mutations neuves aussi. La septième, H5, n'a pas d'effet observable. La suite
donne 1 829 essais, et seuls les six de la dette échouent, en local comme dans la CI de 78ab379. Aucun défaut bloquant ni majeur ne reste. Un mineur neuf
(n1 : le stock présent sous `sain` n'est pas éprouvé) va au directeur.

## 1. Suite, vérificateur, registres, CI

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Suite complète | `time nice -n 19 npm test` à 78ab379 | 1 829 essais : 1 823 passent, 6 échouent, 0 annulé, 0 sauté ; 12 min 45,8 s réel, 35 min 15 s de processeur, sous charge (mes mutations et le vérificateur tournaient à côté). Les six échecs sont la dette nommée : n° 398 (coupe de tronc contournée), 399 (vraie boucle), 508 (exploration clairsemée), 510 et 511 (famines du tiers lointain, graines 1 à 5 et 1 à 20), 1732 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun intermittent R2 | tenu |
| Compte | même sortie | 1 829 = 1 824 (contre-a1.md) + 3 (arene-acte2 : A1 (6), (7), (8)) + 2 (expert-acte2 : A1 (3, sain), A1 (5, dédale)). C'est le compte du § 8.6 de lot-a1.md | tenu |
| Vérificateur | `nice -n 19 npm run verifier` | « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « recalages : 0 lieu livré, 0 clé changée, toutes inscrites » ; « vérification : 200 fichiers, syntaxe correcte » ; code 0 | tenu |
| Registre des critères | `node tools/verif-j3.mjs --registre --cahier <cahier du J3>` | ok, 114 critères : 7 passe, 98 à faire, 9 en cours | tenu |
| Registre des tâches | `node tools/verif-j3.mjs --taches --json` à 78ab379 | ok, 0 violation ; attentes : P0-2, et A1-1 (la contre-épreuve « non tenu » de 4006fe4), que lève la ligne de cette contre-épreuve | tenu |
| Sonde des mutations | `node tools/sondes/mutations-a1.mjs /tmp/contre-a1-b --verifier` | chacun des 21 motifs trouvé une fois, dont A1j à A1m et X1h | tenu |
| Essais ôtés ou affaiblis | `git diff 4006fe4 78ab379 --numstat -- tests/`, puis les lignes ôtées | 143 lignes ajoutées, 4 ôtées : deux imports fusionnés, et le titre et la liste de la fumée de mutations-a1 (387f0b7). Cette fumée est refondue de 16 à 21 mutations ; son commentaire cite sa forme d'avant (titre « porte les seize mutations du lot … », liste A1a à A1i, X1a à X1g). Aucun essai sauté ni retiré | tenu |
| CI de 78ab379 | `gh api repos/…/actions/runs?head_sha=78ab379…`, puis `…/runs/<id>/jobs` et `actions/jobs/<id>/logs` | runs 49009411477 (push) et 49009415175 (pull_request), jobs 150744658884 et 150744670328 (« verifier ») : 1 829 essais, 1 823 passent, 6 échouent, 0 annulé, 0 sauté, dans chacun des deux. Les six sont ceux de la suite locale (n° 398, 399, 508, 510, 511, 1732). La conclusion « failure » vient de ces six seuls (§ 4) | tenu |

## 2. Défauts de la première contre-épreuve

### D1 (majeur) : corrigé, reproduit

**Reproduction rejouée** à 78ab379 (copie propre) :
- `nice -n 19 node tools/arene.mjs --critere J2-03 --lieu duel --variante permutee --graines 1-1 --duree 30` donne le code 0
  et `{"resume":{"critere":"J2-03","lieu":"duel","variante":"permutee","parties":1,"victoires":1,…}}`.
- La même commande avec `--critere J2-53 --lieu campagne --variante symbiote` donne aussi le code 0, avec
  `{"resume":{"critere":"J2-53","lieu":"campagne","variante":"symbiote","parties":1,"victoires":0,…}}`.
- `--lieu atlantide` reste refusé (code 2). Le message nomme désormais « … etau, reference, duel, campagne ».

**Ce qui était demandé** (contre-a1.md) : les places lues des tables. `places.mjs` montre que `placesJ2()` rend
« detour, contact, lampe, eveil, reference, duel, campagne ». C'est l'union des lieux de `CRITERES_J2` (detour, contact,
lampe, eveil) et de ceux de `CRITERES_SUITE` (reference, detour, contact, lampe, duel, eveil, campagne). Les tables sont
lues à l'appel. J'ai vérifié l'ordre des imports avec `cycle.mjs` : arene-j2, arene-j2-suite, arene-ecran, arene-acte2 ou
arene, chacun importé d'abord. Chaque fois, `placesJ2()` rend les sept places et `lireOptions` admet `--lieu duel`. Le
parseur de tools/arene-ecran.mjs admet toujours `--critere 36 --lieu detour|contact|lampe` (`ecran.mjs`).

**Ordre.** 923cc9d (essai seul) précède c13f088 (code). À 923cc9d, `node --test --test-name-pattern='A1 \(6\)'
tests/arene-acte2.test.mjs` donne « not ok 1 - A1 (6) … error: 'arène : lieu « duel » inconnu (eveil, detour, contact,
lampe, carmin, merdesel, fievre, troiscoeurs, dedale, etau, reference)' ».

**Mutations à 78ab379** (tests/arene-acte2.test.mjs, 8 essais) :
- H4 (`placesJ2` ne lit que `CRITERES_J2`) : 2 échecs sur 8, A1 (1) et A1 (6). La mutation est prise.
- H5 (`placesJ2` ne lit que `CRITERES_SUITE`) : 0 échec. Elle est équivalente : toutes les places de `CRITERES_J2` sont
  des lieux de la campagne (`places.mjs`, « hors campagne dans CRITERES_J2 : (aucune) »). Ce n'est pas un défaut.
- La mutation A1j de l'auteur (liste recopiée) est dans la sonde (`--verifier` : motif trouvé une fois).

### D2 (majeur) : corrigé, reproduit

**Le code.** J'ai comparé `NOTION_DE_COMMANDE` (tools/arene-acte2.mjs) aux appels `fermee(monde, c, …)` de
src/logique/commandes.js, commande par commande :

| Commande | Notion vérifiée dans commandes.js |
|---|---|
| appeler | « soin » ou « route » selon le type d'Appel, sinon « appel » (l. 115) |
| remplacer, rappeler | « appel » (l. 141, 155) |
| couper | « coupe » (l. 171) |
| regler | la notion du paramètre (l. 199) |
| deplacerCoeur | « deplacerCoeur » (l. 217) |
| rendre | « rendre » (l. 241) |
| pousser | « poussee » (l. 248) |
| mordre | « morsure » (l. 260) |
| traiter | « traiter » (l. 272) |
| exprimer | « exprimer » (l. 281) |
| retenue | « retenue » (l. 301) |

La table de l'arène dit la même chose pour chaque commande. `pioche` n'est pas dans la table : son exécuteur ne vérifie
aucune notion.

Le refus d'une notion sans commande connue passe avant toute ligne. `jouerTrancheActe2` appelle `fermerNotion` avant
`ecrire(enteteActe2(o))`, et A1 (8) le tient : `ecrire` y vaut `assert.fail`.

**Ordre.** fe15cd3 (essais seuls) précède 0546fd7 (code). Je l'ai rejoué à fe15cd3, avec
`--test-name-pattern='A1 \((7|8)\)'` :
- au code d'avant : A1 (7) passe (le chemin marchait déjà) ; A1 (8) échoue, « Missing expected exception. » ;
- C5 posée sur le code d'avant (`.filter(c => !interdite(notion, c.commande))` devient `.filter(c => true)`) : A1 (7)
  échoue ;
- C6 posée sur le code d'avant (la notion toujours ôtée du lieu) : A1 (7) échoue, « la notion reste au lieu ».

Ce sont les constats du § 8.2 de lot-a1.md.

**Mutations à 78ab379** (tests/arene-acte2.test.mjs, 8 essais) :

| Mutation | Résultat |
|---|---|
| H1 = C5 de contre-a1.md, le filtre de creerExpertFerme ôté | 1 échec sur 8 (A1 (7)) : prise |
| H2 = C6 de contre-a1.md, la notion ôtée du lieu malgré la rivale | 1 échec sur 8 (A1 (7)) : prise |
| H3, le refus d'une notion sans commande connue ôté | 1 échec sur 8 (A1 (8)) : prise |
| H6 (à moi), `deplacerCoeur` rangé sous une autre notion dans `NOTION_DE_COMMANDE` | 1 échec sur 8 (A1 (7)) : prise |
| H7 (à moi), `troc` ajouté à `NOTIONS_FERMABLES_AU_JOUEUR` | 1 échec sur 8 (A1 (8)) : prise |

Ce que contre-a1.md demandait est tenu :
- une scène à une rivale qui se sert de la notion (tests/aides/contact-rivale.mjs : Premier contact à l'acte II, Azur) ;
- au bras privé, la notion reste au lieu, le joueur n'en joue aucune commande, et cela vaut pour le novice comme pour
  l'expert ;
- la rivale garde la notion ;
- l'essai échoue sous C5 et sous C6 ;
- un refus `RefusArene` pour une notion que l'arène ne sait pas fermer au joueur seul, avec son essai.

La précision du Choix A1-6 (une telle notion est refusée jusqu'au lot qui livre sa commande) ne change aucune règle du
jeu : elle ne touche que l'automate du bras privé. Elle va au directeur (§ 5).

### m1 (mineur) : corrigé, reproduit ; un reste (n1)

e1b9387 n'ajoute qu'un essai : A1 (3, sain). Le code n'avait pas à changer. A1 (3) n'est pas touché : le diff de
e1b9387 n'ajoute que des lignes. Mutations à 78ab379 (tests/expert-acte2.test.mjs, 7 essais) :

| Mutation | Résultat |
|---|---|
| H8 = C8 de contre-a1.md (`sain` ôté de la condition de `gainRetenue`) | 1 échec sur 7 (A1 (3, sain)) : prise |
| H9 (à moi), le facteur du temps min(1 ; (tic + 60·H)/a) ôté sous `sain` | 1 échec sur 7 (A1 (3, sain)) : prise |
| H10 (à moi), le stock présent S ignoré sous `sain` (`f(H·p)` au lieu de `f(S + H·p)`) | 0 échec sur 7 : **survit** (n1) |

H10 survit parce que l'essai pose un stock vide (`org.etat.coeurs[0].tresor[1] = 0`). S y vaut 0, et le terme S ne se
voit pas. contre-a1.md demandait « demande et stock posés ». La demande l'est (3 P par pouls), et le stock est posé à
zéro. Le gain sous `sain` est bien éprouvé, et le facteur du temps aussi. Seul le terme S ne l'est pas : c'est le
mineur n1 (§ 3).

### m2 (mineur) : couvert autant qu'il se peut à A1

`ls src/logique/lieux/dedale.json` : le fichier est absent à 78ab379, et l'écart E1 tient. a02dde2 n'ajoute qu'un essai :
A1 (5, dédale). Je l'ai rejoué dans la copie jetable à 78ab379, avec un faux `dedale.json` : la scène
`lieuCouloir({ fin: 1500 })`, nommée « dedale ». Le fichier a été retiré ensuite.

| Cas | Résultat |
|---|---|
| tête, faux dedale.json | A1 (5) et A1 (5, dédale) passent (5,5 s réel, sous charge) |
| tête, faux dedale.json, sous X1a (le candidat `deplacerCoeur` ôté de l'expert) | 2 échecs sur 2 ; A1 (5, dédale) : « Le dédale, graine 1 : {"appeler":1} ». La branche du dédale joue donc pour de bon |
| tête, sans dedale.json, sous X1a | A1 (5, dédale) passe : c'est la branche du refus, qui ne voit que le refus nommant L2 |

La dernière ligne est voulue. L'essai ne peut dire sa lettre qu'une fois les données du dédale posées, et il bascule de
lui-même dès que L2 pose le fichier. Il reste à L2 de le jouer sur ses vraies données, et à la consigne de L2 de le
dire. C'est la proposition de l'auteur (lot-a1.md § 8.7, point 2), reprise au § 5. Ce n'est plus un défaut de A1.

## 3. Défaut neuf

| Id | Gravité | Fichier | Constat | Reproduction | Attendu |
|---|---|---|---|---|---|
| n1 | mineur | tests/expert-acte2.test.mjs (A1 (3, sain)) | Sous `sain`, le stock présent S n'entre pas dans l'essai : le stock est posé à 0 | H10 : dans `gainRetenue` (src/logique/lieux/objectifs-acte2.js), sous `sain`, `return f(S + H * neuf.parPouls) - f(S + H * avant.parPouls);` devient `return f(H * neuf.parPouls) - f(H * avant.parPouls);`. 7 sur 7 passent | Un second stock, non nul et sous la quantité (par exemple S = 50 P sur 100), où ΔA(Cueillir) = min(1 ; (tic + 60·H)/a)·(min(1 ; (S + H·2)/q) − min(1 ; (S + H·3)/q)). Un essai seul, sans code. Il peut attendre le lot qui touche de nouveau la Retenue de l'expert (A2 ou E5) |

## 4. CI de la tête 78ab379

`gh api "repos/drake-calahan/plasmode/actions/runs?head_sha=78ab379ccb35da76e0f9e54704050b4c8dfc5bec"` rend deux runs :
49009411477 (push) et 49009415175 (pull_request). Ils ont démarré à 18:21 UTC et fini à 18:36 UTC, avec la conclusion
« failure ». Leurs jobs « verifier » sont 150744658884 et 150744670328. J'ai lu leurs journaux par
`gh api repos/drake-calahan/plasmode/actions/jobs/<id>/logs` (11 502 et 11 515 lignes). Les deux disent la même chose :
« # tests 1829 », « # pass 1823 », « # fail 6 », « # cancelled 0 », « # skipped 0 ». Les seuls « not ok » sont les n° 398,
399, 508, 510, 511 et 1732, les six de la dette, avec les mêmes titres que dans la suite locale (§ 1).

## 5. Au directeur

1. **A1-6 précisé (D2).** Fermer une notion au joueur seul, quand une rivale s'en sert, passe par la commande que
   l'exécuteur vérifie (`NOTION_DE_COMMANDE`). Je l'ai comparée ligne à ligne à commandes.js (§ 2, D2). Une notion dont
   l'arène ne connaît aucune commande (troc, pacte, citerne, sphincter, relais…) est refusée par `RefusArene`. Cela
   touche J3-58 aux lieux dont une rivale emploie une telle notion. Je propose de suivre l'auteur : chaque lot qui livre
   la commande d'une notion l'ajoute à `NOTION_DE_COMMANDE`, avec un cas dans A1 (8). C'est à confirmer.
2. **m2.** La consigne de L2 doit dire que L2 joue A1 (5, dédale) sur ses vraies données. Si la durée du lieu le rend
   trop long pour `npm test`, L2 le refond en citant sa forme.
3. **n1 (mineur neuf).** Il faut un essai du stock présent sous `sain` (§ 3), à poser au prochain lot qui touche
   l'expert de l'acte II.
4. Restent ouverts, sans changement depuis contre-a1.md : les Choix A1-1 à A1-8 (lot-a1.md § 4), et la dette J2-32 à
   l'échéance A1, non soldée. L'auteur propose de la reporter au lot L8. Aucune décision des § 0.10 à § 0.14 ne les
   tranche.
