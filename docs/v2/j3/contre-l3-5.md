# Contre-épreuve du lot L3, tâche 5 (J3, décision 145 a à e)

Agent des contre-épreuves, qui n'a écrit aucun commit du lot L3. Copie propre : `git worktree add --detach
/tmp/contre-l3-5 94d0b82` (la tête de la tâche, rapport `docs/v2/j3/lot-l3-5.md`). Trois copies jetables à côté :
`/tmp/contre-l3-5-hist` (ordre essai puis code, commit par commit), `/tmp/contre-l3-5-mut` (mutations), et
`/tmp/contre-l3-5-b2`, `/tmp/contre-l3-5-c2` (une seule constante changée, comme l'auteur). Base : 239f5c9 ; tâche :
935b4fc à 94d0b82 (22 commits). Toutes les durées sont **sous charge** (4 cœurs partagés avec la file du J4, `nice -n
19`, deux processus lourds au plus) ; aucune mesure de coût.

**Verdict : tenu.** Chaque critère porté est reproduit, dont le critère négatif : aucune variante ne tient J3-64. Les
110 parties des relevés que j'ai rejouées rendent les mêmes empreintes finales que les relevés versés. Aucun défaut
bloquant ni majeur. Quatre mineurs restent (m1 à m4). Les points D1 à D8 de l'auteur sont confirmés et restent au
directeur.

## 1. Ordre essai puis code

`git log --name-only 239f5c9..94d0b82` : les commits d'essais (935b4fc, 307ea15, aab47db, 7950437, 782b859, d259782,
5e89c1d, fd67792) ne touchent que `tests/` ; chacun précède le commit de code ou d'outil qui le fait passer. df0476e
(code de 145 c) touche aussi `tests/co-extraction.test.mjs`, mais seulement l'en-tête en commentaire (la lecture de
« premier preneur ») ; aucune assertion ne change. Chaque message finit par les deux lignes d'attribution exigées.

Rejoué dans `/tmp/contre-l3-5-hist`, commit par commit :

| Essai | Au commit d'essai | Au commit de code |
|---|---|---|
| morsure, 145 (a), 2 essais | 935b4fc : 2 échecs (TypeError ; AssertionError) | a8cc5d3 : 0 |
| verif-carmin (7), graine 26 | 935b4fc : échec, « Cannot set properties of undefined (setting 'etat') » | passe dans la suite à 94d0b82 |
| J3-60 (1) et (8) ; verif-carmin (8) | 307ea15 : 1 échec chacun (verif-carmin (8) : attendu 4, lu 3) | 22168af : 0 |
| lieux-acte2, 145 (b), 3 à 6 jetons | 7950437 : 1 échec | 22168af : 0 |
| co-extraction (1) à (5) | 782b859 : 3 échecs sur 5 ((1), (2), (3)) | df0476e : 0 |
| verif-carmin (9), graine 3 | 782b859 : échec, « tic 5520 : joueur 4.000000000000005, Carmin 0.7109043369409607 » | passe dans la suite à 94d0b82 |
| politique-carmin (11) et (12) | 5e89c1d : 2 échecs | 110743c : 0 |
| verif-carmin (10) | fd67792 : 1 échec | 3d693c7 : 0 |

Les fumées des deux sondes neuves (aab47db, d259782) échouent par module absent : `tools/sondes/raids-carmin-l35.mjs` et
`delie-carmin-l35.mjs` n'existent pas avant 7bce56d et 1af6e48.

## 2. Suite complète, vérificateur, CI

- `nice -n 19 npm test -- --test-concurrency=2` dans la copie propre (94d0b82) : **2 608 essais, 2 602 passent, 6
  échouent**, 1 461 s sous charge. Les six sont ceux de la dette nommée : 538 et 539 (coupe de tronc contournée, vraie
  boucle), 666 (exploration clairsemée), 668 et 669 (famines du tiers lointain), 2393 (« trésor : à deux nutriments …
  base de non-régression prise à 05807ab »). Aucun intermittent R2 : les essais « aucun compilateur » passent.
- `nice -n 19 npm run verifier` : code 0 (« documents : 6 actes, un épilogue, 23 lieux », « recalages : 1 lieu livré,
  0 clé changée, toutes inscrites », « vérification : 231 fichiers, syntaxe correcte »).
- `node tools/verif-j3.mjs --registre` : ok, 114 critères (passe 22, a faire 54, en cours 37, echoue 1).
- `node tools/verif-carmin.mjs --verdict docs/v2/j3/verif-carmin-l3-5.jsonl` : `passe: false` ; livraison n 10,
  victoires 0, sEtoile 54,42, partCiterne 0,244, raids 0 ; variantes c1, b1, b1SansCiterne, c1b1 : 0 victoire chacune.
- CI : le run 50595836112 (« Vérification », tête 94d0b82, branche j3), job 156119559559, lu par `gh api
  repos/drake-calahan/plasmode/actions/jobs/156119559559/logs` : « # tests 2608 », « # pass 2602 », « # fail 6 », les
  mêmes six (538, 539, 666, 668, 669, 2393). Le run est en échec à cause de la dette, comme les runs d'avant.

## 3. Critères rejoués

### 3.1 (a) Remplacer sur l'épingle d'une Morsure

Tenu. Les deux essais de morsure et verif-carmin (7) passent à 94d0b82. Graine 26 du complet, rejouée
(`nice -n 19 node tools/verif-carmin.mjs --variante complet --graines 26-26 --sortie …`) : perdue, stockInsuffisant au
tic 7 200, sans plantage. **Valeurs** (voir m2) : à 94d0b82, 43,46 P, 88 cellules, empreinte 1 434 632 028, un raid ;
à a8cc5d3, 41,13 P, 111 cellules, empreinte 141 046 442, deux raids, les valeurs que publie l'auteur.

### 3.2 (b) Carmin à 4 jetons

Tenu. `carmin.json` : `rivales[0].jetons` 4 ; `raid.jetons` 3 et `raids.desRonde` 3 inchangés (verif-carmin (8)) ; la
ligne « 145 b (directeur) » est au registre des recalages. Sonde rejouée :
- avant, à 7950437 (3 jetons, (a) faite) : 3 600 décisions, 3 573 échouent sur les jetons (0,9925), raisons { jetons
  3 573, candidat 21, aucunPontIsole 6 }, 0 raid, 0 partie ; le JSON est identique, octet pour octet après
  normalisation, à `raids-carmin-l3-5-avant.json` ;
- après, à 94d0b82 : 3 600, 3 522 (0,97833), { jetons 3 522, candidat 70, aucunPontIsole 4, coteOuEpingle 4 }, 0 raid,
  0 partie. Mêmes comptes que `raids-carmin-l3-5-apres.json`, mesuré à 22168af, avant (c) ; seul le stock de la graine 3
  diffère (80,41 P alors, 79,54 P à la tête).

Utilité du raid (`tools/sondes/carmin-l33.mjs --graine=<g> --variante=complet --json`), rejouée aux graines 2 et 7 :
17 et 6 candidats, aucun choisi, `meilleur` 0. La sonde ne garde que 5 écarts par partie. Sur ces écarts, l'utilité du
raid vaut au plus −68,4 (graine 2) et −58,6 (graine 7). La médiane du meilleur candidat vaut 47,2 et 48,1. Graine 7 : le
−58,6 de l'auteur est reproduit. Graine 2 : son −62,7 vient de son script de travail, non versé, sur les 17
vérifications ; je ne l'ai pas reproduit à l'identique, mais rien ne le contredit (toutes les utilités du raid relues
sont négatives).

Décisions du Scripté à la graine 1 (`jouerScripte('carmin', { graine: 1, duree: 7220 })`, script à moi) : 38 à 307ea15,
24 à 22168af, 24 à 94d0b82. La refonte J3-90 (seuil 30 → 20) suit donc une mesure exacte.

### 3.3 (c) Co-extraction

Tenu. `tests/co-extraction.test.mjs` (5 sur 5) et verif-carmin (9) passent. Le code lit les preneurs au début du
transport du tic, pour tous les organismes avant d'en servir aucun (`debuterRetenue`), et range par numéro
d'organisme. Le premier garde la permise de son cran ; le suivant reçoit min(permise, r·K/240 par tic − permises des
crans d'avant), au moins 0. modele.md § 3.16 le dit. Aucune allocation neuve dans le tic : les essais d'allocation de
la suite passent. La lecture de « premier preneur » et de « permise » est celle de l'auteur ; elle reste au directeur
(D2).

### 3.4 (d) Corps délié

Tenu. `nice -n 19 node tools/sondes/delie-carmin-l35.mjs --graine=8 --json`, puis `--graine=10` :
- graine 8 : délié au tic 5 899, 104 cellules. Branche : C1 13, Citerne 10, 41,62 P. Corps du cœur : C2 13, 36,63 P.
  Pont perdu en (54, 50), sans gisement. Aucune commande du joueur dans la fenêtre. Second délié au tic 6 789 (64
  cellules).
- graine 10 : délié au tic 5 719, 112 cellules. Branche : C1 13, Citerne 8, 40,92 P. Cœur : C2 13, 36,74 P. Même pont
  (54, 50). Aucune commande.

Mêmes valeurs que `delie-carmin-l3-5.json`. Les deux étapes que nomme la décision manquent : `deplacerCoeur` est absent
des notions de `carmin.json`, et la cause relevée est une règle. Le renvoi au directeur (D4) suit la lettre de 145 (d).
Les sommes sont interverties dans le rapport (m3).

### 3.5 (e) Variantes

Tenu, le critère négatif compris. Rejouées, graines 1 à 10, avec `nice -n 19 node tools/verif-carmin.mjs --variante <v>
--graines 1-10 --sortie <f>`, puis chaque ligne comparée au relevé versé (graine, stock, empreinte finale) :

| Variante | Où | Empreintes égales | Victoires | Meilleur stock |
|---|---|---|---|---|
| complet | copie propre | 10 sur 10 | 0 | 79,54 |
| sansCiterne | copie propre | 10 sur 10 | 0 | 73,61 (1,1 × = 80,97) |
| c1 | copie propre | 10 sur 10 | 0 | 82,81 |
| b1 | copie propre | 10 sur 10 | 0 | 60,54 |
| b1SansCiterne | copie propre | 10 sur 10 | 0 | 41,39 |
| c1b1 | copie propre | 10 sur 10 | 0 | 56,75 |
| b2, complet | copie b2 (`CRANS_POULS = [2, 5, Infinity]`) | 10 sur 10 | 0 | 97,87 |
| b2, sansCiterne | copie b2 | 10 sur 10 | 0 | 91,83 (1,1 × = 101,01) |
| c1 + b2 | copie b2, `--variante c1` | 10 sur 10 | 0 | 99,45 (graine 2) |
| c2, complet | copie c2 (`FACTEUR_C_CITERNE = 6`) | 10 sur 10 | 0 | 85,66 |

Aucune partie ne gagne, aucun raid. Le levier a ne peut pas sauver la règle de choix : `QUANTITE_MIN` vaut 90 (l. 106 de
verif-carmin.mjs), et les graines 4, 5 et 6 finissent sous 17,5 P dans toutes les variantes. b2 et c2 sont bien des
constantes de code (`src/logique/retenue.js` l. 38, `src/logique/organes/organes.js` l. 34) ; rien n'en est versé au
dépôt (`git diff 239f5c9 94d0b82` ne les touche pas). Graines 4 à 6 du complet, lues au relevé : stock culminant à
36,8, 42,1 et 35,5 P ; 103, 40 et 40 cellules ; 131, 100 et 39 Appels. Les chiffres de l'auteur sont exacts.

### 3.6 Refontes

- J3-90 (donnees-lus) : forme d'avant citée (« vrai.size >= 30 », « [98, 659, 6479] », ancien titre). Le seuil baisse
  à 20 sur une mesure que je reproduis (24 décisions).
- Fumée « 3 jetons libres » de carmin-l33 (graine 10 → 3) : forme et comptes d'avant cités. Les mutations S5, S7, S8 et
  S9 de mutations-l33 restent prises par elle (`node tools/sondes/mutations-l33.mjs /tmp/contre-l3-5-mut
  --seules=S5,S7,S8,S9`, 1 échec sur 4 chacune).
- Fumée « automate avant la pioche » (aléatoire 15 → naïf 9) : forme d'avant citée. S6 reste prise (1 sur 4). J'ai
  vérifié la prémisse : à 94d0b82, l'aléatoire graine 15 ne prend pas de pioche (commandes { appeler 44, remplacer 29
  }), le naïf graine 9 en prend une.
- Motif P5 de mutations-l32 : forme d'avant citée ; P5 prise (`--seules=P5` : politique-carmin (5) et (11) échouent).

Aucun essai n'est sauté, retiré ni renommé sans citation. Aucune donnée de lieu ne change hors de `rivales[0].jetons`
(décision 145 b, inscrite au registre). Aucune lecture de l'état logique par l'écran : `politique-carmin.js` ne lit que
la trame (champs 3, 7, 36 et 37). Le champ 36 n'est écrit que pour les cellules du joueur (`trame.js`, `ecrireJ3`).

## 4. Mutations

Dans `/tmp/contre-l3-5-mut`, une à la fois, le fichier rendu après chaque essai (`git status` vide à la fin) :

| Mutation | Genre | Essais | Résultat |
|---|---|---|---|
| X1 : borne + permises d'avant (`reste = r·K/240 + deja`) | signe | co-extraction | prise, 3 échecs sur 5 |
| X2 : rang par numéro décroissant (Carmin d'abord) | ordre | co-extraction | prise, 2 sur 5 |
| X3 : cause de la Morsure non remise à 0 dans `remplacerEpingle` | oubli d'état | morsure | prise, 2 sur 6 |
| X4 : `debuterRetenue` jamais appelée | oubli d'état | co-extraction | prise, 3 sur 5 |
| X5 : preneurs relevés après le service des organismes | ordre | co-extraction | prise, 1 sur 5 ((3)) |
| X6 : b1, la cellule de Carmin ignorée dans le disque | nommée en (12) | politique-carmin (11), (12) | prise, (12) |
| X7 : c1, une troisième Citerne permise (`vivantes >= 3`) | nommée en (11) | politique-carmin (11), (12) | **survit** (m1) |
| X8 : c1, seuil lu ≤ (part ≤ 0,40) | nommée en (11) | politique-carmin (11), (12) | prise, (11) |
| X9 : chargeur sans borne haute (7 jetons admis) | oubli | lieux-acte2, 145 (b) | prise |
| X10 : remplacer sur une Morsure sans garder la cible | oubli | morsure | prise, 2 sur 6 |
| P5 (mutations-l32) ; S5 à S9 (mutations-l33) | refontes | sondes de l'auteur | prises, 5 sur 5 |

X7 survit parce que l'assertion « deux Citernes vivent : jamais une troisième » tourne au tic 1 259, sur un site loin
de toute colonie. Sans l'option de la seconde, la condition d'heure et de distance (`!pres && tic < TIC_CITERNE`) écarte
déjà le site ; l'essai ne voit donc pas le compte. J'ai joué la même assertion au tic 3 119 (fin de pouls, après
TIC_CITERNE) dans une copie : elle passe sur le code et **échoue sous X7**.

## 5. Défauts

Aucun bloquant, aucun majeur.

- **m1 (mineur), tests/politique-carmin.test.mjs, essai (11).** La mutation « une troisième Citerne vouée », nommée
  dans l'en-tête de l'essai, survit (X7). Attendu : l'assertion « jamais une troisième » jouée au tic 3 119 (ou avec le
  site près d'une colonie), où elle prend X7.
- **m2 (mineur), lot-l3-5.md § 1.2 et § 5, et la mesure « graine 26 » du rapport.** Les valeurs 41,13 P, 111 cellules,
  empreinte 141 046 442 et deux raids sont celles de a8cc5d3, avant (b) et (c). La table ne le dit pas, et sa commande
  (verif-carmin (7)) n'imprime aucune de ces valeurs. À la tête 94d0b82 : 43,46 P, 88 cellules, empreinte 1 434 632
  028, un raid. Le critère (la partie va jusqu'au tic 7 200) tient dans les deux cas. Attendu : nommer le commit de la
  mesure, ou republier la valeur de la tête.
- **m3 (mineur), lot-l3-5.md § 1.5 et D4.** « La somme des deux corps vaut ≈ 77,7 P (g8) et 78,2 P (g10) » : les
  graines sont interverties. Au délié, la graine 8 vaut 41,62 + 36,63 = 78,25 P, et la graine 10 vaut 40,92 + 36,74 =
  77,66 P. La conclusion (sous 100) ne change pas.
- **m4 (mineur), src/logique/lieux/charger.js.** La décision 145 (b) donne 4 jetons à Carmin. Le chargeur admet
  désormais de 3 à `JETONS_MAX` (6) jetons pour **toute** rivale de l'acte II, plus que ce que la décision demande. Ce
  n'est pas une donnée de lieu, et aucun lieu n'en use. Attendu : le directeur confirme la borne, ou le chargeur se
  borne à la valeur décidée.

## 6. Au directeur

D1 à D8 de lot-l3-5.md § 6 sont confirmés par les mesures rejouées ci-dessus. En particulier :
- D7 : J3-64 manque dans toutes les variantes (0 sur 10, empreintes égales) ; la suite 21 s'arrête au point (e).
- D6 : b2 casse la nécessité de J3-71 (91,83 × 1,1 = 101,01).

Sur D1 : avec 4 jetons, une partie à la graine 26 annonce un raid (tic 3 992), mais aucune sur les graines 1 à 10.
J'ajoute m4 aux points à trancher (la borne du chargeur).

## 7. Copies

Retirées à la fin par `git worktree remove --force` : `/tmp/contre-l3-5`, `/tmp/contre-l3-5-hist`,
`/tmp/contre-l3-5-mut`, `/tmp/contre-l3-5-b2`, `/tmp/contre-l3-5-c2`.
