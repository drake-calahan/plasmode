# Contre-épreuve des batteries du lot L du jalon 2 (arène, nuits 1 et 2)

Contre-épreuve des tâches 8 à 10 du lot L (cahier du jalon 2, décision 90 g, § 0.25), branche j2, tête 67eb6e6 (base
28e7bdf). Je n'ai pas écrit ce lot. J'ai tout rejoué dans une copie propre (`git worktree add --detach
/tmp/contre-batteries j2`), les essais vus en échec dans une copie par commit d'essai, et les mutations dans une seconde
copie jetable (`/tmp/contre-mut`, remise à zéro par `git checkout` après chaque mutation). Les journaux des 237 tâches des
13 runs ont été relus par `gh api repos/…/actions/runs/<id>/jobs` puis `actions/jobs/<id>/logs`.
Les durées sont prises au conteneur partagé (4 cœurs, `nice -n 19`, deux calculs lourds au plus) : elles sont **sous
charge** et ne valent pas verdict.

**Verdict : renvoyé.** Tout ce que le lot mesure se reproduit. Les 9 018 relevés déposés sont, ligne pour ligne, ceux
des journaux de GitHub Actions. Les 66 parties de la tranche de 2 graines, rejouées ici, rendent la même empreinte que
sur les machines de GitHub. Chaque verdict publié de la nuit 1 sort aussi de mon recompte, écrit sans les outils du lot.
`npm test` rend exactement la dette nommée, et chaque essai neuf échoue avant son code. Un défaut majeur reste : **les
trois mutations que j'ai faites survivent toutes aux essais de l'arène**. Les essais du lot ne jouent aucune partie
gagnée et ne lisent aucune valeur de verdict d'`agregerJ2` : ils n'en vérifient que la présence. Une erreur de signe sur
le seuil de J2-38, une victoire perdue par l'arène ou une chronique lue à sa dernière occurrence passeraient sans bruit.
Restent aussi quatre défauts mineurs d'écriture.

## Ce que j'ai rejoué

| Point | Commande (copie propre) | Résultat | Verdict |
|---|---|---|---|
| Ordre des commits | `git show --stat` sur 28e7bdf..67eb6e6 | Chaque essai précède son code : 2611d1c → 95afd8c, f33f991 → 17857ac, b432d79 → f4a40cb, 0b7fb8a → 7099a06. Les commits d'essai ne touchent que `tests/`, les commits de code ne touchent aucun essai | tenu |
| Essais vus en échec | une copie détachée par commit d'essai, puis `nice -n 19 node --test <essai>` | 2611d1c : « Cannot find module …/tools/arene-j2.mjs ». f33f991 (`--test-name-pattern=heures`) : « J2-32 : 0 h au lieu de 0,5 ». b432d79 : « Cannot find module …/tools/arene-j2-suite.mjs ». 0b7fb8a : 3 échecs sur 3 (« automate inconnu « scripte » », « alloc : option inconnue --lieu », « desopt : option inconnue --lieu ») | tenu |
| Essais affaiblis ou retirés | `git diff --stat 28e7bdf 67eb6e6 -- tests/` | Trois fichiers neufs seulement (arene-j2, arene-j2-suite, perf-lieux) ; aucun essai existant n'est modifié ni retiré | tenu |
| Données des lieux | `git diff 28e7bdf 67eb6e6 -- src/` | Aucun fichier `src/logique/lieux/` touché. Seul changement de `src/` : l'option `disposition` de `sceneDuelMiroir` (`base` par défaut, inchangée ; `permutee` et `tournee`, celles que J2-03 écrit, (x, y) → (119 − y, x)) et son passage par `partie.js`. L'essai b432d79 la couvre (cœurs en (91, 60)/(28, 60) et (59, 28)/(59, 91), cellules tournées, refus de « oblique ») | tenu |
| `npm test` | `time nice -n 19 npm test` | 1 405 essais : 1 399 réussis, 6 en échec, 8 min 28 s sous charge. Les échecs sont les n° 306, 307, 390, 392, 393 et 1347 : coupe de tronc contournée, vraie boucle, exploration clairsemée, les deux famines du tiers lointain, « trésor : à deux nutriments … base de non-régression prise à 05807ab ». L'intermittent R2 ne paraît pas | tenu |
| Les 6 échecs rejoués seuls | `nice -n 19 node --test --test-name-pattern="…" tests/coupe.test.mjs tests/emergence.test.mjs tests/tresor.test.mjs` | Les mêmes 6 échouent, aucun autre | tenu |
| `npm run verifier` | `nice -n 19 npm run verifier` | « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; vérification : 181 fichiers, syntaxe correcte » | tenu |
| Tâche 8 : tranche de 2 graines de chaque lieu, parties entières | les 33 tranches de `CRITERES_J2` (liste tirée du module), `nice -n 19 node tools/arene.mjs --critere <c> --lieu <l> --variante <v> --graines 1-2 --sortie …`, deux à la fois | 33 tranches sur 33 en code 0, aucune sortie d'erreur, 1 min 54 s sous charge (2,92 à la fin). Les 66 lignes sont **identiques** aux lignes des runs de GitHub pour les mêmes graines (issue, tic de victoire, empreinte, avancement, cellules) | tenu |
| Tâche 8 : fourche, 2 graines | `nice -n 19 node tools/fourche.mjs --lieu <l> --graines 1-2`, puis `--agreger` | Le détour 11 fenêtres, 0 décision qui compte, trous (1, 3 480), (2, 4 611) ; Premier contact 8, 0, (2, 2 520) ; La lampe 12, 2 (densité 0,167), (1, 6 900), (2, 3 331). C'est la table de batteries.md, chiffre pour chiffre. Sous charge 0,38 à 1,24 | tenu |
| Projection avant la première vague | `gh api "repos/…/activity?ref=j2"`, `gh api …/actions/runs/48616325745` | 2b9de17 (projection 2,24 à 4,67 heures-cœur, cumul au plus 31,9) est poussé à 18:26:46 ; la vague 1 démarre à 18:27:01 | tenu |
| Branche d'essais | `git merge-base --is-ancestor`, `git diff --name-only 95afd8c <commit> -- src/`, `essais.yml` à 892fb8f | 97a3c89, f609eea et 892fb8f ne sont pas dans j2. Les 7 vagues de la nuit 1 et les vagues 1 à 3 de la nuit 2 tournent sur le `src/` de j2 (95afd8c, puis f4a40cb). Les vagues 4 à 6 portent les essais de `src/jeu/partie.js`, lus seulement par `ESSAI_*` (inertes sans ces variables). La matrice est de 20 tâches au plus (`max-parallel: 20`) ; les runs comptent 20, 20, 20, 20, 20, 20, 16, puis 15, 18, 17, 19, 15, 4 tâches, plus une tâche « plan » chacun | tenu |
| Relevés bruts contre journaux | pour chaque run, les lignes `@@ c-*.jsonl` de tous les journaux, triées, contre `docs/v2/j2/batteries/*run<id>.jsonl` triés (`cmp`) | **Identiques** pour les 13 runs : 450, 480, 500, 500, 500, 470, 370, 279, 1 369, 1 743, 1 640, 277 et 440 lignes (9 018 en tout) | tenu |
| Conclusions des runs | `gh api …/runs/<id>` et `…/jobs` | 11 runs `success`. 48629147777 et 48630220349 sont en `failure` par la seule tâche `verif-lampe` (sortie 1 quand une ligne manque), comme batteries.md l'écrit. Chaque résumé de tranche porte `code=0` (la tâche J2-51 et les deux `verif-lampe` n'en portent pas) | tenu |
| Heures-cœur | Σ `temps` des lignes déposées ; pour la fourche, Σ `temps` des lignes `base`, qui englobent les branches ; plus `heures` des résumés de `verif-lampe` | Nuit 1 : 0,613 + 0,711 + 0,582 + 0,646 + 0,979 + 0,570 + 0,563 = **4,66**. Nuit 2 : 0,776 + 2,032 + 3,374 + (1,872 + 0,194) + 0,822 + (0,306 + 0,149) = **9,53**. Heures-vCPU de la nuit 1 (Σ durée des tâches × 4) : **6,85**. Cumul 14,2 sur 40 | tenu |
| Charge des machines de GitHub | `load average` des journaux | Nuit 1 : 0,07 à 5,49. Nuit 2 : vague 2 de 0,21 à 6,07, vague 3 de 0,08 à 6,76, vague 4 de 0,11 à 6,09, vague 6 de 0,07 à 4,18 ; les « médianes » publiées (4,52, 4,53, 3,92, 3,86) sont la valeur de rang n/2 + 1 | tenu |
| J2-39 | recompte indépendant (`recompte.cjs`, lu sur les relevés, sans les outils du lot) | 0 victoire sur 30 | tenu (passe) |
| J2-38 | recompte, puis `nice -n 19 node tools/arene.mjs --critere J2-38 --lieu contact --variante scripte --graines 5-5` | Détour 10/10 au tic 6 290 ; Premier contact 9/10, **graine 5 gagnée à 6 330** (rejouée ici : même tic, même empreinte 4127705022) ; La lampe 10/10. Sur 100 : 98/98, 82/72, 93/91 | tenu (échoue) |
| J2-32 | recompte avec ma règle D13 | Éveil novice 138/240 passe, expert 72/100 échoue ; Détour 117/240 échoue, 42/100 échoue ; Premier contact 203/240 échoue, 218/240 passe ; La lampe 200/240 échoue, 74/100 échoue | tenu (échoue) |
| J2-33 | recompte | privé perd : appel 100/100, cran 52, poussée 44, coupe 46, morsure 13, traiter 91, curiosité 188/240 ; « avec » : 138/240, 117/240, 117/240, puis 203/240 trois fois, puis 200/240. Seule Traiter passe ses deux parts | tenu (échoue) |
| J2-36 | recompte | 100, 86, 82 et 80 sur 100, D13 passe ; garde-fous 10, 9, 9 et 9 sur 10 | tenu (passe) |
| J2-40, J2-41 | `node tools/arene.mjs --agreger docs/v2/j2/batteries/n1-*.jsonl` ; recompte des lignes Curiosité et Calme ; `pont.mjs` de l'auteur, recopié sur ma copie, rejoué pour l'inerte | J2-40 : 3 événements tenus au Détour, 1 à Premier contact, 4 à La lampe (comme la table). J2-41 : 8 lignes jugées passent, 6 échouent, chiffres de la table. Curiosité 1 : 20/20, Curiosité 0 : 20/20 ; au Calme et sans Poussée, le Scripté gagne 20/20. Pont de la brèche sur le Scripté : 0/20 (maximum 0,155). Inerte hors du Scripté : médiane 0,0556, maximum 0,1341, 0/20 (sous charge 0,94) | tenu (échoue) |
| Nuit 2, base | `node tools/arene.mjs --agreger docs/v2/j2/batteries/n2-*.jsonl` ; recompte de J2-34, J2-03 et J2-07 | J2-34 expert 0/100, charges fixes 0/100. J2-03 : part de l'organisme 1 96 et 94 sur 100 ; l'organisme 2 perd toutes ses cellules dans 5 graines, l'organisme 1 jamais. J2-07 : 60 paires sur 60 d'empreintes identiques. J2-18 a 0,693, J2-19 a 0,159, J2-21 (1 200 : 58, 96, 3), J2-23 0,585, J2-24 0,674 / 0,294 / 0,055, J2-02b 7 épisodes et 0 figé, J2-13, J2-15 (0,358 ; 0,0106), J2-16, J2-17, J2-22 (3,507), J2-25, J2-26, J2-27, J2-28 f, J2-53, J2-04 b, J2-12 a : tous comme dans la table | tenu |
| Nuit 2, parties rejouées ici | `--graines 1-1` de J2-34 expert, J2-03 permutée, J2-07 Détour avec et sans, J2-13 Premier contact, J2-15 sans parade | 6 lignes sur 6 identiques aux relevés de GitHub (issue, empreinte, cellules) | tenu |
| Essais de replis | agrégats des fichiers `n2e-*` ; `node tools/verif-lampe.mjs --verdict` | E1, E2 et E3 : Franc 0,02 / 0,04 / 0,01, Boucle médiane 370 / 380 / 390, α 3,819 / 4,164 / 4,148, J2-17 b 4,6 / 4,8 / 6,05. E4 : J2-23 0,596, J2-24 0,658 / 0,328 / 0,115. E5 : J2-23 0,631, J2-24 0,232 / 0,023 / 0,001 ; ruée 15/20 pour 16 (E4 : 16/20) ; (a) et (b) manquent aux deux. J2-35 : base 0 / 0,333 / 0,111, jetons 3 : 0 / 0,25 / 0,444 | tenu (J2-19 a, voir défauts) |
| J2-43 a, Premier contact | `nice -n 19 node tools/perf.mjs --lieu contact --automate scripte --graine 1 --executions 3` | moyenne 0,456 ms, p99 1,747, pire 7,615 ms (tic 2), sans marque p99/moyenne 1,58 ; tous les tics sous 2 000 cellules ; sous charge 1,68 à 1,73 (`valide: false`). Rapport : 0,469 / 7,606 | tenu sous charge |
| J2-43 b, Premier contact | `nice -n 19 node --expose-gc tools/alloc.mjs --lieu contact --chauffe 2000 --tics 5000 --profil 0` ; `nice -n 19 node tools/desopt.mjs --lieu contact --tics 7200` | rejeu fidèle, 3 099 280 octets pour un seuil de 59 848 (66 événements du corps, 36 des structures), 0 ramassage : manqué. **13** désoptimisations après le tic 1 000, comme le rapport | tenu (manqué) |

Je n'ai pas rejoué J2-43 a et b au Détour ni à La lampe, ni les essais E1 à E5 eux-mêmes : leurs relevés sont ceux des
journaux, et leurs agrégats se refont à partir de ces relevés.

## Mutations (copie jetable)

Chaque mutation est jouée contre `tests/arene-j2.test.mjs`, le seul essai qui importe `tools/arene-j2.mjs` et
`tools/fourche.mjs` (`grep -l`), sous `nice -n 19`.

| Mutation | Où | Effet sur une vraie partie | Essais |
|---|---|---|---|
| Signe : `l.ticGagne < 6000` devient `> 6000` | `agregerJ2`, seuil de J2-38 | J2-38 compterait comme tenue la seule graine hors seuil (graine 5, 6 330) et manquerait toutes les autres | **5 sur 5 passent : survit** |
| Ordre : l'arrêt sur l'issue (`etatPartie(P).etat !== 'enCours'`) passe avant la lecture des événements du tic | `jouerLieu` | La lampe, graine 1, Scripté : la partie est gagnée au tic 4 520, mais la ligne porte `ticGagne: null` et `score: 0,999` (relevé de GitHub : 4 520 et 1,3722). J2-38 manquerait sur tous ses lieux | **5 sur 5 passent : survit** |
| Oubli d'état : la garde `tics[c.nom] === null` est retirée (chaque occurrence écrase la précédente) | `suiviChronique` (J2-40) | Le détour, graine 1 : coeurAffame lu à 4 139 au lieu de 539, coeurRepu à 4 415 au lieu de 2 341, Veine en déclin à 6 201 au lieu de 3 681 | **5 sur 5 passent : survit** |
| Témoin, ordre : le cas « porter à 240 » passe avant le cas « échoue » | `regleBande` | — | 1 échec (« expected 'echoue', actual 'porter a 240' ») : prise |
| (écartée) Rang 1 et rang 2 permutés | `jouerFourche` | Mutation équivalente pour J2-35 : la règle « aucun rang meilleur dans plus de 70 % » ne dépend pas du nom des rangs | passe ; non comptée |

Les essais de l'arène jouent des tranches de 120 tics (900 pour la fourche) : aucune partie n'y est gagnée, et
`agregerJ2` n'y est vérifié que par la présence de chaque critère. Les verdicts publiés restent justes, puisque mon
recompte indépendant les retrouve. Mais rien dans `npm test` ne garde la logique qui les produit.

## Lecture du diff

- **Automate à l'écran** : `tools/arene-ecran.mjs` ajoute `avancement: goal(mondeDe(P), 1).avancement` à la ligne,
  après la partie. C'est l'arène qui le lit, pas l'automate : `src/interface/automates/` n'est pas touché.
- **Allocations par image** : aucun fichier du rendu ni de l'interface n'est touché. Les outils ajoutés allouent hors
  de la boucle mesurée. `alloc.mjs --lieu` rejoue le journal du Scripté sans objet du Scripté, et vérifie le rejeu par
  l'empreinte (« rejeu fidèle » rejoué ici).
- **`perf.mjs --automate scripte`** : seul `avancerPartie` est chronométré ; le Scripté joue hors de la mesure.
- **`creerExpertPrive` (J2-33, J2-41)** : il filtre les candidats de l'expert. L'écart est publié (le chargeur refuse de
  fermer une notion dont Azur se sert). Le cran et la Curiosité sont forcés par `reglagesForces`, le Scripté sans Poussée
  par le retrait de la notion. C'est conforme à la mesure écrite, au détail publié près.
- **J2-38 au Détour** : la victoire est lue au tic 6 290, celui de la décision 87 c ; le critère écrit encore 5 510.
  L'écart est publié.
- **`suiviF3` et `pontBreche`** lisent le monde à l'indice de boucle `t`, donc au tic `t + 1`. La progression de
  l'objectif ne change qu'aux évaluations, et le pont est lu une fois : sans effet mesurable.
- **Relevé inventé ou recopié** : aucun. Les relevés sont ceux des journaux ; les chiffres de batteries.md sortent des
  agrégats, à deux exceptions de rédaction près (défauts 2 et 3).
- **Choix publiés** : J2-34 (charges fixes jugées sur leurs défaites), J2-03 (nul compté un demi, aucun relevé), J2-40
  (« genre 2 type X » lu à la première apparition). Ce sont des lectures, aucune règle neuve.

## Défauts

1. **Majeur — les essais de l'arène ne gardent pas la logique des verdicts** (`tests/arene-j2.test.mjs`,
   `tools/arene-j2.mjs`). Les trois mutations ci-dessus survivent. Attendu : un essai qui donne à `agregerJ2` des lignes
   fixées et vérifie les valeurs. Il porterait sur une graine gagnée hors seuil à Premier contact, une victoire au tic
   6 290 au Détour, la première occurrence d'un événement de chronique, une part privée de J2-33 et un garde-fou de
   J2-36. S'y ajoute une tranche courte qui gagne (par exemple Éveil, Scripté) et doit porter un `ticGagne` entier et un
   score au-dessus de 1. Chaque mutation doit y échouer. Même remarque, de moindre portée, pour `agregerSuite` (même
   forme d'essai, présence seule).
2. **Mineur — J2-19 a sous les essais du Trésor, deux bases mêlées** (batteries.md, « J2-19 a reste tenu (0,170 au
   pas 1 ; 0,141 au pas 2) »). 0,170 est le pas 1 sur les lieux 2 à 4 seuls ; 0,141 est le pas 2 avec l'Éveil de la base.
   Sur une même base : 0,156 et 0,141 (avec Éveil), ou 0,170 et 0,154 (sans). Le verdict ne change pas (sous 0,2).
3. **Mineur — nombre d'essais** : batteries.md écrit « `tests/arene-j2.test.mjs` (4 essais) ». Le fichier en compte 5
   depuis f33f991, comme le rapport de l'auteur.
4. **Mineur — nom trompeur** : `agregerJ2` range les graines hors seuil de J2-40 sous `horsSeuil15`, alors que le seuil
   appliqué est 30 %, celui du critère.
5. **Mineur, branche d'essais seulement — résumé de tranche de la fourche** : `essais/outils/resume.cjs` additionne le
   `temps` des lignes `base` et des lignes `decision`, alors que le temps d'une ligne `base` englobe déjà ses branches.
   Les résumés impriment donc 1,372 et 1,444 heure-cœur pour les vagues de la fourche, au lieu de 0,776 et 0,822.
   L'auteur a publié les bons chiffres (somme des lignes `base`, comme `agregerFourche`).

## Points de l'auteur au directeur

Je les ai vérifiés comme constats, et ils tiennent. Je n'ai pas à les trancher. Un complément pour le point 9 (J2-03) :
l'avantage de l'organisme 1 se voit aussi dans les extinctions. L'organisme 2 perd toutes ses cellules dans 5 graines
sur 100 dans chaque batterie, l'organisme 1 dans aucune.

## Fichiers

- Ce rapport : `docs/v2/j2/contre-batteries.md`.
- Hors dépôt (bloc-notes de la session) : journaux des 237 tâches, comparaisons, recompte indépendant `recompte.cjs`,
  sorties des mutations.
