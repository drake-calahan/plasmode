# Contre-épreuve du lot L3, tâche 6 (J3, décisions 145 f et g, 146)

Agent des contre-épreuves, qui n'a écrit aucun commit du lot L3. Copie propre : `git worktree add --detach
/tmp/contre-l3-6 7d39d1a` (la tête de la tâche, rapport `docs/v2/j3/lot-l3-6.md`). Une copie jetable à côté,
`/tmp/contre-l3-6-mut` (ordre essai puis code, mutations). Base : 90a7508 ; tâche : 93754ea, 1ba31db, 7d39d1a. Toutes
les durées sont **sous charge** (4 cœurs partagés avec la file du J4, `nice -n 19`, deux processus lourds au plus) ;
aucune mesure de coût (décision 144 e).

**Verdict : tenu.** Chaque critère porté est reproduit, y compris les critères négatifs : J3-64 et J3-70 manquent,
J3-71 tient à la lettre sans que la nécessité soit montrée. Les 160 parties du relevé, rejouées, rendent les mêmes
lignes que le relevé versé. Les sondes de l'expert (10 graines) et des raids (graines 11 à 30) rendent les mêmes
relevés. Les 14 mutations sont toutes prises. Aucun défaut bloquant ni majeur ; deux mineurs (m1, m2). Carmin n'est pas
livré, et la suite 21 s'arrête bien à L3-6 (décision 146) : les points D1 à D4 de l'auteur sont confirmés et restent
au directeur.

## 1. Ordre essai puis code

`git log -p 90a7508..7d39d1a` :
- 93754ea (08:10:44) ne touche que `tests/verif-carmin.test.mjs`. Le diff n'ajoute que des lignes (70 insertions, 0
  suppression) : aucun essai affaibli.
- 1ba31db (08:11:20) ne touche que `tools/verif-carmin.mjs` (60 lignes ajoutées, une ligne de commentaire réécrite).
- 7d39d1a touche le rapport, les relevés et les registres. Il ne touche ni `src/` (`git diff --stat 36927d0 7d39d1a
  -- src/` est vide), ni `recalages.md`, ni les données d'un lieu.

Chaque message finit par les deux lignes d'attribution exigées.

Rejoué dans `/tmp/contre-l3-6-mut` avec `nice -n 19 node --test --test-name-pattern="verif-carmin \((11|12)\)"
tests/verif-carmin.test.mjs` :
- **à 93754ea** : « not ok 1 - verif-carmin (11) … », « not ok 2 - verif-carmin (12) … », `actual: 'undefined'`,
  `# fail 2` ;
- **à 1ba31db** : avec le motif `(11|12|4|6)`, verif-carmin (4), (4) bis, (6), (11) et (12) passent, `# pass 5`,
  `# fail 0`.

## 2. Suite complète, vérificateur, registres, CI

- `nice -n 19 npm test -- --test-concurrency=2` dans la copie propre (7d39d1a) : **2 610 essais, 2 604 passent, 6
  échouent**, 1 393 s sous charge. Les six sont ceux de la dette nommée :
  - 538 et 539 (coupe de tronc contournée, vraie boucle) ;
  - 666 (exploration clairsemée) ;
  - 668 et 669 (famines du tiers lointain) ;
  - 2393 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »).

  Aucun intermittent R2. verif-carmin (11) et (12) passent (ok 2478 et 2479).
- `nice -n 19 npm run verifier` : code 0. Sortie : « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à
  jour » ; « recalages : 1 lieu livré, 0 clé changée, toutes inscrites » ; « vérification : 231 fichiers, syntaxe
  correcte ».
- `node tools/verif-j3.mjs --registre` : ok, 114 critères (passe 22, a faire 54, en cours 37, echoue 1).
- `node tools/verif-j3.mjs --taches` à 7d39d1a : ok, aucune violation. Attentes : P0-2 (ancienne) et « L3-6 : aucune
  contre-épreuve inscrite ». Cette contre-épreuve lève la seconde.
- CI : le run 50604107354 (« Vérification », tête 7d39d1a, branche j3), job 156145427269. Lu par `gh api
  repos/drake-calahan/plasmode/actions/jobs/156145427269/logs` : « # tests 2610 », « # pass 2604 », « # fail 6 », les
  mêmes six (538, 539, 666, 668, 669, 2393). Le run est en échec à cause de la dette, comme les runs d'avant.

## 3. Le relevé rejoué

Dans la copie propre, deux files à la fois, sous `nice -n 19` :
1. `node tools/verif-carmin.mjs --variante complet --graines 1-30 --essai l3-6 --sortie …`, puis `--variante
   sansCiterne,cueillirSansCiterne --graines 1-20` ;
2. `--variante naif,aleatoire,inerte --graines 11-30`, puis `--variante sansParade,jardinier,pillerPartout --graines
   1-10`.

Les 160 parties rejouées sont égales, une à une, aux 160 lignes de `docs/v2/j3/verif-carmin-l3-6.jsonl`. Sont
comparés : l'empreinte finale, le stock, l'issue, les raids et les événements.

`--verdict` sur mon relevé et sur le relevé versé :
- code 1 dans les deux cas ;
- `tient`, `detail` et chaque champ de `publication` sont égaux en profondeur (seul l'ordre des clés de
  `publication.variantes` diffère, car les fichiers sont concaténés dans un autre ordre) ;
- `--prochain` sur le relevé versé rend « directeur » : « aucune condition de levier du § 3.1 ne tient (S* 54.4 P,
  antibiotique 0 %, C2 prise 0 %, Citerne tardive 10 %) ».

Recompte indépendant de l'outil (mon script, qui lit les lignes JSON) :

| Point | Reproduit |
|---|---|
| J3-64, complet 1 à 10 | 0 sur 10, stockInsuffisant 10 ; stocks 72,2 78,4 79,5 0,3 12,3 0,1 77,4 36,6 78,8 36,7 P ; S* 54,42 ; les 10 empreintes égales au complet de `verif-carmin-l3-5.jsonl` |
| J3-70, 11 à 30 | complet 0 sur 20 (stockInsuffisant 15, plusDeCellule 4 aux graines 11, 17, 25, 29, plusDeCoeur 1 à la 14 ; S* 36,63 ; au plus 77,0 à la graine 20) ; naïf 0 (moyenne 20,57 P) ; aléatoire 0 (stockInsuffisant 12, plusDeCoeur 5, plusDeCellule 3) ; inerte 0 ; `detail.j370` : ordre vrai, naifPerd 20 |
| J3-71, 1 à 20 | sansCiterne perd 20, moyenne 49,34 P, au plus 73,61 (graine 8) et 73,60 (16) ; cueillirSansCiterne perd 20, 22,04 P ; le complet perd aussi ses 20 graines |
| effondrements | stock final sous 17,5 P ou partie perdue avant 7 200 : graines 4, 5, 6, 11, 14, 17, 19, 21, 25, 29 (10 sur 30) ; graine 4 : `commandes.appeler` 131 |
| J3-35 | `publication.j335` : 0 raid dans les deux bras aux graines 1 à 10, parts 0 et 0, `aLaLettre` faux ; complet = sansParade = jardinier par les 10 empreintes ; un seul raid du complet en 30 parties : graine 26, tA 3 992, pont 6 214, tombé, 2 pertes, C2 non tenue ; ailleurs : naïf graine 11 (tA 4 382, tombé), cueillirSansCiterne graine 11 (tA 5 392, tombé, C2 tenue) |
| J3-36 | Jardinier 0 sur 10, 47,23 P ; pillerPartout 0 sur 10, 23,79 P ; C1 sous 2 et C2 sous 11 aux graines 1, 2, 3, 7, 8, 9, 10 (lignes de l'outil, stderr) |
| J3-75 | 30 premiers crans sur 30, 23 avant le tic 1 200 ; q1 720, médiane 810, q3 885, min 660, max 1 800 (rang 0,25·29 = 7,25 entre 720 et 720, etc.) |
| c1Atteint | médianes 574 (1 à 10) et 649 (11 à 30), `publication.livraison` et `.verification` |
| L3-3, pour comparaison | complet 11 à 30 de `verif-carmin-l3-3.jsonl` : 19 parties, médiane 40,15 P, 0 victoire |

## 4. Sondes rejouées

- **J3-16** : `nice -n 19 node tools/sondes/carmin-l33.mjs --graine=<g> --variante=expert --json`, graines 1 à 10. Les
  10 sorties ont `raid`, `repu` et `fin` égaux aux lignes de `docs/v2/j3/sonde-carmin-l3-6.jsonl`. Repu moyen : S
  0,0770, P 0. L'expert perd ses 10 graines (stockInsuffisant 9, plusDeCellule 1 à la graine 6). Aucune annonce de raid.
- **Raids, graines 11 à 30** : `nice -n 19 node tools/sondes/raids-carmin-l35.mjs --graines=11-30 --json`. La sortie
  est identique, octet pour octet, à `docs/v2/j3/raids-carmin-l3-6.json`. 6 135 décisions, dont 5 729 échouent sur les
  jetons (0,9338). Raisons : candidat 255, aucunPontIsole 11, dejaRaide 140. 1 annonce, dans 1 partie.

## 5. Mutations

Appliquées une à une à `tools/verif-carmin.mjs` (tête 1ba31db) dans `/tmp/contre-l3-6-mut`. Après chacune, on rejoue
`node --test --test-name-pattern="verif-carmin \((11|12|4|6)\)" tests/verif-carmin.test.mjs`, puis on restaure le
fichier.

| Mutation | Origine | Résultat |
|---|---|---|
| M11a : l'issue lue au dernier raid (`.at(-1)`) | nommée, essai (11) | prise par (11) |
| M11b : une graine sans raid comptée sauvée au bras parade | nommée, (11) | prise par (11) |
| M11c : un raid sans issue compté tombé au bras sans parade | nommée, (11) | prise par (11) |
| M11d : le seuil de la parade lu « > 0,5 » | nommée, (11) | prise par (11) |
| M11e : les deux bras lus sur la variante complet | nommée, (11) | prise par (11) |
| M12a : « avant 2:00 » lu ≤ 1 200 | nommée, essai (12) | prise par (12) |
| M12b : quartiles au rang le plus proche | nommée, (12) | prise par (12) |
| M12c : partie sans retenue comptée au tic 0 | nommée, (12) | prise par (12) |
| M12d : toutes les variantes lues, pas seulement complet | nommée, (12) | prise par (12) |
| X1 (signe) : interpolation `s[k] − (h − k)·(…)` | à moi | prise par (12) |
| X1b (signe) : tolérance `+ 1e-12` au seuil du bras sans parade | à moi | prise par (11) |
| X2 (ordre) : tics triés en ordre décroissant | à moi | prise par (12) |
| X3 (oubli d'état) : un seul compteur partagé par les deux bras, jamais remis à zéro | à moi | prise par (11) |
| X4 (oubli) : `publication.j335` laissé à null | à moi | prise par (11) |

Le cahier ne nomme aucune mutation aux critères J3-64, J3-70 et J3-71 (partie 4, J3-64 et J3-70 ; tableau de J3-71).
La tâche ne change ni l'outil de verdict de ces critères ni le jeu. Leur verdict est reproduit au § 3.

## 6. Lecture du diff

- **Essais.** (11) et (12) sont ajoutés en fin de fichier, et leur en-tête de commentaire s'insère dans la liste du
  haut. Aucun essai existant n'est modifié.
- **Outil.** `lectureRaids` suit la partie 2 (J3-35) :
  - premier raid de chaque partie ;
  - graine sans raid en échec dans les deux bras ;
  - seuils 0,5 et 0,8 ;
  - bras parade = complet (options `{}`, `parade` vrai par défaut) ; bras sans parade = sansParade (`{parade:
    false}`), comme le veut le cahier.

  `lectureNotion` lit `evenements.retenueAcceptee`, qui existait déjà (l. 266 : premier tic où le cran du joueur sur C1
  ou C2 n'est plus celui du départ). Les deux lectures sont publiées sans verdict, et ni `--verdict` ni `tient` n'en
  dépendent.
- **Données, règles, écran.** Aucune donnée de lieu, aucune règle et aucun écran ne sont touchés. `LIEUX_ECRAN_ACTE_II`
  et la ligne « Livraisons » non plus.
- **Registres.**
  - `criteres.json` et `criteres.md` : seules les lignes J3-64, J3-70 et J3-71 changent ; elles reçoivent le texte
    « lot L3, tâche 6 » et le relevé. Les états restent « en cours ».
  - `taches.md` : une ligne L3-6.
  - `batteries/budget.md` : 0 run, 0 heure-cœur.
- **Relevés.** Aucun relevé inventé ni recopié : les trois relevés versés se reproduisent à l'identique (§ 3 et § 4).
- **Lecture de l'état.** Aucune lecture de l'état logique par l'écran : les outils lisent la logique, comme avant.

## 7. Défauts

Aucun bloquant, aucun majeur.

- **m1 (mineur). La règle du raid sans issue n'est pas envoyée au directeur.** `lectureRaids` compte un premier raid
  sans issue (la partie finit avant `raidFini`, `sauve: null`) comme un échec dans les deux bras. C'est une règle de
  mesure de J3-35 que le cahier ne fixe pas : il ne règle que la graine sans raid. L'auteur la déclare en **Choix**
  (lot-l3-6.md § 1.2) et en écart E3, mais pas dans « Au directeur » (§ 6).
  - Effet aujourd'hui : nul. Le relevé n'a aucun cas, et la lecture est publiée sans verdict.
  - Risque : elle deviendrait la règle de la batterie R10 sans décision.
  - Proposition : la porter au directeur avec D2, à trancher avant R10.
- **m2 (mineur). Le « plateau » de D1 est mal décrit.** lot-l3-6.md § 6 (D1) dit : « Puis le **plateau** (≈ 75 à 80
  P sur les autres graines) ». Or, sur les 20 graines du complet qui ne s'effondrent pas, le relevé versé montre trois
  groupes :
  - 8 graines entre 72,2 et 79,5 P (1, 2, 3, 7, 9, 16, 20, 27) ;
  - 11 graines entre 36,2 et 52,7 P (8, 10, 12, 13, 15, 18, 22, 23, 26, 28, 30) ;
  - une graine à 20,0 P (24).

  Ce recompte vient de mon script sur `verif-carmin-l3-6.jsonl`. Aucun verdict ne change, mais le diagnostic proposé
  au directeur en dépend. Le second groupe, vers 36 à 43 P, est le plus nombreux, et le « plateau » n'en rend pas
  compte. Indice, lu au champ `partCiterneFin` : 5 graines sur 11 du second groupe finissent sans Citerne (part 0 aux
  graines 8, 10, 12, 18 et 28), contre aucune du premier (0,15 à 0,36). Proposition : la sonde de D1 lit aussi ce
  second groupe, en commençant par la Citerne absente.

## 8. Au directeur (confirmés)

- **D1.** J3-64 (0 sur 10) et J3-70 (0 sur 20) manquent après 145 (a) à (e). `--prochain` rend « directeur ». La suite
  21 s'arrête à L3-6, comme le veut la décision 146. Les effondrements touchent 10 graines sur 30 (chiffre
  reproduit). L'ordre proposé (d'abord la sonde des effondrements, puis le reste) est confirmé. Le « plateau » est à
  corriger, voir m2 : 8 graines vers 72 à 80 P et 11 vers 36 à 53 P.
- **D2.** La parade est inerte aux graines 1 à 10 : complet, sansParade et jardinier ont des empreintes égales. Il n'y
  a qu'un raid en 30 parties du complet, et il tombe. Le raid est candidat 255 fois pour une seule annonce sur les
  graines 11 à 30. `desRonde` reste ouvert. La règle de mesure de m1 est à joindre à ce point.
- **D3.** J3-71 tient à la lettre, mais la nécessité n'est pas montrée (145 f).
- **D4.** m1 et m4 de contre-l3-5.md restent ouverts (hors de cette tâche).

## 9. Copies

`/tmp/contre-l3-6` et `/tmp/contre-l3-6-mut` sont retirées par `git worktree remove --force` à la fin. Le présent
rapport et la ligne de `taches.md` sont copiés dans `/home/user/plasmode-j3` et commis seuls (« v2 : contre-épreuve,
l3-6 »).
