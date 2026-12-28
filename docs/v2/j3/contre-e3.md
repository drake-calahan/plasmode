# Contre-épreuve du lot E3 du J3 : bloc de campagne v2, greffes au champ 23, fusionFaite portée, vouer et la notion de la carte

Je suis l'agent des contre-épreuves. Je n'ai écrit aucun commit du lot E3. J'ai suivi la méthode du § 7.1 du cahier
(partie 5 § 8.1) :

- chaque essai et chaque critère porté, rejoués ;
- l'ordre essai/code, relu dans `git log -p` et rejoué commit par commit dans une copie jetable ;
- les 13 mutations du lot, appliquées une à une ;
- cinq mutations à moi (un signe, un ordre, deux oublis d'état, une comparaison) et la mutation que le cahier nomme
  pour E3 ;
- le diff `ecfb1e2..9fdca23`, lu ligne à ligne ;
- la CI de 9fdca23, relue par `gh api`.

Tout a tourné au conteneur (4 cœurs partagés), sous `nice -n 19`, avec au plus deux processus lourds à la fois. D'autres
travaux tournaient sur la machine : la charge relevée va de 2,1 à 7,7 (moyenne sur une minute). **Tous les temps sont donc sous charge.**

Copies de travail :

- `/tmp/contre-e3` : copie propre, à 9fdca23, la tête de E3-1 ;
- `/tmp/contre-e3-hist` : copie jetable (`git worktree add --detach`), mise tour à tour à 1cb1fd5, fcc838c, a158b60,
  2084b30, d36fbe3, a97749a, ecfb1e2 et 9fdca23 ; les mutations y ont tourné, à 9fdca23.

**Verdict : tenu.** Les quatre points que le lot dit faits sont reproduits :

- 97 (d) : le bloc de l'acte II en version 2 (79 octets) ;
- la relecture d'un bloc de version 1 (72 octets) ;
- 106 (c) : les greffes au champ 23 ;
- 136 : fusionFaite portée ;
- 120 (f) : vouer refuse une carte dont la notion est fermée.

Ce que le lot donne pour non fait l'est bien : J3-43 (avec 120 g), J3-59 (a), J3-57 (a) et 106 (g). Aucun essai n'est
écrit pour eux. La suite complète ne fait échouer que les six essais de la dette, au conteneur comme en CI.

Aucun défaut bloquant ni majeur. Je relève quatre mineurs (n1 à n4, § 5) :

- n1 : l'essai de la page (fcc838c) n'échoue pas « sans le code », comme le rapport l'écrit. Il échoue seulement avec le
  campagne.js de la version 2 sans page.js.
- n2 : la greffe 7 ne traverse pas le bloc dans un essai. Ma mutation X1 survit.
- n3 : la ligne E3-1 de taches.md place encore le contrôle de 120 (f) « après site pas mûr ». Le code le place aussi
  après « invalide ».
- n4 : un commentaire de doc est mal placé dans trame-format.js.

Le directeur garde l'arrêt du lot et les Choix du § 6 de lot-e3.md (§ 6 ci-dessous).

## 1. Ordre essai/code (J3-111)

J'ai lu les 11 commits de `ecfb1e2..9fdca23` dans `git log -p`, et `git show --stat` de chacun. Les commits d'essais ne
touchent que `tests/`. Chaque commit de code vient après les siens :

| Commit | Genre | Fichiers |
|---|---|---|
| 1ee73b4 | budget | docs/v2/j3/batteries/budget.md |
| 990f280 | essais | tests/campagne-acte2.test.mjs, tests/glyphes.test.mjs |
| 1cb1fd5 | essai corrigé | tests/campagne-acte2.test.mjs (3 lignes) |
| fcc838c | essai | tests/page-acte2.test.mjs |
| 10889f0 | code | campagne.js, page.js, partie.js, trame-format.js, trame.js, vue-ecran.js, trame.md, modele.md |
| a158b60 | essai | tests/organes.test.mjs |
| 2084b30 | code | commandes.js, organes/vouer.js |
| d36fbe3 | essai (fumée) | tests/outils-diagnostic.test.mjs |
| 9ac71ba | outil | tools/sondes/mutations-e3.mjs |
| a97749a | code | commandes.js, organes/vouer.js |
| 9fdca23 | rapport | lot-e3.md, taches.md, budget.md |

Je les ai rejoués dans la copie jetable :

- **1cb1fd5**, sans le code : `node --test tests/glyphes.test.mjs tests/campagne-acte2.test.mjs` donne `# tests 16`,
  `# pass 11`, `# fail 5`. Les essais en échec sont J3-63 (7) refondu, « E3, décision 97 (d) » aller-retour, « E3,
  décision 97 (d) » version 1, « E3, décision 136 » et « E3, décision 106 (c) ». C'est le relevé de lot-e3.md § 1.2.
- **fcc838c**, sans le code : `node --test tests/page-acte2.test.mjs` donne `# pass 7`, `# fail 0`. L'essai « E3,
  décision 97 (d) : creerSeance({ bloc }) relit un bloc… de la version 1 » **passe**. Le rapport écrit pourtant
  « 6 réussis, 1 en échec », `rang 8 dans le bloc (0 à 4)`, « sans le code » (lot-e3.md § 1.2 et § 5.1). Pourquoi il
  passe : avant E3, le bloc de la séance fait déjà 72 octets à la version 1. `C.TAILLE_BLOC_CAMPAGNE_II_V1` est
  indéfini, et `slice(0, undefined)` rend le bloc entier.
  J'ai reproduit l'échec cité dans un seul état : fcc838c avec le `src/jeu/campagne.js` de 10889f0, et page.js laissé
  d'avant. Cela donne `# pass 6`, `# fail 1`, `error: 'campagne : rang 8 dans le bloc (0 à 4)'`. Le relevé a donc été
  pris avec le code de campagne.js déjà posé, pas au commit d'essai. L'essai garde bien page.js : la mutation S1 le
  fait échouer (§ 3). C'est le mineur n1.
- **a158b60** : `node --test tests/organes.test.mjs` donne `# pass 12`, `# fail 1`. L'essai en échec est `not ok 13 -
  E3, décision 120 (f)`.
- **2084b30** : `node --test tests/fantome-acte2.test.mjs tests/refus-acte2.test.mjs` donne `# pass 10`, `# fail 1`.
  L'essai en échec est J3-96 (a), avec `expected: 5`, `actual: 1`. C'est l'échec que lot-e3.md § 1.6 décrit, et
  a97749a le corrige sans toucher l'essai : `git show a97749a --stat` ne nomme que deux fichiers de `src/`.
- **d36fbe3** : `node --test --test-name-pattern='mutations-e3' tests/outils-diagnostic.test.mjs` donne `# fail 1`,
  avec `Cannot find module '…/tools/sondes/mutations-e3.mjs'`. À a97749a : `# pass 1`, `# fail 0`.

**La refonte de J3-63 (7)** (990f280) cite sa forme d'avant en commentaire,
`assert.equal(TAILLE_BLOC_CAMPAGNE_II, TAILLE_BLOC_CAMPAGNE + 14, …)`. Elle n'affaiblit rien : la même égalité porte
maintenant sur `TAILLE_BLOC_CAMPAGNE_II_V1`, et une assertion de plus exige « version 2 = version 1 + 7 ». Le reste de
J3-63 (7) est inchangé, et aucun autre essai n'est touché (`git diff --stat ecfb1e2 9fdca23 -- tests` : seulement des
ajouts, et ces deux lignes).

**La fixture de la version 1** (`BLOC_V1`, 72 octets hexadécimaux, tests/campagne-acte2.test.mjs) n'est pas inventée.
Je l'ai relue avec le code de ecfb1e2 (copie jetable), sans rien d'E3 : rang 7, graine a1b2c3d4, essais 3, génome
[1,0,2,0,3,0,0,1], attente (2, 1), rivales {2 : épargnée +3, 3 : −2, 4 : null}, lampeEvitee 1, fievre 1,
marquesDepuisPioche 4, habSel 0,375, acquis 2 113 729. Réécrit par le même code, le bloc rend **les mêmes 72 octets**
(`réécrit identique : true`).

## 2. Critères portés, rejoués

| Point | Commande | Résultat |
|---|---|---|
| 97 (d), 136, 106 (c), 120 (f), J3-96 (a), J3-95, J3-63, fumée | `node --test` sur fantome-acte2, refus-acte2, organes, glyphes, campagne-acte2, page-acte2, campagne-rivales, outils-diagnostic, filtre `E3\|J3-96\|J3-95\|J3-63\|mutations-e3` (à 9fdca23) | `# fail 0` |
| suite complète | `nice -n 19 npm test` (à 9fdca23) | voir § 4 |
| vérificateur | `nice -n 19 npm run verifier` | voir § 4 |
| registre des tâches | `node tools/verif-j3.mjs --taches` (avant mon inscription, puis après le commit de ce rapport) | `ok: true`, `violations: []` ; avant : attente « E3-1 : aucune contre-épreuve inscrite » ; après : plus d'attente pour E3-1 |
| registre des critères | `node tools/verif-j3.mjs --registre` | `ok: true`, 114 critères |

Lecture du code, point par point :

- **97 (d)** : `ecrireBlocCampagneII` écrit 7 octets après les 72 de la version 1 (octet de version 2) : acquis Uint32,
  cases de greffe 2 × 4 bits, greffeOfferte (bits 0 à 6), et l'octet d'attente. Dans cet octet, les bits 0 à 3 portent
  la greffe, le bit 4 sa case et le bit 7 fusionFaite.
  - `lireV2` refuse une case au-delà de 7, le bit 7 de greffeOfferte et les bits 5 et 6 de l'attente.
  - Une version autre que 1 ou 2 est refusée, de même qu'un bloc de version 2 de moins de 79 octets.
  - Le bit d'une greffe n dans greffeOfferte est `1 << (n − 1)` (expression.js, `bitOffert`). Les bits 0 à 6 suffisent
    donc pour les greffes 1 à 7. L'acquis tient en 31 bits (acquis.js, greffes aux bits 24 à 30).
- **Version 1 relue** : l'acquis vient de `acquisDuPorte`, comme avant E3 ; les cases sont à 0, greffeOfferte à 0,
  fusionFaite à 0. La page reconnaît un bloc de 72 ou de 79 octets (page.js).
- **Au rang 4**, un bloc de version 2 relu donne `greffes: [0, 0]`, `greffeOfferte: 0`, `acquis` lu. Avant, ces clés
  manquaient. Cela ne change pas la partie : `appliquerPorte` exprime le génome dans les deux cas (le génome est
  toujours porté), et `porterAcquis` fait un OU avec l'acquis dérivé. L'essai le vérifie par l'empreinte
  (`empreintePartie(partieDuLieu(r3))`).
- **106 (c)** : trame.js écrit `(gf[0] & 15) << 12 | (gf[1] & 15) << 16` dans SO_ALLELES. Les bits 0 à 11 ne changent
  pas, et la largeur du champ 23 non plus. `greffesPortees(vue, org)` lit la **trame** (`vue.souches`), jamais le
  monde : la frontière logique/écran tient.
- **136** : `porteePartie` rend `fusionFaite` à l'acte II seulement. `appliquerPorte` ne le pose qu'à l'acte II, et fusion.js
  (l. 121, 133) et commandes.js (l. 411) le lisaient déjà depuis R8.
- **120 (f)** : `vouerSite` reçoit `notionOuverte` et refuse « notion fermée » après « verrou », « site pas mûr » et
  « invalide ». Une carte qui n'est pas une vocation est refusée « invalide » plus haut (`v === 0`). Le code rendu est
  1 et non 29 : `RAISONS.greffeExclue` vaut 29 (trame-format.js, l. 380). L'écart est déclaré et va au directeur.
- **Aucune donnée de lieu changée** : `git diff --stat ecfb1e2 9fdca23` ne touche aucun fichier de `src/logique/lieux/`.
  **Aucune règle neuve non déclarée** : les deux Choix du code (fusionFaite au bit 7, ordre de 120 f, code 1) sont écrits
  dans lot-e3.md § 6 et § 7, et dans le commentaire de tête du bloc (campagne.js).

## 3. Mutations

### 3.1 Celles du lot

J'ai lancé `node /home/user/plasmode-j3/tools/sondes/mutations-e3.mjs /tmp/contre-e3-hist`, sur la copie jetable à
9fdca23. **13 mutations sur 13 sont prises**, en 48 s murales (sous charge). Les essais en échec :

| Mutation | Échecs | Essai qui échoue |
|---|---|---|
| B1 | 2 sur 3 | « E3, décision 97 (d) » aller-retour |
| B2 | 1 sur 3 | « E3, décision 97 (d) » aller-retour |
| B3 | 2 sur 3 | « E3, décision 97 (d) » aller-retour |
| B4 | 1 sur 3 | « E3, décision 97 (d) » aller-retour |
| B5 | 1 sur 3 | « E3, décision 97 (d) » version 1 |
| B6 | 1 sur 3 | « E3, décision 97 (d) » aller-retour |
| P1 | 1 sur 3 | « E3, décision 136 » |
| P2 | 1 sur 3 | « E3, décision 136 » |
| G1 | 1 sur 1 | « E3, décision 106 (c) » |
| G2 | 1 sur 1 | « E3, décision 106 (c) » |
| S1 | 1 sur 1 | page-acte2 « E3, décision 97 (d) » |
| N1 | 1 sur 1 | organes « E3, décision 120 (f) » |
| N2 | 1 sur 1 | organes « E3, décision 120 (f) » |

C'est le tableau de lot-e3.md.

### 3.2 Les miennes

Le script est hors dépôt (scratchpad). Il applique une mutation à la fois, lance les fichiers nommés **entiers**, sans
filtre de nom, puis rend le texte. Il a tourné en 59 s murales (sous charge).

| Id | Genre | Mutation | Fichiers d'essais | Résultat |
|---|---|---|---|---|
| X4 | signe | trame.js : case 0 de greffe au bit 11 au lieu de 12 | glyphes | **prise**, 1 sur 6 : « E3, décision 106 (c) » |
| X2 | ordre | vouer.js : la notion de la carte jugée avant « verrou » et « site pas mûr » | organes, refus-acte2, fantome-acte2 | **prise**, 3 sur 24 : J3-96 (a), J3-95 (31), J3-95 (décision 106 d) |
| X3 | oubli d'état | campagne.js : greffeOfferte lue du bloc v2 mais non posée sur l'état porté | campagne-acte2 | **prise**, 3 sur 10 : J3-63 (7), « E3, 97 (d) » aller-retour, « E3, 97 (d) » version 1 |
| X5 | oubli d'état | campagne.js : fusionFaite d'un bloc v1 laissée indéfinie (`p.fusionFaite = 0` ôté) | campagne-acte2 | **prise**, 1 sur 10 : « E3, 97 (d) » version 1 |
| X1 | comparaison | campagne.js, `lireV2` : `g0 > 7 \|\| g1 > 7` devient `>=` (la greffe 7 refusée dans une case) | campagne-acte2, page-acte2, campagne-rivales | **survit**, 0 sur 21 (n2) |

La mutation que le cahier nomme pour E3 (partie 3 § 6.1, « `marquesDepuisPioche` remis à 0 au changement de lieu ») vise
le compte de J3-43, que la logique n'écrit pas encore (lot-e3.md § 3 ; `grep -rn marquesDepuisPioche src` ne le trouve
que dans campagne.js et grandeurs-affichees.js). Je l'ai appliquée là où le compte vit aujourd'hui, dans `porterActeII`
de campagne.js (`p.marquesDepuisPioche = 0` à chaque lieu). Elle est **prise**, 2 sur 14 : J3-63 (3) et J3-63 (7). La forme
entière de cette mutation (le compte de la logique remis à 0) reste à appliquer au lot qui fera J3-43.

## 4. Suite complète, vérificateur, CI

- **`nice -n 19 npm test`** dans `/tmp/contre-e3`, à 9fdca23 : `# tests 2330`, `# pass 2324`, `# fail 6`, en 1 448 s murales (sous charge, deux processus lourds par moments). Les six essais en échec sont ceux de la dette nommée : 453 et 454 (les coupes de tronc), 573 (l'exploration clairsemée), 575 et 576 (les famines du tiers lointain), 2163 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun intermittent R2. C'est le compte du rapport (2 330, 2 324, 6).
- **`nice -n 19 npm run verifier`** : code 0, `vérification : 227 fichiers, syntaxe correcte`.
- **CI de 9fdca23**, relue par `gh api repos/drake-calahan/plasmode/actions/runs?head_sha=9fdca23…`. Le run 49483800335
  (push sur j3, « Vérification ») a un job, 152333526484. Son journal (`actions/jobs/152333526484/logs`, 14 526 lignes)
  donne `vérification : 227 fichiers, syntaxe correcte`, puis `# tests 2330`, `# pass 2324`, `# fail 6`. Les six essais
  en échec sont 453, 454, 573, 575, 576 et 2163, les mêmes que la dette. La conclusion `failure` du run vient de ces six
  essais. Le run 49483807828 (pull_request) était encore en cours quand je l'ai relevé ; je ne l'ai pas lu.
- **Budget** : la ligne E3 de budget.md dit « aucun run, aucune poussée » vers essais/** et batteries/**. La liste des
  runs de 9fdca23 ne montre que les deux runs « Vérification » de j3 ci-dessus.

## 5. Défauts

Aucun bloquant, aucun majeur.

- **n1 (mineur, relevé)** : lot-e3.md § 1.2 et § 5.1, et la ligne E3-1 de taches.md (« essai fcc838c, vu en échec »),
  disent que l'essai de la page échoue à fcc838c, « sans le code ». À fcc838c, il passe (7 sur 7, § 1). L'échec cité
  (`rang 8 dans le bloc (0 à 4)`) ne vient qu'avec le campagne.js de 10889f0 posé sans page.js. L'essai garde quand même
  le changement de page.js : S1 le fait échouer. **Attendu** : corriger le relevé (« vu en échec avec campagne.js de la
  version 2 seul ») dans lot-e3.md et taches.md, sans toucher l'essai.
- **n2 (mineur, essai manquant)** : aucun essai ne fait traverser le bloc à la greffe 7, ni dans une case ni en attente.
  X1 (`>` devient `>=` dans `lireV2`) refuse donc la greffe 7 sans qu'un essai échoue. La greffe 7 (Canalisation) est
  réservée au J5 (greffes.js, l. 17). Aucun lieu de l'acte II ne l'offre aujourd'hui. **Attendu** : un essai
  d'aller-retour avec les greffes [7, 7] et une greffe 7 en attente, vu échouer sous X1.
- **n3 (mineur, registre)** : la ligne E3-1 de taches.md écrit « 120 (f) vouerSite refuse « notion fermée » … après
  « site pas mûr » (Choix) ». Depuis a97749a, le contrôle vient aussi après « invalide » (vouer.js, l. 36 et 41 ;
  lot-e3.md § 1.6 le dit juste). **Attendu** : la ligne mise d'accord avec le code.
- **n4 (mineur, doc)** : dans trame-format.js (l. 192 à 196), le commentaire `/** (lot E3, décision 106 c) Premier bit
  des greffes… */` et `SO_GREFFES` sont insérés entre le commentaire de l'état du champ 23 (« bit 0 vivant, 1 épargnée… »)
  et `SO_VIVANT`. Ce commentaire se rattache donc à `SO_GREFFES`, et `SO_VIVANT` perd le sien. **Attendu** : `SO_GREFFES`
  et son commentaire placés au-dessus du commentaire de l'état.

## 6. Au directeur (rien n'est tranché ici)

- **L'arrêt du lot.** Le § 7 (P3 § 6.1) donne à E3 « faits 18 à 23, ambitions, pioches toutes les 6 marques », avec les
  critères J3-43, J3-57 (a) et J3-59 (a). La décision 137 lui ajoute 97 (d), 106 (c) et 136. Le lot ne fait que les
  ajouts, plus 120 (f). Il s'arrête avant J3-43 et 120 (g), et le dit (lot-e3.md § 4). J'ai vérifié ce qui fonde
  l'arrêt :
  - `politique-dedale.js` ne joue que `PI_OUVERTE` ;
  - `regle.js` ouvre la pioche à `lieuGagne` ;
  - aucun écrivain de `marquesDepuisPioche` n'existe dans `src/logique`.
  Les questions (a) à (d) du § 6 point 4 ne sont pas tranchées par la fiche de J3-43 (cahier, l. 2535 à 2549), qui ne
  dit ni où vit le compte, ni ce que devient une pioche due au changement de lieu, ni comment jouent les automates.
- **fusionFaite au bit 7 de l'octet 78** : Choix à confirmer.
- **120 (f), code du refus** : la décision écrit « refus 29 », mais 29 est `greffeExclue`. Le lot rend « notion fermée »
  (1), après « invalide ». Il faut confirmer, ou fixer un code neuf (errata de trame).
- **La mutation nommée E3** (compte de pioche remis à 0) n'a de sens entier qu'avec J3-43. Elle devra être appliquée par
  la contre-épreuve du lot qui le fera.

## 7. Ce que je n'ai pas fait

- Aucune mesure de temps qui vaille verdict : toutes sont sous charge.
- Le run de CI 49483807828 (pull_request), encore en cours à mon relevé, n'est pas lu.
- Rien n'est modifié dans le code ni dans les essais. Seuls ce rapport et la ligne de contre-épreuve de taches.md sont
  commis.
