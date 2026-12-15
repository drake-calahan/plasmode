# Contre-épreuve de la tâche E2 du J3 (E2-1)

**Tâche éprouvée.** Le lot E2 (partie 3 § 2.3 et § 2.4, rang 11 du § 7.1 ; ordre I2b → E2 → E4, décision 95) : l'acquis,
`exprimer` à l'acte II (acquis, exclusion, greffes dans les cases), la revérification de l'exclusion au pouls de
paiement, la greffe offerte (`offrirGreffe`), l'acquis porté à l'entrée de l'acte II, l'essai de la décision 88 (e) et
tools/sondes/mutations-e2.mjs. Rapport de l'auteur : lot-e2.md. Commits (`git log --oneline 6bb424e..b60f440`) :
- 1813c3a, essais seuls (expression-acte2, greffes neufs ; expression, trame-format, etat refondus, forme d'avant citée) ;
- 4685e92, code : acquis.js, champs `acquis` et `greffeOfferte` (corps.js) ;
- 8c9e33a, essai seul : la scène de 88 (e) refondue (barre de 3 × 64) ;
- 411eb6d, essai seul : trame-j2 compte 22 raisons ;
- b857161, code : expression.js, commandes.js, trame-format.js, coeur.js, pioche.js, partie.js, campagne.js, modele.md,
  trame.md ;
- 032f3aa, essai seul : fumée de la sonde ; 7fbc55b, la sonde (X1 à X17) ;
- c731aaa, essai seul : commandes.test.mjs, table RAISONS avec 29 et 30 ;
- 073cd3e, code : acquis.js sans `**` ;
- b60f440, rapport et registres.

`git show --stat` le montre : chaque commit d'essai ne touche que tests/, chaque commit de code ne touche que src/, tools/
ou les documents de son code. Aucun fichier de lieu (src/logique/lieux/) n'est touché.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit d'E2.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-e2, à b60f440 : la copie propre (npm test, verifier, registres, essais d'E2) ;
- /tmp/contre-e2-hist : la copie jetable. Je l'ai posée à chaque commit pour l'ordre essai/code, puis à b60f440 pour les
  mutations, une à la fois, le fichier rendu après chacune (`git status --short` vide à la fin).

Mes sondes restent au scratchpad de la session, dossier `ce2/outil/` : `mesmut.mjs` (mes mutations C1 à C6, une à la
fois) et `sonde-ce2.mjs` (deux comportements livrés qu'aucun essai ne garde, § 4). Toute durée est prise au conteneur,
**sous charge** (4 cœurs partagés), sous `nice -n 19`, avec au plus 2 processus lourds à la fois.

**Verdict : tenu.** Chaque critère que l'auteur porte est reproduit : J3-41 (8 sur 8) et J3-42 (7 sur 7), laissés « en
cours » à bon droit ; l'essai de 88 (e) ; les 17 mutations de la sonde, prises avec les mêmes comptes que le rapport ;
npm test (1 942 essais, seuls les six de la dette échouent) ; verifier code 0 ; registres ok. Chaque essai précède son
code et a été vu en échec. Aucun défaut bloquant ni majeur. **Cinq mineurs (m1 à m5)** : deux de mes trois mutations
survivent (ordre, oubli d'état), et deux autres à moi aussi ; un Choix d'`offrirGreffe` n'est ni écrit au directeur ni
essayé ; le point 3 de J3-41 ne vérifie pas le débit ; un essai existant a été refondu après le code.

## 1. Critères portés, rejoués

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| J3-41 (six points, bits d'acquis, 88 e) | `nice -n 19 node --test tests/expression-acte2.test.mjs tests/greffes.test.mjs` (à b60f440) | 8 sur 8 pour expression-acte2, 15 sur 15 pour les deux fichiers ; 5,1 s réel, sous charge | tenu (état « en cours » juste : le point 3 se joue sur suiteActeII, Carmin vient en L3) |
| J3-42 (six points, le 3 en deux essais) | même commande | 7 sur 7 | tenu (« en cours » juste : le point 4 passe par `offrirGreffe`, la Fusion vient au rang 13) |
| Décision 88 (e) | essai 8 d'expression-acte2 | passe ; X17 (mode 2 ignoré) le fait échouer, 1 sur 8 | tenu |
| Mutations de la sonde (78 f, 86 j) | `nice -n 19 node tools/sondes/mutations-e2.mjs /tmp/contre-e2-hist` | 17 sur 17 prises, code 0 ; mêmes comptes que lot-e2.md § 5.1 (X1 3/15, X2 1/15, X3 3/15, X4 2/15, X5 à X7 1/15, X8 2/15, X9 2/6, X10 à X14 1/15, X15 et X16 3/15, X17 1/8) ; 2 min 37 s réel, 3 min 24 s de processeur, sous charge | tenu |
| Mutation nommée par le cahier (partie 3 § 6.1, « E2, revérification au paiement ôtée ») | X1 de la sonde | prise, 3 sur 15 (J3-42 (3) deux fois et (6)) | tenu |
| Bris de J2-45 si l'acquis s'écrit à l'acte I | X9 posée à la main, `nice -n 19 node --test tests/journaux-j2.test.mjs` | 2 échecs sur 6 : lampe graine 1, attendu 311365670, obtenu 903726792 ; campagne graine 1, attendu 3060437191, obtenu 2885017905 : les chiffres du rapport, au chiffre près | tenu |
| `**` refusé par verifier de 4685e92 à c731aaa | `npm run verifier` à c731aaa | « Non déterministe dans src/logique/evolution/acquis.js : ** », code 1 ; code 0 à b60f440 | tenu (écart déclaré, corrigé) |
| npm test | `time nice -n 19 npm test` à b60f440 | 1 942 essais, 1 936 passent, 6 échouent : 421, 422 (coupe de tronc et vraie boucle), 535 (exploration clairsemée), 537, 538 (famines du tiers lointain), 1838 (trésor à deux nutriments, base 05807ab) ; aucun intermittent R2 ; 17 min 15 s réel, 42 min 43 s de processeur, sous charge | tenu |
| npm run verifier | `nice -n 19 npm run verifier` | « vérification : 213 fichiers, syntaxe correcte », code 0 | tenu |
| Registres | `node tools/verif-j3.mjs --taches` ; `--registre --cahier <cahier du J3>` | ok, aucune violation, attente E2-1 sans contre-épreuve (levée par ce document) ; ok, 114 critères (8 passent, 24 en cours, 81 à faire, 1 échoue), les nombres du rapport | tenu |

La CI de b60f440 est relue au § 5.

## 2. Ordre essai/code

Rejoué dans la copie jetable, commit par commit (`node --test` sur les fichiers nommés) :

- à 1813c3a (essais seuls) : 5 échecs sur 23 (expression-acte2, greffes et expression échouent à l'import d'acquis.js ;
  trame-format, raisons 29 et 30 ; etat, champs absents) ;
- à 4685e92 (acquis.js) : expression-acte2 échoue aux points 1, 3, 5, 6 et 88 e, greffes à l'import (`offrirGreffe`
  absent), trame-format 1 : ce que dit le message du commit ; de même à 8c9e33a ;
- à 411eb6d : trame-j2 s'y ajoute en échec (8 sur 43) ;
- à b857161 (code) : tout passe sauf « refus : chaque raison porte son code du § 3.6 » de commandes.test.mjs (1 sur 49) ;
- l'essai de c731aaa posé sur 4685e92 : 1 échec sur 14 ; la fumée à 032f3aa : 1 sur 34, en échec avant la sonde.

Chaque essai a donc été commis seul et vu en échec avant son code. Une exception d'ordre, déclarée : c731aaa refond
un essai existant **après** le code qui l'a cassé (m5).

## 3. Lecture du diff

`git diff 6bb424e b60f440 -- src/`, ligne à ligne, contre le § 2.3 et le § 2.4 de la partie 3 et le § 3.2 :

- raisons 29 « greffe exclue » et 30 « allèle non acquis » : les codes du § 3.2, dans commandes.js et trame-format.js ;
- `exprimer` : 12 après lieuGagne, puis 5, puis acquis (30), puis exclusion (29) ; la notion reste fermée à l'acte I
  (commandes.js l. 51 : aucun lieu de l'acte I ne nomme `exprimer`), la vérification de l'acquis n'y change rien ;
- `etapeExpression` : l'exclusion revérifiée après le contrôle du trésor, donc au pouls de paiement ; rien n'est payé,
  l'attente est levée, un `refus` publié ; le prix 0 d'une greffe offerte ne touche ni trésor, ni brûlé, ni Pertes ;
- l'instantané copie `etatJ2` en entier (monde.js l. 645) : la forme `{ locus: −1, allele: −1, greffe, case }` de
  l'attente y passe, et J3-42 (6) le vérifie ;
- aucune donnée de lieu changée ; aucune lecture de l'état logique par l'écran (rien sous src/interface/) ;
- les essais refondus (expression, trame-format, etat, trame-j2, commandes) citent leur forme d'avant et ne s'affaiblissent
  pas : les deux exclus ajoutés à etat.test.mjs sont les champs neufs de l'acte II, qu'une scène de l'acte I ne change
  pas, comme sel et hab avant eux.

Les Choix de l'auteur sont au § 6 de lot-e2.md, sauf un (m3). L'acquis non écrit à l'acte I s'écarte de la lettre du
§ 2.3 (« une carte choisie à la pioche devient acquise ») ; l'écart est mesuré et porté au directeur, et je l'ai
reproduit (§ 1).

## 4. Mutations

Dans /tmp/contre-e2-hist à b60f440, une à la fois, le fichier rendu après chacune.

| Mutation | De | Essais | Résultat |
|---|---|---|---|
| X1 à X17 de tools/sondes/mutations-e2.mjs (X1 nommée par la partie 3 § 6.1) | auteur | E2, journaux-j2 (X9), expression-acte2 (X17) | 17 sur 17 prises (§ 1) |
| C1 **signe** : `org.greffes[1 + k] === n` au lieu de `1 − k` (la même greffe dans l'autre case n'est plus vue pour la case 1) | à moi | expression-acte2, greffes | prise, 1 sur 15 (J3-41 (5)) |
| C2 **ordre** : l'exclusion revérifiée **avant** le contrôle du trésor | à moi | expression-acte2, greffes | **survit**, 0 sur 15 (m1) |
| C3 **oubli d'état** : `porterAcquis` ne pose plus `greffeOfferte` porté | à moi | E2 + campagne-acte2, depart-simule, etat, pioche, jumelle | **survit**, 0 sur 51 (m2) |
| C4 oubli : les cases de greffe portées ne sont plus posées à l'entrée de l'acte II | à moi | les mêmes 51 | prise, 1 sur 51 (J3-41 (3)) |
| C5 oubli : `porteePartie` rend `acquis: 0` | à moi | les mêmes 51 | prise, 2 sur 51 (J3-63 (7), J3-41 (3)) |
| C6 oubli : `acquisDuPorte` ignore les cases de greffe | à moi | les mêmes 51 | **survit**, 0 sur 51 (m2) |
| C7 : `offrirGreffe` met en attente une greffe déjà portée | à moi | expression-acte2, greffes | **survit**, 0 sur 15 (m3) |
| C8 : le trésor n'est plus débité (`H.tresor[k] -= q` ôté) | à moi | expression-acte2 | prise par J3-41 (2), 1 sur 8 ; **J3-41 (3) passe** (m4) |

Le comportement que C2 et C3 changent est observable : `sonde-ce2.mjs` à la tête, puis sous C2 et C3 posées ensemble.
(a) Greffe exclue en attente, trésor 10 sous le prix, une fin de pouls : 0 refus et l'attente gardée à la tête ; 1 refus
et l'attente levée sous C2. (b) État porté avec `greffeOfferte` 2 : `o1.greffeOfferte` vaut 2 à la tête, 0 sous C3.

## 5. CI

Deux runs « Vérification » sur b60f440 (head_sha b60f440f9e…), ouverts par la poussée de l'auteur : 49076944879 (push,
job 150963033772) et 49076950593 (pull_request, job 150963049322). Journaux relus par
`gh api repos/<dépôt>/actions/jobs/<id>/logs`, recomptés à la main : dans chacun, `npm run verifier`
donne « vérification : 213 fichiers, syntaxe correcte », puis `npm test` 1 942 essais, 1 936 passent, 6 échouent, les
six de la dette (421, 422, 535, 537, 538, 1838), comme au conteneur. La conclusion « failure » des deux runs vient de ces
six seuls. Ces runs ne sont pas des runs d'essais : l'auteur n'a lancé aucun run vers essais/** ni batteries/**, et
budget.md n'en compte pas.

## 6. Défauts

Aucun bloquant, aucun majeur.

- **m1 (mineur).** « Au pouls de paiement » (§ 2.4, point 2 ; § 2.3 : le premier pouls où le trésor atteint le prix)
  n'est gardé par aucun essai. Chaque scène de J3-42 (3) et (6) pose 100 S au trésor avant le pouls, si bien qu'une
  revérification faite dès le premier pouls libre, trésor vide (C2), passe les 15 essais. Le refus serait publié avant le
  pouls de paiement. Attendu : un essai où la greffe exclue attend sous le prix (trésor 10), sans refus à ce pouls, puis
  un seul refus au pouls où le trésor atteint 80.
- **m2 (mineur).** Le bit gratuit porté d'un lieu de l'acte II au suivant (`porterAcquis`, partie.js) n'a aucun essai :
  C3 survit à 51 essais, et J3-41 (3) ne porte que `greffeOfferte: 0`. De même, l'union des cases de greffe dans
  `acquisDuPorte` (C6) : l'essai donne la greffe 2 à la fois dans `acquis` et dans `greffes`. Attendu : un état porté avec
  `greffeOfferte` non nul et une greffe dans une case absente d'`acquis`.
- **m3 (mineur).** `offrirGreffe` ne met pas en attente une greffe déjà portée dans une case (expression.js l. 243 :
  `|| org.greffes[0] === n || org.greffes[1] === n`). C'est un Choix : le § 2.4 dit seulement « si aucune expression
  n'attend ». Il n'est pas au § 6 de lot-e2.md et aucun essai ne le garde (C7 survit). Attendu : le Choix porté au
  directeur et essayé.
- **m4 (mineur).** J3-41 (3) relève `tresor` et `cellule` (`r = { e, tresor, cellule: H.cellule }`) sans jamais les lire.
  Le critère dit « débitée du trésor » ; sans le débit (C8), le point 3 passe. Le débit n'est gardé que par le point 2,
  sur une autre scène. Attendu : sur la scène du point 3, le trésor du pouls de paiement baisse de 80 S.
- **m5 (mineur, déclaré).** c731aaa refond un essai existant (commandes.test.mjs) **après** le code b857161 qui l'a cassé :
  de b857161 à 7fbc55b, un essai hors de la dette échoue ; de 4685e92 à c731aaa, `npm run verifier` rend 1. Les deux sont
  au § 4 de lot-e2.md. verif-j3 --taches ne le voit pas (l'essai 1813c3a précède le code). Attendu : l'excuse au registre
  si le directeur la donne, comme celle de 89 (i).

## 7. Au directeur (rien de neuf hors du rapport de l'auteur, sauf m3)

Les points 1 à 11 du § 6 de lot-e2.md sont exacts au code et aux mesures que j'ai rejouées : acquis non écrit à l'acte I
(J2-45 cassé sinon, 2 échecs reproduits) ; raison 30 pour une greffe ; cases ; plafond d'une greffe offerte ; bloc de
campagne sans octets d'acquis ni de greffes (campagne.js l. 176 : une attente de greffe s'y écrit −1/−1 et se relit
`null`) ; trame −1/−1 pour une greffe (trame.js l. 228 et l. 592) ; J3-42 (3) inatteignable par commande (pioche différée
et refus 20 pendant une attente) ; exclusion par case. S'y ajoute m3.
