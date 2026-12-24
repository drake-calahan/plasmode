# Contre-épreuve de la tâche S1-2a2, Relier deux bras et Déplacer le cœur à l'acte I (décision 158 b, d et e ; 159 c)

Agent des contre-épreuves, qui n'a écrit aucun commit de S1-2a2. Tête éprouvée : `j3` = 123beef6, base 01445336. Copie propre :
`/tmp/contre-s1-2a2` ; mutations, historique et banc dans des copies jetables. Tout est joué **sous charge** (4 cœurs partagés, `nice -n 19`) ou
à l'atelier de GitHub. La suite complète est lue aux journaux de la CI, comme demandé ; je ne l'ai pas rejouée.

**Verdict : renvoyé.** Deux points empêchent « tenu » :

- **D1, un défaut du code, neuf** : une partie reprise pendant qu'un Relier se pousse n'est plus la partie d'avant. Il vient de la dernière
  correction (2068d6b1), l'auteur ne l'a pas vu, et son essai de sauvegarde passe à côté.
- **D2, deux mesures manquées** : l'utilité au Détour et la tenue de la boucle. L'auteur les déclare ; aucune décision ne les tranche encore (cahier du
  J3 lu jusqu'à 163).

Hors de là, la règle de Relier tient, l'aperçu dit toujours ce que fait la commande, et presque tous les relevés se reproduisent ligne à ligne.

## 1. Les critères, rejoués

« Identique » : mes relevés (run Essais 51639248259, branche `essais/contre-s1-2a2`) et `docs/v2/s1/releves/s2a2-*` comparés ligne à ligne, durées
ôtées, 0 différence.

| Point | Constat | Verdict |
|---|---|---|
| Relier, sa règle | `relier-s1` 19 sur 19, `alloc-s1` 7, `scriptes` 38 ; parties aux ordres tirés au sort, 125 Relier posés : aucune fin sans événement, jetons et champ 50 justes, boucles vraies | tenu |
| L'aperçu dit ce que fera la commande | mon tirage, en jeu : 7 200 paires, quatre lieux, graines 1, 2 et 5, morceaux déliés compris : **0 désaccord** ; 394 acceptées | tenu |
| L'état d'un Relier se garde (sauvegarde, jumelle) | l'essai passe, mais compare tous les 50 tics ; comparée à chaque tic, la partie reprise s'écarte 10 fois sur 13 | **non reproduit, D1** |
| Où il s'ouvre (158 b) | Le détour, Premier contact, La lampe, Le dédale ; ni l'Éveil ni Carmin | tenu |
| Borne de 20 cellules | ouverts : 306 cas sur 400, 98 sur 100, 127 sur 142, 195 sur 248 ; toute la règle : 61, 50, 59 et 3 ; identique | tenu |
| Tenue à 90 s, règle nue et variante 1 (≥ 80 %) | 5 sur 33 (15,2 %) et 14 sur 26 (53,8 %) ; identique | **non reproduit (seuil), D2** |
| Tenue, variante 2 (≥ 80 %) | **19 sur 28 (67,9 %)**, pour 18 sur 28 (64,3 %) au rapport ; cause trouvée (m1) | **non reproduit (seuil et valeur), D2** |
| Utilité au Détour (coupure − 25 %, dépense en hausse) | avec la parade 5 → 10 tics, 2 178,5 → 2 175,5 S ; sans elle 408 → 389 (− 4,7 %), 1 570 → 1 552 | **non reproduit (seuil), D2** |
| Utilité, victoires | aucune perdue sous la règle | tenu |
| Utilité, refus à 1 fois au lieu de 2 | sans la parade 408 → 95, dépense 1 570 → 1 675, aucune victoire perdue | reproduit |
| S1-20, Relier au Détour (> 5 %) | 0 % : la victoire y est datée par la donnée | **non reproduit (seuil), D2** |
| S1-18, gestes par ordre | aucun geste de Relier avant S1-2c2 | non vérifiable |
| Déplacer le cœur à Premier contact et à La lampe (158 e) | `deplacer-acte1` 5 sur 5 ; vraie page, graine 1 : le bouton est à la feuille du cœur aux deux lieux, absent au Détour ; à Premier contact, refus hors du corps, « 4 pas · coût 8 S », ordre au journal, aucune erreur de page | tenu, avec m2 |
| Marche de faim rejugée par 155 (c) | sans elle, le Scripté perd la graine 2 ; identique (40 lignes) | tenu |
| Cœur pressé par Azur (159 c) | identique (261 lignes) ; mots retirés | tenu |
| J2-38 | 10 sur 10 au Détour, à Premier contact et à La lampe ; identique | tenu |
| 162-1, plans de Premier contact | attendre 1, vivres 19, trancher 13, assaut 11 sur 20 ; identique | tenu |
| S1-17 et J3-68, Le dédale | 10 sur 10 ; identique | tenu |
| Campagnes 1 à 10 | mêmes issues à la base et à la tête, la 1 et la 5 perdues des deux côtés ; identique | tenu |
| S1-13, allocation | 0 octet ; le premier Relier tardif désoptimise une fois, au tic de la pose | tenu |
| `npm run verifier`, `verif-j3` | code 0 (247 fichiers) ; 26 sur 26 | tenu |

## 2. Essais avant le code

Rejoués commit par commit. Aucun commit d'essais ne touche `src/`. Les 33 messages portent les deux lignes de fin.

| Essais | Échecs aux essais |
|---|---|
| f3232e06 | 1 (`sondes-s1`) |
| c534adee | 16 sur 16 (`relier-s1`), et une refonte rouge dans chacun de sept fichiers |
| f3e3e778 | 1 (`alloc-s1`), 2 (`route-s1`), 1 (`trame-j2`) |
| 617bec9c | 5 sur 5 (`deplacer-acte1`), 1 dans `commandes`, `donnees-lieux` et `scriptes` |
| 6f645682, 5689e8e7, de2a7950 | 1 chacun (`boutons-u1d`, `ressenti-s1`, `scriptes`) |
| 318a2298 | 4 sur 4 (`sondes-s1`) |
| 27849ab0, 4ffe2dda, 599c03b8 | 1 chacun (`sondes-s1`) |

5a24ead0 est né vert et le dit. 5388a72c, un commit de sonde, retouche l'essai de f3232e06 : la scène laissait un passage, l'essai en sort plus
exigeant. Diff lu : les essais refondus citent leur forme d'avant, aucun n'est affaibli ; l'écran ne lit que la trame ; chaque donnée de lieu changée est
dans 158 (b, d, e) et dans `recalages.md`.

## 3. Mutations

Celles de l'auteur : `mutations-s2a2.mjs`, **67 sur 67 prises**. Le cahier n'en nomme aucune pour ces critères. Les miennes, 16 :

| Mutation | Sort |
|---|---|
| X1 à X3 (signe : la note d'une tête, le détour, le progrès), X4 et X5 (ordre des refus), X7 à X10 (oublis d'état : second bout, têtes au relevé, têtes sous « max », chemin refait), X14 à X16 (Scripté, départage d'un bout) | prises, 12 |
| X6 (ordre) : « détachées » dit avant « pas deux bras » | **survit** (m3) |
| X11 : une boucle fermée par le corps dite tombée | **survit** (m3) |
| X12 : une boucle dite fermée quand un bout est mort | **survit** (m3) |
| X13 : un bout mort repris sur sa propre pousse | **survit** (m3) |

Le défaut D1 est lui-même un oubli d'état qu'aucun essai ne prend.

## 4. Suite complète

Lue par `gh api`, job 159614827051 du run 51638431554, à 123beef6 : 3 195 essais, 3 188 passent, **7 échouent**, aucun sauté. Six sont la dette
nommée. Le septième, « J2-43 b : le tic seul tient son budget d'allocation », est de la famille des intermittents d'allocation ; rejoué seul, deux
fois sur deux il passe. Les quatre runs du rapport sont conformes, dont la base (3 161 essais, les six de la dette).

## 5. Défauts

**D1, majeur : une partie reprise pendant un Relier n'est plus la même.** Depuis 2068d6b1, l'étape des jetons ne refait les têtes que si
`travail.posesRelier` compte un Relier (`intention.js`, `etapeJetons`). Ce compte n'est ni sauvegardé, ni refait par `apresRestauration` et
`apresCopie`. Il vaut 0 après une reprise : les têtes n'avancent plus jusqu'au relevé de la seconde.
- *Mesuré*, Le détour, graine 3, tic 2 401, un Relier de 8 cellules de (67, 65) à (72, 51), une sauvegarde tous les 3 tics : **10 reprises sur 13
  s'écartent** de la partie d'origine (sauvée au tic 2 402, écart au 2 410), et 7 en diffèrent encore 100 tics plus tard. À bf757f86, avant la
  correction : 0 sur 13.
- *La jumelle aussi*, qui sert aux aperçus : 10 copies sur 13.
- *Parties aux ordres tirés au sort* : 50 reprises sur 61 au Détour, 216 sur 263 à Premier contact. Avec le compte recopié à la main, sur moins de
  graines : 0 sur 19 et 0 sur 37.
- *Pour le joueur* : [Continuer] reprend une sauvegarde et rejoue les commandes données depuis (`principal.js`). Il peut retrouver une autre partie que la
  sienne. `architecture.md` promet « à l'identique, au bit près ».
- *Pourquoi l'essai passe* : « l'état d'un Relier se garde » compare tous les 50 tics. En comparant chaque tic, il échoue au premier.

Reproduire : dans cet essai de `tests/relier-s1.test.mjs`, remplacer `if (t % 50 === 49)` par `if (t < 60 || t % 50 === 49)` ; il échoue (« sauvegarde, 0 »).
Attendu : le compte refait après une restauration et après une copie, l'essai à chaque tic, et la mutation « le compte n'est pas refait ». J'ai essayé ce
remède dans une copie jetable : l'essai passe, 0 écart sur 13 reprises et sur 13 copies.

**D2, majeur : l'utilité et la tenue sont manquées, et rien ne les tranche.** L'auteur le dit et propose. Pour la tenue, 158 (d) prévoit ce cas (« aucune : au
directeur ») ; pour l'utilité et S1-20 au Détour, le cahier ne prévoit rien.
Reproduire : `node tools/sondes/relier-s1.mjs --tenue --variante <0, 1 ou 2> --graines 1-10`, puis `--utilite --bras sans,regle --graines 1-20`, avec et sans
`--sans-parade`.
Attendu : une décision. Sa proposition, le refus « de près » à 1 fois au lieu de 2, est appuyée par mes mesures pour l'utilité sans parade (408 → 95), non
avec la parade, où la dépense baisse. Elle n'aide pas la tenue : 31 %, 40 % et 48 % selon la variante.

**m1, mineur : les chiffres des variantes 2 et 4 au Détour sont ceux du code d'avant la correction.** Le rapport n'a refait que Premier contact.

| Mesure | Rapport | Rejoué à 123beef6 |
|---|---|---|
| Tenue, variante 2 | 18 sur 28 (64,3 %) | 19 sur 28 (67,9 %) |
| La même, refus à 1 fois | 25 sur 58 (43,1 %) | 28 sur 58 (48,3 %) |
| La même, sans refus | 46 sur 61 (75,4 %) | 47 sur 61 (77,0 %) |
| Tenue, variante 4 | 18 sur 28 | 17 sur 27 |
| Utilité, variante 2, avec la parade | 5 → 3,5 | 5 → 1 |

La cause est celle de D1 : la sonde remet l'épingle à la main (`garderOrdre`) sans toucher au compte. Avec le compte tenu, aux graines 3 et 4, les lignes de
l'auteur reviennent telles quelles. Aucun verdict ne change. Attendu : D1 corrigé, la sonde aussi, puis ces relevés refaits.

**m2, mineur, au directeur avant S1-2c2 : l'ordre donné à un cœur affamé le fige.** À trésor vide, l'ordre est accepté, attend 2 S, et arrête la marche de faim,
qui est gratuite. Premier contact, trois Appels au tic 1, un ordre de quelques pas vers l'est au tic 321, graines 1 à 5, 3 000 tics :

| Graine | Pas du cœur, sans ordre | Avec l'ordre | Faim à la fin, sans → avec |
|---|---|---|---|
| 1 | 9 | 7 | 0 → 0 |
| 2 | 15 | 15 | 50 → 50 |
| 3 | 18 | 3 | 0 → 50 |
| 4 | 14 | 2 | 50 → 50 |
| 5 | 19 | 3 | 0 → 50 |

Vu aussi sur la vraie page : 40 s après [Confirmer], le cœur n'a pas bougé. C'est la règle de J3-83, inchangée comme demandé, et le rapport le dit pour le
Scripté (§ 1), pas pour un joueur. La ligne prévue par 158 (e), « Ton cœur a faim ici : déplace-le », enverrait le joueur droit dans ce piège.
Proposition : ne pas l'écrire tant que le point 3 du § 7 de l'auteur n'est pas tranché. Son choix, le pas gratuit pour un cœur affamé, le ferme.

**m3, mineur : quatre gardes sans essai** (X6, X11, X12, X13). Vérifié sur de petites scènes : X11 et X12 échangent `relie` et `relierTombe` ; X13 repart de la
pousse isolée, en (40, 22), au lieu du bras, en (38, 20) ; X6 change la cause 1 en 5. Le code est juste. Attendu : un essai pour chacune.

**m4, mineur : dix commits du lot sont « hors tâche » au registre** (`node tools/verif-j3.mjs --taches`) : f3232e06 et 5388a72c, d'avant le premier commit
d'essais inscrit ; de2a7950, 2068d6b1, 74a3cdfe, 4ffe2dda, 1673fbe1, a7204886, 599c03b8 et d093720b, d'après 4b399ccd, inscrit pour dernier. Le même point avait été relevé
à S1-2a1 (m5).

**m5, mineur, lu dans le code : une Poussée vers un Relier ne vise que son premier bout.** `facteurPoussee` (`poussee.js`) mesure la distance d'une pointe à
(x, y). S'il y a une autre épingle plus près du second bout, les pointes de ce côté ne sont pas accélérées. Ni le cahier ni les écarts du rapport ne le disent.
Attendu : une ligne au rapport, ou les deux têtes prises en compte.

## 6. Non vérifié

- Un cœur qui arrive au bout de son ordre sur la vraie page, comme au § 5 du rapport : dans ma partie le trésor était vide. Le trajet est vu sous Node.
- Les relevés d'utilité de la variante 2 avec le compte corrigé : la cause est prouvée sur la tenue, déduite pour l'utilité.
- Les onze mutations des huit autres outils, dont les motifs ont été remis à jour.
- Le coût d'un aperçu, que l'auteur dit non mesuré.
