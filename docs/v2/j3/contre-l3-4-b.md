# Seconde contre-épreuve de L3-4 (après les corrections de la contre-épreuve)

**Tâche éprouvée.** Les corrections de L3-4 (lot L3, tâche 4 « politique écran », Carmin) après sa première
contre-épreuve (contre-l3-4.md, commit 92f3e0c, « non tenu » : majeur M1, mineurs m1 à m3). Rapport de l'auteur :
lot-l3-4.md § 10. Commits, dans l'ordre (`git log 92f3e0c..331eb5d`) :
- 482b1d9 (00:06:48), essais seuls : `tests/donnees-lus.test.mjs`, `tests/outils-diagnostic.test.mjs` ;
- aec836d (00:07:44), code : `src/interface/automates/politique-carmin.js` (+12 lignes, `LU_HORS_ECRAN`),
  `tools/sondes/mutations-l34.mjs` (+9 lignes, N2, H1, H2, R1) ;
- 36f924a, rapport et registres (`lot-l3-4.md` § 10, `criteres.json`, `criteres.md`, `taches.md`, `budget.md`) ;
- 331eb5d, rapport seul (`lot-l3-4.md` § 10.7).

`git diff --numstat 92f3e0c 331eb5d -- tests src tools` : `politique-carmin.js` 12 lignes ajoutées, 0 ôtée ;
`donnees-lus.test.mjs` 87 et 6 ; `outils-diagnostic.test.mjs` 5 et 1 ; `mutations-l34.mjs` 9 et 0. Les sept lignes ôtées
de tests/ sont : deux fois la lecture `vus.get(tic)[cle(grandeurDe(c).chemin)]` et l'assertion qui la suivait (forme
d'avant citée en commentaire aux deux endroits) ; le titre et les deux premières lignes de « J3-90, Carmin », remis à
l'identique sous `partieCarmin1` (titre inchangé, octet pour octet) ; la liste des ids de la fumée de `mutations-l34`
(forme d'avant citée). Aucun essai n'est sauté, renommé ni retiré ; aucune donnée de lieu ni règle de la logique ne change
(rien sous `src/logique/`). Les quatre messages commencent par « v2 : » et finissent par les deux lignes demandées (relus
commit par commit).

**Cadre.** Décision 70 (f) du § 0.10 : une tâche corrigée est contre-éprouvée de nouveau avant la tâche suivante.
Décision 144 (b) du § 0.31 : L3 en ses quatre tâches, une par agent ; L3-4 est la dernière avant I5-carmin.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit du lot L3.

**Copies** (retirées à la fin) :
- `/tmp/contre-l3-4-b`, à 331eb5d (`git worktree add --detach`) : la copie propre (suite, vérificateurs, sondes) ;
- `/tmp/contre-l3-4-b-av`, à 92f3e0c, puis les tests/ de 482b1d9, puis src/ et tools/ d'aec836d (`git checkout <commit>
  -- <dossier>`) : l'ordre essai puis code ;
- `/tmp/contre-l3-4-b-mut`, à 331eb5d : les mutations, une à la fois (`git status --short` vide après chacune).

Mes deux scripts restent au bloc-notes de la session : `hors-ecran.mjs` (la partie de Carmin jouée par
`jouerScripte`, la vue du Scripté enveloppée d'un Proxy, et pour chaque champ lu, si une ligne de la table qui le porte a
une valeur non nulle au chemin entier d'`observer(vue, { j2: true })` du même tic ; écrit sans reprendre le code de
l'essai) et `muter.sh` (une substitution, refusée si le motif n'est pas unique, les essais nommés, puis `git checkout`).
Tout a tourné au conteneur (4 cœurs partagés avec la file du J4), sous `nice -n 19`, avec au plus deux processus lourds à
moi à la fois. La charge relevée allait de 3,5 à 6,1 (moyenne sur une minute). **Toutes les durées sont sous charge.**
Une fausse manœuvre : ma première suite complète, lancée à deux processus, aurait fait trois processus lourds avec mes
essais ciblés ; je l'ai arrêtée au bout de 25 s (aucun résultat cité) et relancée à un processus.

**Verdict : tenu.** Les trois corrections se reproduisent, et le refus de m3 est justifié par le cahier. Aucun défaut
bloquant ni majeur ne reste ; je n'ai trouvé aucun défaut neuf.

## 1. M1 (majeur) : l'essai « J3-90, Carmin » ne pouvait pas échouer sur le champ 38

**Reproduction du défaut** (mon script, sur 331eb5d, 14,9 s réel) :
`nice -n 19 node hors-ecran.mjs /tmp/contre-l3-4-b 1` rend, pour les douze champs de `LU` (1, 3, 7, 8, 9, 10, 15, 24,
26, 30, 38, 41), un seul champ lu sans grandeur à l'écran :

```
"38":{"chemins":["acte2.feuille.gisement"],"lu":98,"hors":98,"premier":659,"dernier":6479}
```

Les onze autres ont `"hors":0`. La partie est perdue, 38 décisions du Scripté. C'est le compte de la contre-épreuve
(98 tics, aucun avec la feuille du gisement ouverte) et celui du rapport (premier 659, dernier 6 479).

**L'essai précède le code.** Dans `/tmp/contre-l3-4-b-av` (code de 92f3e0c, essais de 482b1d9) :
`nice -n 19 node --test tests/donnees-lus.test.mjs` : 11 essais, 9 passent, 2 échouent (25,7 s réel) :
- « J3-90, Carmin, graine 1 : … » : « le champ 38 est lu hors de l'écran à 98 tics (premier 659) : sa grandeur
  (acte2.feuille.gisement) n'est pas dans observer() du même tic, et LU_HORS_ECRAN ne le nomme pas » ;
- « J3-90, Carmin, graine 1 : exception D2 … » : « politique-carmin.js exporte LU_HORS_ECRAN, figée ».

Avec src/ et tools/ d'aec836d dans la même copie : 11 sur 11 (26,3 s réel).

**Mutations de la correction** (copie `/tmp/contre-l3-4-b-mut`, motif `J3-90, Carmin`, `tests/donnees-lus.test.mjs`,
deux essais) :

| Id | Mutation (à moi, sauf la passe de l'auteur) | Résultat |
|---|---|---|
| Y1 | `LU_HORS_ECRAN` nomme en plus le champ 24 | 2 échecs sur 2 : « LU_HORS_ECRAN nomme le champ 24, qui n'est plus lu hors de l'écran : l'exception est à retirer » |
| Y2 | la ligne `site` de la table (champ 41) mise sous condition : `condition: 'feuille du site', chemin: 'acte2.feuille.site'` (un champ neuf lu hors de l'écran, le cas même de M1) | 2 échecs sur 2 : « le champ 41 est lu hors de l'écran à 121 tics (premier 0) … et LU_HORS_ECRAN ne le nomme pas » |
| Y3 | dans l'essai, la lecture d'avant (`vus.get(tic)[cle(g.chemin)]` au lieu de `valeurDe`) | 2 échecs sur 2 : « LU_HORS_ECRAN nomme le champ 38, qui n'est plus lu hors de l'écran » |

Y2 montre que la faute de M1 (un champ lu sans être montré) fait maintenant échouer l'essai. Y3 montre que l'essai dépend
du chemin entier. La passe de l'auteur, rejouée (§ 3), prend aussi H1, H2 et R1.

**Ce qui reste vert, et pourquoi ce n'est plus un défaut de la tâche.** « J3-90, Carmin » passe encore, avec le champ 38
lu hors de l'écran. Il passe parce que l'exception est nommée dans le code (`LU_HORS_ECRAN`, raison « Choix D2 … au
directeur »), comptée par un essai qui échoue si le compte change, et inscrite au registre :
`criteres.json`, J3-90 : « le seuil « aucun champ lu hors de l'écran » ne tient pas pour Carmin ; exception nommée et
comptée (LU_HORS_ECRAN de politique-carmin.js, Choix D2, au directeur : l'afficher, lot I, ou l'ôter du Scripté, lot L) ».
C'est la première voie de l'« attendu » de la contre-épreuve (« les lectures du champ 38 faites sans feuille ouverte sont
comptées et nommées comme l'exception du Choix D2, en attente du directeur »). Le titre de l'essai n'a pas changé : la
règle interdit de renommer un essai, et le commentaire au-dessus dit l'exception. Carmin n'est pas livré (J3-64 0 sur
10, contre-l3-4.md), et J3-90 se mesure « graine 1 de chaque lieu livré » (partie 5, J3-90).

Un point relu : `partieCarmin1` saute un champ sans grandeur à chemin (`if (g === null) continue`), là où l'ancienne
lecture levait une erreur. Ce n'est pas un affaiblissement : « J3-81 (b), carmin » (même fichier, l. 62-63) exige une
grandeur avec chemin pour chaque champ de `LU`, et « J3-90, Carmin » exige que chaque clé lue soit un champ de `LU`.

## 2. m2 (mineur) : la valeur du cran noté n'était vérifiée par aucun essai (X4 survivait)

L'essai neuf « J3-90 (ombre), Carmin, option cran 0, graine 1 » passe sur le code de 92f3e0c (dans la copie « av », il
est parmi les 9 qui passent) : il ne demande pas de code neuf, il fige un comportement. Sa valeur se juge donc aux
mutations (copie « mut », une à la fois) :

| Id | Mutation | Essais | Résultat |
|---|---|---|---|
| X4 | `vo.noterRetenue(sortie[k].gisement, 1)` (celle de la contre-épreuve, N2 de l'auteur) | « option cran 0 » | 1 échec sur 1 : « le cran lu au champ 38 … après le tic 659 », actual `[1]`, expected `[0]` |
| Y5 | `vo.noterRetenue(sortie[k].gisement, 0)` (le cran noté toujours 0) | « Carmin » de donnees-lus (6 essais) | 1 échec sur 6 : « J3-90, Carmin » (l'ombre à l'option par défaut s'écarte) |

Le cran noté est donc tenu dans les deux sens : X4 par l'essai neuf, Y5 par l'ombre de l'option par défaut.

## 3. Mutations de la tâche

`( time nice -n 19 node tools/sondes/mutations-l34.mjs /tmp/contre-l3-4-b-mut --json )`, lancé depuis la copie propre
(la sonde refuse d'être lancée sur son propre dépôt) : **21 sur 21 prises**, code 0, 2 min 38,4 s réel sous charge ;
`git status --short` de la copie vide après la passe. Comptes : L1 et L2 2/4 ; C1, P1, G1, F1, S1 à S4, A1, N2 1/1 ;
E1, V1 à V4, N1 1/2 ; H1, H2, R1 2/2. Ce sont les comptes du § 10.3 de lot-l3-4.md.

## 4. m1 (mineur) : le compte « 19 sur 19 »

Dans la copie « mut » à 331eb5d, sur les six fichiers de 5b6a0fe (`git diff --stat 8b6bb34 1c84458 -- tests`) :
- `--test-name-pattern="Carmin|L3-4|livré ou non|144|l34"` : 18 essais, 18 passent (1 min 23 s réel) ;
- `--test-name-pattern="/Carmin|L3-4|livré ou non|144|l34/i"` : 21 essais, 21 passent (1 min 36 s réel).

18 et 21, ce sont les 16 et les 19 de la contre-épreuve plus les deux essais neufs (le § 10.7 écrit 18 sur 18). Le § 1.6
et le tableau du § 6 de lot-l3-4.md donnent maintenant 16 sur 16 à 1c84458 pour la commande écrite, et nomment le motif
sans casse qui rend 19 ; la ligne L3-4 de taches.md dit « 16 sur 16 du motif (19 sur 19 au motif sans casse) ». Le texte
dit ce que rend la commande.

## 5. m3 (mineur) : le Choix D2, refusé par l'auteur (au directeur)

**Reproduction.** `nice -n 19 node tools/sondes/carmin-ecran-l34.mjs --graines 1-1 --options '{"cran":2}' --json` :
15 décisions, 1 écart, le premier au tic 659 (24,6 s réel). Rien n'a changé depuis la contre-épreuve.

**Le refus est justifié.** Le § 5.2 de la partie 5 dit : « Une grandeur qu'un Scripté lit et que la table n'a pas fait
échouer J3-81 (partie 4) et J3-90 (cette partie) : il faut soit l'afficher (lot I), soit l'ôter du Scripté (lot L). »
Choisir entre les deux, c'est ajouter un élément d'écran ou changer le Scripté : une règle neuve, qui « va d'abord au
directeur » (partie 1 § 6.2). J'ai relu les décisions 122 à 144 (§ 0.24 à § 0.31) : aucune ne tranche D2, ni le cran de
la Retenue à l'écran, ni une exception à J3-90. La contre-épreuve elle-même attendait « Rien ne change dans le code sans
sa décision ». D2 reste au directeur, reformulé au § 10.6 de lot-l3-4.md avec ses deux voies et une proposition (a).
Ce n'est plus un défaut de la tâche.

## 6. Suite complète, vérificateurs, CI

- `( time nice -n 19 npm test -- --test-concurrency=1 )` dans la copie propre : **2 581 essais, 2 575 passent,
  6 échouent**, code 1, 23 min 3 s réel sous charge. Les six sont les dettes nommées, et elles seules : n° 522 (coupe de
  tronc contournée), n° 523 (vraie boucle), n° 650 (exploration clairsemée), n° 652 et n° 653 (les deux famines du tiers
  lointain), n° 2370 (« trésor : à deux nutriments … » , base prise à 05807ab). Aucun échec d'allocation R2. Les quatre
  essais J3-90 et l'essai de l'option cran 0 passent (n° 606, 609, 610, 611).
- CI du push de 331eb5d (run 50561132863, job 156011718134, journal lu par `gh api …/actions/jobs/156011718134/logs`) :
  `# tests 2581`, `# pass 2575`, `# fail 6`, les mêmes six numéros.
- `nice -n 19 npm run verifier` : code 0 (« recalages : 1 lieu livré, 0 clé changée, toutes inscrites » ;
  « vérification : 231 fichiers, syntaxe correcte »).
- `nice -n 19 npm run verifier-ecran` : code 0 ; Le dédale (graine 1, politique écran) gagné au tic 5 760, manquées 0,
  refus notion 0 ; « carmin : pas encore livré (lot L3) ».
- `node tools/verif-j3.mjs --taches` (avant ma ligne) : ok, aucune violation ; L3-4 en attente (« non tenu (majeur
  M1 … ») ; `--registre` : ok, 114 critères.

## 7. Au directeur (rien de neuf ; repris du rapport de l'auteur)

- **D2** (lot-l3-4.md § 10.6) : le cran de la Retenue (champ 38) lu hors de l'écran par le Scripté de Carmin, 98 tics de
  la graine 1. Tant qu'il n'est pas tranché, la ligne J3-90 de Carmin ne tient pas son seuil ; l'exception est nommée et
  comptée. La voie (a), l'afficher, se juge à I5-carmin (décision 144 c) ; la voie (b) remesure J3-64.
- D1, D3, D4, D5 du § 7 de lot-l3-4.md restent ouverts tels qu'écrits.

## 8. Fin

Les trois copies sont retirées (`git worktree remove`). Ce rapport et ma ligne de `taches.md` sont commis seuls, après
331eb5d, sous le titre « v2 : seconde contre-épreuve, l3-4 ».
