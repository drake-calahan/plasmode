# Seconde contre-épreuve de la tâche S1-1a, après ses corrections

Agent des contre-épreuves, qui n'a écrit aucun commit de S1-1a (décision 70 f). Tête éprouvée : `j3` = 1e1c1c7 ; corrections 5beb034,
cdb051f, ef05a2e, 1e1c1c7, après contre-s1-1a.md (068f2b8). Copie propre : `git -C /home/user/plasmode-j3 worktree add --detach
/tmp/contre-s1-1a-b 1e1c1c7`. Mutations, rejeu par commit et mesures dans cinq copies jetables. Rien n'a changé dans `src/`, `tests/` ni
`tools/`. Tout est joué **sous charge** (4 cœurs, `nice -n 19`, charge lue jusqu'à 7,45) ; trois files au lieu de deux pendant une
partie des mesures. Aucune mesure de coût, aucun run de CI.

**Verdict : tenu.** Le majeur M1 et les mineurs m1 à m4 sont corrigés, et chaque correction est reproduite. L'auteur n'a rien refusé.
Aucun défaut bloquant ni majeur ne reste. Trois mineurs neufs (n1 à n3).

## 1. Les cinq défauts

| Défaut | Reproduction rejouée | Correction vérifiée | Verdict |
|---|---|---|---|
| **M1** « d'abord » sous la fenêtre de service | l'essai d'avant, parties entières, sur le code d'avant : graine 1 échoue à 3,0475, graine 8 à 4,9778 (Premier contact) | B = `largeur0` + `largeur1`·φ̄ + 1 : 0 recalcul manqué sur 34 167 (§ 2) | tenu |
| **m1** restauration et jumelle | A5 et A6 (mes X5 et X21) | prises ; Z7 et Z8, à moi, prises aussi | tenu |
| **m2** quatre règles sans essai | P4, U6, U7, D4, T4 (mes X9, X12, X18, X20) | prises ; Z9 à Z13, à moi, prises aussi | tenu |
| **m3** refonte d'I7 tue | rapport d'avant, § 3.2 et 4 | inscrite aux § 3.2 et 8, essai « plus lâche » dit ; le tableau est exact : Le détour 0 et 0, Premier contact 1 (graine 8) et 2 (graines 1 et 6), La lampe 4 et 0 | tenu |
| **m4** cause des 4,0 % du Détour | `usure-s1.mjs --causes`, quatre lieux, graines 1 à 10 | 44 lignes sur 44 égales à `usure-causes.jsonl` : 25 des 29 usées et les 22 retenues au corps, une Poussée vers les 22, 11 590 tics sur 62 910 (18,4 %) | tenu |

**Essai avant code.** 5beb034 ne touche que `tests/`. `appels-s1`, `dabord-s1` et `sondes-s1` y donnent 8 échecs sur 37 (2, 4 et 2), puis
0 sur 37 à cdb051f. Les essais de m1 et m2 passent dès 5beb034, comme l'auteur le dit : le code était juste, ce sont les mutations qui les
éprouvent. Il est exact aussi que P3 survivait à cette première forme (rejouée à cdb051f : 0 échec) et qu'elle est reprise à ef05a2e.

**La lecture du § 2.2.** L'auteur donne B = fenêtre + 1 partout, et non « 3, ou fenêtre + 1 si la fenêtre dépasse 3 » (annexe A3). Le
§ 2.2 (« B devient ») et la proposition 3 du § 0.3 (« sinon B = fenêtre du tic + 1 »), adoptée par la décision 151, disent la même chose
que lui. Ce n'est pas un défaut ; le directeur peut confirmer.

## 2. M1 : ma mesure

L'essai du lot repose l'attrait lui-même avant de lire B. J'ai donc lu B à sa source, la case que la logique remplit à son propre
recalcul, contre la fenêtre, pour tout organisme qui a une épingle d'Appel :

| Parties entières | Recalculs | Manqués | Pire fenêtre, joueur | Pire fenêtre, Azur | Fenêtre ≥ 3 (l'ancien B échouait) |
|---|---|---|---|---|---|
| Éveil, écran, graines 1 à 10 | 1 175 | 0 | 1,87 | — | 0 |
| Le détour, écran, graines 1 à 10 | 3 841 | 0 | 2,95 | — | 0 |
| La lampe, écran, graines 1 à 10 | 3 598 | 0 | 2,88 | — | 0 |
| Premier contact, écran, graines 1 à 30 | 17 474 | 0 | 3,50 | 4,98 | 482 |
| Premier contact, Scripté, graines 1 à 15 | 8 079 | 0 | 2,49 | 4,48 | 558 |

B vaut la fenêtre + 1 à 1e-15 près.

**Entre deux recalculs**, la fenêtre bouge et B non. Elle passe B pendant 17 tics sur 36 285 à La lampe, tous à la graine 7, dans un corps
qui meurt (50 à 12 cellules, partie perdue), et 2 tics sur 176 322 à Premier contact. Le cahier ne demande que les recalculs : ce n'est
pas un défaut.

**Onde d'expression** (limite signalée par l'auteur) : aucun tic d'onde avec une épingle posée dans ces 75 parties. La limite est réelle
dans le code (`transport.js`, `parCellule`), mais ne se rencontre pas ici.

**Critères rejoués.** S1-08 avec « d'abord » : premier pas de B 29 tics en médiane, B avant A 10/10, A usée 10/10 ; à 450 tics d'usure
5/10, à 600 0/10. Les relevés à 300, 450, 600 et 900 sont égaux ligne à ligne. Sans « d'abord », les dix parties sont celles d'avant. S1-10
à l'écran : les 40 parties redonnent `usure-ecran.jsonl` sur toutes ses clés.

## 3. Mutations

Nommées, `mutations-s1a.mjs` sur une copie jetable : **26 sur 26 prises**, code 0. À moi, une à une (`appels-s1`, sauf mention) :

| | Mutation | Résultat |
|---|---|---|
| Z1, Z3, Z5 | marge nulle ; signe de `largeur1` ; B = max(3 ; fenêtre) sans marge | prises |
| Z2 | B lu une seule fois, à la pose | prise (4) |
| **Z4** | ordre : B noté après le maximum (B de la seconde d'avant pour l'épingle de premier rang) | **survit** (n1), aussi sur `dabord-s1`, `trame-s1`, `ordre`, `scriptes` et `sauvegarde-j2` (103 essais) |
| Z6 | le bonus manque aux rivales (`dabord-s1`) | prise |
| Z7, Z8 | « d'abord » non restauré de l'instantané ; copie de la jumelle qui n'ôte jamais le drapeau | prises |
| Z9, Z10, Z13 | Poussée finie qui arrête encore ; Morsure tombée ignorée ; relevé des rivales à la pose seulement | prises |
| Z11, Z12 | pointes servies : décalage débordant ; dernière case oubliée | prises |
| Z15 | `--causes` : Poussée non suivie (`sondes-s1`) | prise |
| **Z14** | `--causes` : « au corps » compté même si des cellules sont tenues (`sondes-s1`) | **survit** (n2) |

## 4. Mineurs neufs

- **n1. Z4 survit.** Le code est juste. L'essai du § 2.2 qui fait varier φ̄ pose « d'abord » sur l'épingle de second rang, et `bonusLu`
  relit B sans que φ̄ ait bougé. Attendu : la même boucle de φ̄ avec « d'abord » sur l'épingle de premier rang.
- **n2. Z14 survit.** La fumée de `--causes` n'a pas d'épingle au corps qui tient déjà des cellules. Attendu : ce cas, compté 0.
- **n3. Commentaire périmé** : `src/logique/commandes.js`, l. 496, dit encore « 3 notes de plus ». Attendu : la fenêtre de service plus
  une note.

## 5. Suite complète

`nice -n 19 npm test` à 1e1c1c7 : 2 696 essais, 2 690 passent, 6 échouent, **les six de la dette** (584, 585, 716, 718, 719, 2466) ; aucun
intermittent ; 2 341 s sous charge. `npm run verifier` : code 0. `verif-j3.mjs --taches` relève les trois violations déjà déclarées
(57dfa53, a924293, edcfae9), aucune des corrections. Les quatre messages de commit portent les deux lignes voulues.

## 6. Au directeur

1. **Avant S1-1d, l'Appel vers un morceau coupé du cœur** (rapport § 8) : confirmé, chiffres exacts. La troisième cause à l'écran que
   propose l'auteur se lit de la trame et n'ajoute aucune règle.
2. **« D'abord » use l'autre épingle**, 10 fois sur 10 à 300 tics : toujours ouvert, chiffres exacts.
3. **La lecture du § 2.2 contre A3** : à confirmer d'un mot (§ 1).
