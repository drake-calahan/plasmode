# Seconde contre-épreuve de la tâche I4 du J3 (I4-1)

**Tâche éprouvée.** Les corrections d'I4 après sa première contre-épreuve (contre-i4.md, commit 750acbf, « non tenu » :
majeur D1, mineurs m1 à m6). Rapport de l'auteur : lot-i4.md § 8. Commits, dans l'ordre
(`git log --oneline 750acbf..3030685`) :
- 19a3d71, essais seuls (`tests/controle-acte2.test.mjs` : m1, m2, m3 ; `tests/fantome-acte2.test.mjs` : m5 ; la fumée de
  `tests/outils-diagnostic.test.mjs`) ;
- 6675f40, code (`tools/sondes/mutations-i4.mjs` : X4, X8, X10, H2 ; m6, commentaires de `src/interface/textes/acte2.js`) ;
- b4cc094, essais seuls (D1 : `tests/touchers-acte2.test.mjs` neuf, `tests/aides/touchers-j2.mjs` étendu,
  `tests/aides/rivale-acte2.mjs` : `rectsDecisions`, `rectConfirmer` ; la fumée) ;
- f0592a1, code (la sonde : S1, S2) ;
- 3030685, rapport et registres (`lot-i4.md` § 1.7 et § 8 ; `taches.md`, `criteres.json`, `criteres.md`, `budget.md`).

`git diff --stat 750acbf 19a3d71 -- src tools` et `git diff --stat 6675f40 b4cc094 -- src tools` sont vides : les deux
commits d'essais ne touchent ni au code ni aux outils. 6675f40 ne change dans `src/` que des commentaires (diff relu :
trois blocs de commentaire déplacés, aucune ligne de code). Les lignes ôtées des essais sont des imports élargis et deux
signatures d'aides (`banc`, `toucherCibleJ2`), chacune avec sa forme d'avant citée en commentaire. Aucun essai n'est
sauté, renommé ni retiré. Les cinq messages commencent par « v2 : » et finissent par les deux lignes demandées.

**Cadre.** Décision 70 (f) du § 0.10 : une tâche corrigée est contre-éprouvée de nouveau avant la tâche suivante. Décision
137 (§ 0.27) : la suite 17 enchaîne R9b, E3, puis I4. L'auteur a corrigé D1 par la voie (a) de la première contre-épreuve
et n'a refusé qu'un point, m4, qu'il porte au directeur comme Choix (§ 1, plus bas).

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit d'I4.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-i4-b, à 3030685 : la copie propre (npm test, verifier, registres) ;
- /tmp/contre-i4-b-mut : la copie jetable. Elle est d'abord à 3030685 (sonde de l'auteur), puis à 750acbf (X4, X8, X10,
  H2 sans les essais d'I4b), puis tour à tour à 19a3d71, 6675f40, b4cc094 et f0592a1 (la fumée), enfin à 3030685 (mes
  mutations, une à la fois ; `git status --short` vide après chaque série).

Ma sonde reste au scratchpad de la session (`muter-b.mjs` : une substitution, refusée si le motif n'est pas unique, puis
les essais nommés, puis le fichier rendu). Tout a tourné au conteneur (4 cœurs partagés), sous `nice -n 19`, avec au plus
deux processus lourds à moi à la fois. D'autres travaux tournaient sur la machine : la charge relevée va de 3,0 à 13,8
(moyenne sur une minute). **Toutes les durées sont sous charge.**

**Verdict : tenu.** D1 est corrigé par la voie (a) : l'essai sous Node des 1 000 touchers bruités de ± 12 px par
orientation existe, commis seul (b4cc094), passe au seuil de J3-93 (98,8 % et 98,7 %, D13) et échoue sous S1, S2 et trois
mutations à moi. m1, m2, m3 et m5 ont chacun leur essai, commis seul (19a3d71), qui échoue sous la mutation qui survivait
(X4, X8, X10, H2 : 0 échec à 750acbf, 1 échec à 3030685) et sous une ou deux formes à moi. m6 est corrigé. Le refus de m4
est justifié : le cahier exige l'affichage, mais la trame n'en donne pas le moyen et aucune décision des § 0.10 à 0.28 ne
tranche ; c'est porté au directeur, déclaré au rapport. J3-93 est passé à « en cours », pas à « passe ». Un mineur neuf
(n1, registre de J3-95). Aucun défaut bloquant ni majeur ne reste.

## 1. Les défauts de la première contre-épreuve

| Défaut | Reproduction rejouée | Essai, vu en échec avant la correction | Mutation de la correction | Verdict |
|---|---|---|---|---|
| D1 (majeur) : J3-93 donné atteint par des captures | à 3030685, `tests/touchers-acte2.test.mjs` existe ; 3 essais sur 3 ; paysage 988 / 1 000, portrait 987 / 1 000 (§ 3) ; `criteres.json` : J3-93 « en cours » ; lot-i4.md § 1.7 annoté (« le banc et les captures ne sont pas la mesure de J3-93 ») | b4cc094 commis seul, devant un code déjà juste ; éprouvé par mutation | S1 (sonde) : 2 sur 3 ; S2 : 3 sur 3 ; à moi A8, A9, A10 : 2, 3 et 3 sur 3 | corrigé |
| m1 : `ticEnvoi` sans essai (X4) | à 750acbf, X4 : 0 échec sur 16 (survit) | « J3-92 (T5, lot I4b, m1) », 19a3d71 | X4 : `not ok 17`, 1 sur 19 ; à moi A1 (`<` au lieu de `<=`) et A2 (`ticEnvoi: vue.tic - 1`) : 1 sur 19 chacune | corrigé |
| m2 : le cœur provisoire (X8) | à 750acbf, X8 : 0 sur 16 | « J3-92 (T2, lot I4b, m2) », 19a3d71 | X8 : `not ok 18`, 1 sur 19 ; à moi A3 (la garde du provisoire neutralisée par `&& false`) : 1 sur 19 | corrigé |
| m3 : a3 de l'issue (X10) | à 750acbf, X10 : 0 sur 16 | « J3-92 (T5, lot I4b, m3) », 19a3d71 | X10 : `not ok 19`, 1 sur 19 ; à moi A4 (`a3 <= 2`) : 1 sur 19 ; A5 (`a3 === JOUEUR` seul, le refus a3 = 0 ignoré) : 2 sur 19 | corrigé |
| m4 : refus 21, les deux y à T5 | `tests/rivale-acte2.test.mjs` l. 214 : `f5r.vu` = « Troc avec Lichen · refusé », « Refus : y changé » ; inchangé | — | — | refus justifié, porté au directeur (ci-dessous) |
| m5 : l'Humeur du champ 31 non comparée (J3-96 a) | à 750acbf, H2 (`r[7] = 0`) : 0 sur 8 | « J3-96 (a), lot I4b », 19a3d71 | H2 : `not ok 9`, 1 sur 9 ; à moi A6 (signe) et A7 (`+ 1`) : 1 sur 9 chacune | corrigé |
| m6 : commentaires détachés | `git diff 19a3d71 6675f40 -- src` : le commentaire de `partFrontCommun` remonte au-dessus d'elle, celui de `ligneFrontCommun` descend au-dessus d'elle, celui de `feuilleRivaleActe2` passe de `menaceRaid` à sa fonction ; aucune ligne de code | — (commentaires) | — | corrigé |

**La fumée de la sonde**, rejouée commit par commit dans la copie jetable (`node --test tests/outils-diagnostic.test.mjs`) :
19a3d71 `# tests 82`, `# fail 1` (`not ok 82 - fumée : tools/sondes/mutations-i4.mjs …`) ; 6675f40 `# fail 0` ;
b4cc094 `# fail 1` (le même essai) ; f0592a1 `# fail 0`. L'outil suit donc l'essai, comme le rapport le dit.

**Le refus de m4.** Ce que le cahier demande est clair, à deux endroits :
- J3-95 (l. 3263) : « le refus 21 « y changé » affiche l'ancien et le nouveau y » ;
- la feuille de Troc, étape 5 (l. 5937) : « le refus 21 « y changé » avec le nouveau y et [Refaire] ».

Le cahier ne dit pas d'où l'écran tire le nouveau y. La trame porte le refus 21 avec a3 = 0 (`etatActe2` de l'aide le
fabrique ainsi, comme le jeu). La décision 106 (d) met a3 = organisme pour les refus 29 à 32 seulement, et « a3 des
refus 21 à 28 » est déjà au directeur depuis lot-i4.md § 6. J'ai cherché aux § 0.10 à 0.28 (`grep -n 'y changé\|refus
21\|ancien et le nouveau'`) : aucune décision ne tranche. Pour afficher le nouveau y à T5, il faut soit un errata de
trame, soit relancer le fantôme sans toucher du joueur. C'est une règle neuve, qui relève du § 6.2. L'auteur ne l'invente
pas, la porte au directeur avec une proposition (lot-i4.md § 8.4) et déclare l'écart au § 8.1. C'est l'attendu de la
première contre-épreuve (« Un Choix du directeur »). J3-95 reste « en cours » au registre : rien n'est donné pour fait.
Ce n'est plus un défaut de la tâche.

## 2. Mutations

**De l'auteur**, `nice -n 19 node tools/sondes/mutations-i4.mjs /tmp/contre-i4-b-mut --seules=X4,X8,X10,H2,S1,S2` :
- copie à 3030685 : **6 sur 6 prises**. X4, X8 et X10 : 1 sur 19 ; H2 : 1 sur 9 ; S1 : 2 sur 3 (les deux essais de 1 000
  touchers) ; S2 : 3 sur 3. 15 s murales sous charge. Ce sont les comptes de lot-i4.md § 8.3 ;
- copie à 750acbf (les essais d'avant I4b, la sonde de 3030685) : X4, X8 et X10 **0 sur 16**, H2 **0 sur 8**. Elles
  survivent : ce sont bien les essais d'I4b qui les prennent.

**À moi**, dans la copie jetable à 3030685, une à la fois (`muter-b.mjs`) :

| Id | Mutation | Fichier | Essais | Résultat |
|---|---|---|---|---|
| A1 | l'issue lue dès le tic de l'envoi : `v.tic < feuille.ticEnvoi` | controle.js | controle-acte2 | 1 sur 19, prise (m1) |
| A2 | `ticEnvoi: vue.tic - 1` (un tic trop tôt) | controle.js | controle-acte2 | 1 sur 19, prise (m1) |
| A3 | la garde du provisoire neutralisée (`… !== 0 && false`) | vue-ecran.js | controle-acte2 | 1 sur 19, prise (m2) |
| A4 | `a3 <= 2` au lieu de « 0 ou JOUEUR » | controle.js | controle-acte2 | 1 sur 19, prise (m3) |
| A5 | `a3 === JOUEUR` seul (le refus a3 = 0 ignoré) | controle.js | controle-acte2 | 2 sur 19, prise (m3 et l'essai T5 d'I4) |
| A6 | `r[7] = -F.humeur` (signe) | fantome.js | fantome-acte2 | 1 sur 9, prise (m5) |
| A7 | `r[7] = F.humeur + 1` | fantome.js | fantome-acte2 | 1 sur 9, prise (m5) |
| A8 | l'aimant des épingles des rivales réduit de moitié (`a / 2 + RAYON_EPINGLE`) | selection.js | touchers-acte2 | 2 sur 3, prise (D1) |
| A9 | [Accepter] refusé (`if (true \|\| …`) | controle.js | touchers-acte2 | 3 sur 3, prise (D1) |
| A10 | l'épingle de rivale reculée derrière les cellules (`distance: d + 40`) | selection.js | touchers-acte2 | 3 sur 3, prise (D1) |

Dix sur dix prises. A1 et A2 sont une erreur d'une unité sur `ticEnvoi`, A6 un signe, A10 un ordre de priorité (la règle
« épingle > … > structure » du § 6, l. 5966).

## 3. J3-93, première passe, rejouée

`nice -n 19 node --test tests/touchers-acte2.test.mjs`, à 3030685, 3 essais sur 3 :

| Orientation | Ouvrent | Wilson à 95 % | Atteintes | Loupes | Cibles de la carte seules | Boutons |
|---|---|---|---|---|---|---|
| paysage 823 × 707 | 988 / 1 000 (98,8 %) | [0,9791 ; 0,9931] | 1 000 | 46 | 372 / 384 (96,9 %) | 616 / 616 |
| portrait 369 × 905 | 987 / 1 000 (98,7 %) | [0,9779 ; 0,9924] | 1 000 | 68 | 371 / 384 (96,6 %) | 616 / 616 |

Par cible : épingle avec proposition 34 / 46 (paysage) et 33 / 46 (portrait), 46 loupes sur 46 ; épingle du raid
42 / 42 ; cellules du Lichen 151 / 151 ; cellules de Carmin 145 / 145. Tous les échecs relevés sont sur l'épingle avec
proposition, « obtenu feuille, atteinte true » : la loupe s'ouvre et le second toucher bruité prend une cellule. Ce sont
les chiffres de lot-i4.md § 8.2, au toucher près.

Ce que j'en lis :
- **le seuil tient au sens du cahier** (l. 3243 à 3245) : au moins 95 % dans chaque orientation, et 100 % par la puce
  ou la loupe (1 000 sur 1 000 atteintes). Il tient même sur les seules cibles de la carte (96,9 % et 96,6 %) : ce ne sont
  pas les boutons qui le portent ;
- **les boutons ne mesurent que le chemin.** Ils sont placés par un modèle (`rectsDecisions`, `rectConfirmer`), d'au
  moins 96 × 48 px, et le toucher part de leur centre. Un bruit de ± 12 px ne peut pas sortir d'un demi-bouton de 48 et
  24 px. Les 616 touchers de boutons éprouvent donc que chaque étape s'atteint et que le contrôle prend le bouton (S2, A9
  le montrent), pas la visée. Le rapport le dit (« La mise en page réelle se mesure à la seconde passe ») ; c'est la
  limite d'une passe sur trames fabriquées ;
- **la portée est celle d'une première passe**, déclarée : ni les gisements à colonie, ni les sites et organes, ni le
  cœur, ni les états des parties du Scripté de Carmin, Mer de sel et L'étau. Le registre le dit, et J3-93 reste « en
  cours », lot I6 ;
- l'épingle avec proposition à 74 % et 72 % est portée au directeur avec une mesure en retrait (lot-i4.md § 8.4). Je ne
  l'ai pas rejouée ; c'est une mesure indicative, rien n'est changé dans le code.

## 4. npm test, verifier, registres

- **npm test** (copie propre à 3030685, `nice -n 19 npm test`) : `# tests 2368`, `# pass 2362`, `# fail 6`, 2 178 s murales sous charge. Les six échecs sont ceux de la dette, et eux seuls : 474 et 475 (coupe de tronc contournée, vraie boucle), 594 (exploration clairsemée), 596 et 597 (les deux famines du tiers lointain), 2201 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun échec d'allocation R2. Les numéros sont ceux du rapport (§ 8.3).
- **npm run verifier** : code 0 ; « 6 actes, un épilogue, 23 lieux » ; « 227 fichiers, syntaxe correcte ».
- **verif-j3 --taches** : code 0, `"ok": true`, `"violations": []`. **--registre** : `"ok": true`, 114 critères
  (passe 21, à faire 56, en cours 35, échoue 2).
- **Essais ciblés** : controle-acte2, fantome-acte2, rivale-acte2 et les essais des textes, 52 sur 52.
- **CI** : les deux runs « Vérification » de 3030685 (49511631836, push ; 49511643953, pull_request), lus par `gh api …/actions/jobs/<id>/logs` (jobs 152427601113 et 152427643731) : chacun `# tests 2368`, `# pass 2362`, `# fail 6`, les mêmes six (474, 475, 594, 596, 597, 2201) ; conclusion `failure` par la dette seule, comme à 6fc8dd4 et 750acbf.

## 5. Défaut neuf

### n1 (mineur) : le registre de J3-95 ne dit rien d'I4

`docs/v2/j3/criteres.md` l. 104 et `criteres.json` : la valeur de J3-95 s'arrête à I3b ; on y lit encore « I4 : 21 à 28,
32 et les annonces » comme une chose à faire, avec le commit d8fed5b (I3). Elle ne dit ni ce qu'I4 a fait (refus 21 à 28
et 32 annoncés, épingle du raid, pastille du Troc), ni l'écart de m4 (« y changé » sans les deux y à T5). J3-95 est
« en cours », donc rien n'est donné pour fait ; mais qui lit le registre ne voit pas l'écart que le rapport porte au
directeur. Le défaut vient d'I4 (6fc8dd4), et I4b ne l'a pas corrigé.
Reproduction : `grep -n 'J3-95' docs/v2/j3/criteres.md`. Attendu : la valeur de J3-95 complétée par I4 (ce qui est fait,
l'écart m4 et le renvoi à lot-i4.md § 8.4), au prochain passage sur les registres.

## 6. Au directeur

- **m4, le refus 21** (J3-95, l. 3263 ; feuille de Troc, étape 5, l. 5937) : Choix (a) les deux y à T4 après [Refaire]
  ou (b) le fantôme relancé dès le refus 21. L'auteur propose (a). Le cahier dit « à l'étape 5 », ce que (a) ne tient
  pas : (a) est donc un changement de règle d'écran, et c'est au directeur de le décider. Une voie (c) existe aussi : un
  errata de trame qui porte le y recalculé dans a3 du refus 21. Elle rejoint le point « a3 des refus 21 à 28 », ouvert
  depuis lot-i4.md § 6.
- **L'épingle avec proposition** à 34 / 46 et 33 / 46 : le seuil d'ensemble tient. Mais une cible du cahier ouvre à 3
  touchers sur 4 au doigt, alors que la loupe s'ouvre chaque fois. À trancher à I6 sur trames réelles, comme l'auteur le
  propose.
- **n1** : à corriger au prochain passage sur les registres. Il n'empêche pas la suite.
